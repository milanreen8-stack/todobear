"""Setting up inside the app: who takes part, joining, voice lists, and what happens to the tasks of someone who leaves.

The pages for it are in frontend-src/aufgaben/start.js and einstellungen.js, the commands in services.py. Everything is
kept in the options of the config entry, so the dialogs of Home Assistant (config_flow.py) show the same.
"""

from __future__ import annotations

import asyncio
import csv
import io
import logging
from typing import Any

from awesomeversion import AwesomeVersion
from homeassistant.components import person as ha_person
from homeassistant.config_entries import SOURCE_REAUTH
from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import entity_registry as er

from .alexa import AlexaCode
from .const import (
    ALEXA,
    CONF_BEARS_PUSH,
    CONF_INBOX_PERSON,
    CONF_INBOX_SHOPPING_LISTS,
    CONF_INBOX_TASKS_LISTS,
    CONF_PERSON_LABEL,
    CONF_PERSONS,
    CONF_SETUP_OPEN,
    CONF_SHOPPING_PUSH,
    DOMAIN,
    HA_SHOPPING,
    VOICE_PLATFORMS,
)
from .core import available, local_day
from .lexicon import lex
from .notices import Notices
from .parser import MARKER, read_meta

_LOGGER = logging.getLogger(__name__)

SWITCHES = (CONF_SHOPPING_PUSH, CONF_BEARS_PUSH)
VOICE_LISTS = (CONF_INBOX_SHOPPING_LISTS, CONF_INBOX_TASKS_LISTS)
# Alexa Devices has lists since this version
ALEXA_LISTS_SINCE = "2026.7"


def _error(key: str) -> ServiceValidationError:
    return ServiceValidationError(translation_domain=DOMAIN, translation_key=key)


