"""People and the to-do lists the app adopts or creates for them."""

from __future__ import annotations

import asyncio
import logging

from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import callback
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from homeassistant.util import slugify

from .const import (
    COLORS,
    CONF_PERSON_LABEL,
    CONF_PERSONS,
    ITEM_FORMAT,
)
from .lexicon import lex
from .parser import (
    read_meta,
    write_meta,
)
from .core import Core, ITEM_STEPS, available

_LOGGER = logging.getLogger(__name__)


class Lists(Core):
    """People and the to-do lists the app adopts or creates for them."""

    def persons(self) -> list[str]:
        """Person entities in scope: those with the configured label, else the chosen ones, else all
        (in a fresh installation nobody until someone is chosen)."""
        label = self.options.get(CONF_PERSON_LABEL)
        chosen = self.options.get(CONF_PERSONS) or []
        if self.setup_open and not (label or chosen):
            return []
        reg = er.async_get(self.hass)
        out = []
        for st in self.hass.states.async_all("person"):
            if label:
                e = reg.async_get(st.entity_id)
                if not e or label not in e.labels:
                    continue
            elif chosen and st.entity_id not in chosen:
                continue
            out.append(st.entity_id)
        return sorted(out)

    def _name(self, pid: str) -> str:
        st = self.hass.states.get(pid)
        return (st.attributes.get("friendly_name") if st else None) or pid.split(".", 1)[1].replace("_", " ").title()

    def first_name(self, pid: str) -> str:
        return self._name(pid).split(" ")[0]

    def person_of_user(self, user_id: str | None) -> str:
        """Person entity of a Home Assistant user, or ""."""
        if user_id:
            for st in self.hass.states.async_all("person"):
                if st.attributes.get("user_id") == user_id:
                    return st.entity_id
        return ""

    def _person_words(self) -> dict[str, str]:
        """Lower-case full and first names → person id; full names first so they win."""
        full = {self._name(p).lower(): p for p in self.persons()}
        first = {self.first_name(p).lower(): p for p in self.persons()}
        return {**full, **{k: v for k, v in first.items() if k not in full}}

    def task_lists(self) -> dict[str, str | None]:
        """Task list entity → owner (person id, None for the shared list)."""
        out: dict[str, str | None] = {}
        for pid in self.persons():
            if eid := self.person_list(pid):
                out[eid] = pid
        if shared := self.list_id("shared"):
            out[shared] = None
        return out

    def all_task_lists(self) -> list[str]:
        """Every task list that exists, also of people who are not in scope any more."""
        reg = er.async_get(self.hass)
        lists = {self.list_id("shared"), *self.data["lists"]["persons"].values()}
        return [e for e in lists if e and (reg.async_get(e) or self.hass.states.get(e))]

    async def async_ensure_lists(self) -> None:
        """Adopt or create the to-do lists the app needs (shopping, history, shared, one per person)."""
        async with self._lists_lock:
            await self._ensure_lists()

    async def _ensure_lists(self) -> None:
        lx = lex(self.language)
        reg = er.async_get(self.hass)
        lists, own = self.data["lists"], self.data["lists"]["persons"]
        changed = False
        for key, name in (("shopping", lx["list_shopping"]), ("history", lx["list_history"]), ("shared", lx["list_shared"])):
            if (cur := lists.get(key)) and reg.async_get(cur):
                continue
            if eid := await self._adopt_or_create(name):
                lists[key] = eid
                changed = True
        # In the order they got their lists: if two people ended up with the same one (same first name, up to 0.17),
        # the first keeps it and the other gets a list of their own
        scope = self.persons()
        for pid in [*(p for p in own if p in scope), *(p for p in scope if p not in own)]:
            taken = self._taken_lists(pid)
            if (cur := own.get(pid)) and reg.async_get(cur) and cur not in taken:
                continue
            for name in dict.fromkeys((self.first_name(pid), self._name(pid), f"{self._name(pid)} ({pid.split('.', 1)[1]})")):
                eid = await self._adopt_or_create(lx["list_person"].format(name=name), taken)
                if eid:
                    # A person who is gone leaves the list to the one taking it over (same name, new person entity)
                    for other in [p for p, e in own.items() if e == eid and p != pid and not self._person_exists(p)]:
                        del own[other]
                    own[pid] = eid
                    changed = True
                    break
        if changed:
            self._save()
            self._watch()
            self._changed()

    def colors(self) -> dict[str, str]:
        """Profile color of each person. Whoever has none gets a free one and keeps it: when others choose, nobody
        else changes color."""
        given, persons = self.data["colors"], self.persons()
        for pid in persons:
            if given.get(pid) not in COLORS:
                used = [given.get(p) for p in given if p != pid]
                given[pid] = min(COLORS, key=used.count)
                self._save()
        return {p: given[p] for p in persons}

    def _person_exists(self, pid: str) -> bool:
        return self.hass.states.get(pid) is not None or er.async_get(self.hass).async_get(pid) is not None

    def _taken_lists(self, pid: str) -> set[str]:
        """Lists pid must not get: the common ones, those of other people (also of people not in scope any more), and
        of people with the same list only those who got it earlier."""
        lists = self.data["lists"]
        taken = {e for k in ("shopping", "history", "shared") if (e := lists.get(k))}
        own = lists["persons"]
        before = True
        for other, eid in own.items():
            if other == pid:
                before = False
            elif self._person_exists(other) and (before or eid != own.get(pid)):
                taken.add(eid)
        return taken

    async def _adopt_or_create(self, name: str, taken: set[str] | frozenset[str] = frozenset()) -> str | None:
        """Entity ID of the to-do list with this name, created if there is none; None if it belongs to someone else."""
        eid = f"todo.{slugify(name)}"
        if eid in taken:
            return None
        if er.async_get(self.hass).async_get(eid) or self.hass.states.get(eid):
            return eid
        eid = self._local_list(name) or await self._create_list(name)
        return None if eid in taken else eid

    def _local_list(self, name: str) -> str | None:
        """Local To-do list created under this name, whatever its entity ID is by now."""
        reg = er.async_get(self.hass)
        for entry in self.hass.config_entries.async_entries("local_todo"):
            if slugify(str(entry.data.get("todo_list_name") or "")) == slugify(name):
                for e in er.async_entries_for_config_entry(reg, entry.entry_id):
                    if e.domain == "todo":
                        return e.entity_id
        return None

    async def _create_list(self, name: str) -> str | None:
        """Create a Local To-do list and return its entity id."""
        try:
            result = await self.hass.config_entries.flow.async_init(
                "local_todo", context={"source": SOURCE_USER}, data={"todo_list_name": name}
            )
        except Exception:  # noqa: BLE001 - creating a list must never break setup
            _LOGGER.exception("Could not create the to-do list %s", name)
            return None
        if result.get("type") != FlowResultType.CREATE_ENTRY:
            _LOGGER.warning("To-do list %s was not created: %s", name, result.get("reason"))
            return None
        entry_id = result["result"].entry_id
        reg = er.async_get(self.hass)
        for _ in range(60):
            ents = [e.entity_id for e in er.async_entries_for_config_entry(reg, entry_id) if e.domain == "todo"]
            if ents:
                _LOGGER.info("Created to-do list %s (%s)", name, ents[0])
                return ents[0]
            await asyncio.sleep(0.25)
        return None

    @callback
    def _list_renamed(self, old: str, new: str) -> None:
        """One of the app's lists got another entity ID in Home Assistant: keep using it."""
        lists = self.data["lists"]
        changed = False
        for group in (lists, lists["persons"]):
            for key, eid in group.items():
                if eid == old:
                    group[key] = new
                    changed = True
        if changed:
            self._save()
            self._watch()
            self._changed()

    async def _migrate_items(self) -> None:
        """Bring the ⚙ blocks in all lists up to ITEM_FORMAT, one step after the other. Runs once; if a list is not
        there (yet) or a write fails, it tries again at the next start (every step can run twice)."""
        have = int(self.data.get("format") or 1)
        if have >= ITEM_FORMAT:
            return
        lists = [eid for eid in dict.fromkeys((self.list_id("shopping"), self.list_id("history"), self.list_id("shared"),
                                               *self.data["lists"]["persons"].values())) if eid]
        if not all(available(self.hass.states.get(eid)) for eid in lists):
            return
        try:
            for step in range(have + 1, ITEM_FORMAT + 1):
                changed = 0
                for eid in lists:
                    for item in await self._items(eid):
                        m = read_meta(item.get("description"))
                        if m is None:
                            continue
                        new = ITEM_STEPS[step](dict(m))
                        if new != m:
                            await self._todo("update_item", eid, item=item["uid"], description=write_meta(new))
                            changed += 1
                self.data["format"] = step
                self._save()
                _LOGGER.info("Lists brought to data format %s (%s items changed)", step, changed)
        except Exception:  # noqa: BLE001 - next start continues where this one stopped
            _LOGGER.warning("Could not bring the lists to data format %s, trying again at the next start", ITEM_FORMAT, exc_info=True)

    def _watch(self) -> None:
        """The lists changed: watch the right ones (inbox.py)."""
        raise NotImplementedError