class Onboarding(Notices):
    """Setting up inside the app: who takes part, joining, voice lists, tasks of someone who leaves."""

    alexa_code: AlexaCode

    @callback
    def async_introduce_again(self) -> None:
        """Tell the connected households who is here now (households.py)."""
        raise NotImplementedError

    # What the pages show

    async def async_setup_state(self, user: Any) -> dict[str, Any]:
        """For everyone: is the setup still open, who am I. For admins also everything they can change."""
        me = self.person_of_user(user.id)
        state = {"open": self.setup_open, "admin": user.is_admin, "me": me, "name": user.name or "", "persons": self.persons()}
        if not user.is_admin:
            return state
        scope = set(state["persons"])
        people = []
        for st in sorted(self.hass.states.async_all("person"), key=lambda s: self._name(s.entity_id).lower()):
            pid = st.entity_id
            people.append({
                "id": pid, "name": self._name(pid), "on": pid in scope, "push": bool(self.notify_services(pid)),
                "login": bool(st.attributes.get("user_id")), "tasks": await self._count(pid), "gone": False,
            })
        for pid in self.data["lists"]["persons"]:
            # Deleted in Home Assistant, the tasks are still there
            if not self._person_exists(pid) and (n := await self._count(pid)):
                people.append({"id": pid, "name": self._name(pid), "on": False, "push": False, "login": False, "tasks": n, "gone": True})
        return state | {
            "people": people,
            "label": bool(self.options.get(CONF_PERSON_LABEL)),
            "free": self._people_without_login(),
            "voice": self._voice(),
            "inbox_person": self.inbox_person(),
            **{k: bool(self.options.get(k, True)) for k in SWITCHES},
        }

    async def _count(self, pid: str) -> int:
        eid = self.person_list(pid)
        return sum(1 for i in await self._items(eid) if i.get("summary") != MARKER) if eid else 0

    def _voice(self) -> dict[str, dict[str, Any]]:
        """Per voice integration: is it set up, which lists does it have, which of them does the app empty."""
        chosen = {k: set(self.options.get(k) or []) for k in VOICE_LISTS}
        set_up = {e.domain for e in self.hass.config_entries.async_entries()}
        out: dict[str, dict[str, Any]] = {p: {"set_up": p in set_up, "lists": []} for p in (*VOICE_PLATFORMS, HA_SHOPPING)}
        for e in er.async_get(self.hass).entities.values():
            if e.domain != "todo" or e.platform not in out or e.disabled_by:
                continue
            st = self.hass.states.get(e.entity_id)
            kind = next((k for k in VOICE_LISTS if e.entity_id in chosen[k]), None)
            out[e.platform]["lists"].append({
                "id": e.entity_id, "name": (st.attributes.get("friendly_name") if st else None) or e.name or e.original_name or e.entity_id,
                "kind": kind or (CONF_INBOX_SHOPPING_LISTS if e.translation_key == "shop" or e.platform == HA_SHOPPING else CONF_INBOX_TASKS_LISTS),
                "on": bool(kind),
                # Alexa's own two lists, not one the user made there
                "main": e.platform == ALEXA and e.translation_key in ("shop", "todo"),
            })
        # The page signs in to Amazon itself, through the dialog of Home Assistant (frontend-src/aufgaben/alexa.js). When the
        # sign-in has expired, Home Assistant has already opened a dialog for it, the page continues that one.
        out[ALEXA]["possible"] = AwesomeVersion(HA_VERSION) >= ALEXA_LISTS_SINCE
        # Signing in with a code (alexa.py)
        out[ALEXA]["code"] = self.alexa_code.state
        out[ALEXA]["renew"] = next((
            {"account": entry.title}
            for f in self.hass.config_entries.flow.async_progress_by_handler(ALEXA, match_context={"source": SOURCE_REAUTH})
            if (entry := self.hass.config_entries.async_get_entry(f["context"].get("entry_id", "")))
        ), None)
        return out

    # Changing the options

    @callback
    def _set_options(self, **changes: Any) -> None:
        """None takes an option out. The listener of the entry then brings the app in step (async_options_changed)."""
        options = {k: v for k, v in {**self.entry.options, **changes}.items() if v is not None}
        self.hass.config_entries.async_update_entry(self.entry, options=options)

    async def async_options_changed(self) -> None:
        """Options changed here or in the dialogs of Home Assistant: no reload, the open pages stay as they are."""
        if self._ready:
            await self.async_ensure_lists()
        self._watch()
        self._check_issues()
        self._changed()
        if self._ready and (now := self.persons()) != self._introduced:
            # The households connected with this one learn who is here now
            self._introduced = now
            self.async_introduce_again()

    async def async_save_setup(self, changes: dict[str, Any]) -> None:
        """First opening ("persons") or the switches of the settings page."""
        new = dict(changes)
        if (wanted := new.pop(CONF_PERSONS, None)) is not None:
            await self._set_scope(sorted({p for p in wanted if self.hass.states.get(p)}))
        for key in VOICE_LISTS:
            if key in new:
                new[key] = self._voice_lists(new[key]) or None
        if (pid := new.get(CONF_INBOX_PERSON)) and pid not in self.persons():
            del new[CONF_INBOX_PERSON]
        self._set_options(**new)
        await self.async_options_changed()
        self._inbox.kick()

    def _voice_lists(self, wanted: list[str]) -> list[str]:
        reg = er.async_get(self.hass)
        return [e for e in dict.fromkeys(wanted) if (r := reg.async_get(e)) and r.domain == "todo" and r.platform in (*VOICE_PLATFORMS, HA_SHOPPING)]

    async def _set_scope(self, wanted: list[str]) -> None:
        """These people take part, no others. With a label, they get it or lose it."""
        if not wanted:
            raise _error("nobody_left")
        if label := self.options.get(CONF_PERSON_LABEL):
            reg = er.async_get(self.hass)
            for st in self.hass.states.async_all("person"):
                e = reg.async_get(st.entity_id)
                if e and (label in e.labels) != (st.entity_id in wanted):
                    reg.async_update_entity(e.entity_id, labels=e.labels | {label} if st.entity_id in wanted else e.labels - {label})
            self._set_options(**{CONF_SETUP_OPEN: None})
        else:
            self._set_options(**{CONF_PERSONS: wanted, CONF_SETUP_OPEN: None})

    # People coming and going

    async def async_set_person(self, pid: str, on: bool, delete: bool = False) -> None:
        """Someone takes part or not any more. Their tasks stay in Home Assistant unless delete is set."""
        scope = self.persons()
        if delete and (eid := self.person_list(pid)) and not available(self.hass.states.get(eid)):
            raise _error("list_unavailable")
        if on != (pid in scope):
            if on and not self.hass.states.get(pid):
                raise _error("person_missing")
            await self._set_scope(sorted({*scope, pid} if on else set(scope) - {pid}))
            if not on and self.options.get(CONF_INBOX_PERSON) == pid:
                self._set_options(**{CONF_INBOX_PERSON: None})
        if delete and not on:
            await self._delete_tasks(pid)
        await self.async_options_changed()

    async def _delete_tasks(self, pid: str) -> None:
        """Empty the person's own list, with the names of the lists. Attached files go with the nightly clean-up."""
        if not (eid := self.person_list(pid)):
            return
        # Reminders wait: they write to the same tasks
        async with self._reminder_lock:
            if uids := [i["uid"] for i in await self._items(eid)]:
                await self._todo("remove_item", eid, item=uids)
        self.data["myday"].pop(pid, None)
        if not self._person_exists(pid):
            self.data["lists"]["persons"].pop(pid, None)
            self.data["colors"].pop(pid, None)
            self.data["apps"].pop(pid, None)
        self._save()

    async def async_export_person(self, pid: str) -> tuple[str, str]:
        """File name and content: the person's own tasks as a table for Excel and other apps."""
        eid = self.person_list(pid)
        if not eid:
            raise _error("list_missing")
        if not available(self.hass.states.get(eid)):
            raise _error("list_unavailable")
        lx = lex(self.language)
        out = io.StringIO()
        # Excel in German expects semicolons
        table = csv.writer(out, delimiter=";" if self.language.lower().startswith("de") else ",")
        table.writerow(lx["csv"])
        for i in await self._items(eid):
            if i.get("summary") == MARKER:
                continue
            m = read_meta(i.get("description")) or {}
            done = i.get("status") == "completed"
            steps = [f"[{'x' if s[1] else ' '}] {s[0]}" for s in m.get("sub") or [] if isinstance(s, list) and len(s) > 1]
            table.writerow([_cell(x) for x in (
                i.get("summary"), m.get("l"), lx["csv_done" if done else "csv_open"], m.get("d") or str(i.get("due") or "")[:10],
                str(m.get("r") or "")[:16].replace("T", " "), "\n".join(steps), m.get("no") if m else i.get("description"),
                local_day(m.get("c")), local_day(m.get("xt")) if done else "",
            )])
        return f"TodoBear {self._name(pid)}.csv", f"\ufeff{out.getvalue()}"

    # Joining

    def _people_without_login(self) -> list[dict[str, str]]:
        """People created in Home Assistant whom no account belongs to yet: "That's me" on the page "Who are you?"."""
        found = []
        for item in self._person_storage():
            if not item.get("user_id") and (pid := self._entity_of(item["id"])):
                found.append({"id": pid, "name": item["name"]})
        return found

    def _person_collection(self) -> Any:
        data = self.hass.data[ha_person.DOMAIN]
        # A tuple up to Home Assistant 2026.10
        return data[1] if isinstance(data, tuple) else data.storage_collection

    def _person_storage(self) -> list[dict[str, Any]]:
        try:
            return list(self._person_collection().async_items())
        except (KeyError, IndexError, TypeError, AttributeError):
            _LOGGER.warning("Home Assistant's list of people could not be read")
            return []

    def _entity_of(self, item_id: str) -> str | None:
        return er.async_get(self.hass).async_get_entity_id("person", ha_person.DOMAIN, item_id)

    async def async_join(self, user: Any, person: str | None = None, name: str = "") -> str:
        """The calling user takes part. Without a person of their own they get one, admins can choose which."""
        me = self.person_of_user(user.id)
        if not me:
            if person and user.is_admin:
                await self._link_person(person, user.id)
            else:
                # Others get the name of their account: with a free choice they could take over the list of someone else
                called = (name.strip() if user.is_admin else "") or user.name or ""
                if not called:
                    raise _error("person_missing")
                await ha_person.async_create_person(self.hass, called, user_id=user.id)
            for _ in range(40):
                if me := self.person_of_user(user.id):
                    break
                await asyncio.sleep(0.05)
            if not me:
                raise _error("person_missing")
        scope = self.persons()
        if me not in scope:
            still_open = self.setup_open
            await self._set_scope(sorted({*scope, me}))
            if still_open and not user.is_admin:
                # Who else takes part is still for an admin to say
                self._set_options(**{CONF_SETUP_OPEN: True})
        await self.async_options_changed()
        return me

    async def _link_person(self, pid: str, user_id: str) -> None:
        item = next((i for i in self._person_storage() if not i.get("user_id") and self._entity_of(i["id"]) == pid), None)
        if not item:
            raise _error("person_missing")
        await self._person_collection().async_update_item(item["id"], {"user_id": user_id})


def _cell(value: Any) -> str:
    """A cell that starts like a formula would be run by Excel: with an apostrophe it stays text."""
    text = str(value or "")
    return f"'{text}" if text.startswith(("=", "+", "-", "@", "\t", "\r")) else text
