"""Inbox lists (Alexa, Google Tasks, …): their entries move to the shopping list or to a person."""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any

from homeassistant.core import callback
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from .const import (
    CONF_INBOX_PERSON,
    CONF_INBOX_SHOPPING,
    CONF_INBOX_SHOPPING_LISTS,
    CONF_INBOX_TASKS,
    CONF_INBOX_TASKS_LISTS,
)
from .parser import (
    MARKER,
    parse_task,
    shopping_from_task,
    write_meta,
)
from .core import available
from .tasks import Tasks

_LOGGER = logging.getLogger(__name__)

INBOX_LISTS = {CONF_INBOX_SHOPPING: CONF_INBOX_SHOPPING_LISTS, CONF_INBOX_TASKS: CONF_INBOX_TASKS_LISTS}


class Inbox(Tasks):
    """Inbox lists (Alexa, Google Tasks, …): their entries move to the shopping list or to a person."""

    @callback
    def _watch(self) -> None:
        shop = self.list_id("shopping")
        self._watched = {e for e in [shop, *self._inbox_sources(CONF_INBOX_SHOPPING), *self._inbox_sources(CONF_INBOX_TASKS)] if e}

    def _inbox_sources(self, option: str) -> list[str]:
        """Inbox lists: those chosen in the setup plus those carrying the label, never the app's own lists."""
        label = self.options.get(option)
        chosen = set(self.options.get(INBOX_LISTS[option]) or [])
        if not (label or chosen):
            return []
        reg = er.async_get(self.hass)
        own = {self.list_id("shopping"), self.list_id("history"), self.list_id("shared"), *self.data["lists"]["persons"].values()}
        return sorted(
            e.entity_id for e in reg.entities.values()
            if e.domain == "todo" and (e.entity_id in chosen or (label and label in e.labels)) and e.entity_id not in own
        )

    def inbox_watch(self) -> set[str]:
        """Inbox lists to keep an eye on: the chosen ones (even if removed meanwhile) and those with the label."""
        chosen = {e for option in INBOX_LISTS.values() for e in self.options.get(option) or []}
        return chosen | set(self._inbox_sources(CONF_INBOX_SHOPPING)) | set(self._inbox_sources(CONF_INBOX_TASKS))

    def inbox_person(self) -> str:
        """Who gets tasks that name nobody: the chosen person, as long as they take part, else the first."""
        persons = self.persons()
        chosen = self.options.get(CONF_INBOX_PERSON)
        return chosen if chosen in persons else persons[0] if persons else ""

    async def async_fetch_inbox(self) -> None:
        """Empty the inbox lists: shopping words go to the shopping list, tasks to the right person."""
        shop_src, task_src = self._inbox_sources(CONF_INBOX_SHOPPING), self._inbox_sources(CONF_INBOX_TASKS)
        if not (shop_src or task_src):
            return
        async with self._inbox_lock:
            reg = er.async_get(self.hass)
            google = [e for e in shop_src + task_src if (r := reg.async_get(e)) and r.platform == "google_tasks"]
            if google:
                await self.hass.services.async_call(
                    "homeassistant", "update_entity", {"entity_id": google}, blocking=True
                )
                await asyncio.sleep(3)
            for src in shop_src:
                for i in await self._open_inbox(src):
                    await self._to_shopping(src, i, i["summary"], self._origin(src, google))
            if task_src:
                await self._task_inbox(task_src, google)

    async def _open_inbox(self, src: str) -> list[dict[str, Any]]:
        st = self.hass.states.get(src)
        if not available(st) or not str(st.state).isdigit() or int(st.state) == 0:
            return []
        return [i for i in await self._items(src, ["needs_action"]) if (i.get("summary") or "").strip()]

    def _origin(self, src: str, google: list[str]) -> str:
        """Where an inbox item came from (⚙ s / q); "app" for Home Assistant's own shopping list (Assist)."""
        if src in google:
            return "google"
        e = er.async_get(self.hass).async_get(src)
        return "app" if e and e.platform == "shopping_list" else "alexa"

    async def _to_shopping(self, src: str, item: dict[str, Any], text: str, origin: str) -> None:
        """Move an inbox item to the shopping list, with its note. If that list is not loaded, the item stays where it is
        until the next round: Home Assistant drops additions to an unavailable list without an error."""
        shop = self.list_id("shopping")
        if not shop or not available(self.hass.states.get(shop)):
            return
        note = (item.get("description") or "").strip()
        await self._hand_over(src, item, shop, text, f"source:{origin}" + (f"\n{note}" if note else ""))

    async def _hand_over(self, src: str, item: dict[str, Any], eid: str, text: str, description: str) -> None:
        """Add it here, then take it out there. If Amazon or Google refuses to delete it, only that is tried again in the
        next rounds: otherwise the item would arrive once more every time."""
        key = (src, item["uid"], item["summary"])
        try:
            if key not in self._handed:
                await self._todo("add_item", eid, item=text, description=description)
                self._handed.add(key)
            await self._todo("remove_item", src, item=item["uid"])
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Could not move %s out of %s", item["uid"], src, exc_info=True)
        else:
            self._handed.discard(key)

    async def _task_inbox(self, sources: list[str], google: list[str]) -> None:
        shop, shared = self.list_id("shopping"), self.list_id("shared")
        first_shared = ""
        if shared:
            mk = [i for i in await self._items(shared) if i.get("summary") == MARKER]
            try:
                lists = json.loads(mk[0].get("description") or "[]") if mk else []
                first_shared = lists[0].get("n", "") if lists and isinstance(lists[0], dict) else ""
            except ValueError:
                first_shared = ""
        persons = self.persons()
        fallback = self.inbox_person()
        # Full names first: with two people of the same first name, "Anna Jones: …" reaches the right one
        names = [(self._name(p), p) for p in persons if " " in self._name(p)] + [(self.first_name(p), p) for p in persons]
        today = dt_util.now().date()
        stores, words, known = self.stores(), self._person_words(), self.known_words()
        for src in sources:
            origin = self._origin(src, google)
            for i in await self._open_inbox(src):
                text = i["summary"]
                buy = shopping_from_task(text, self.language, stores, words, known)
                if buy and shop:
                    await self._to_shopping(src, i, buy, origin)
                    continue
                d = parse_task(text, self.language, names, today)
                to_shared = d["target"] == "shared" and bool(first_shared)
                person = d["target"] if d["target"].startswith("person.") else fallback
                eid = shared if to_shared else self.person_list(person)
                due = d["d"] or (str(i.get("due"))[:10] if str(i.get("due") or "")[:4].isdigit() and int(str(i.get("due"))[:4]) > 2000 else "")
                meta = {"l": first_shared if to_shared else "", "d": due, "r": "", "rn": 0, "s": "Offen",
                        "sub": [], "no": i.get("description") or "", "c": dt_util.now().isoformat(),
                        "cp": person, "q": origin}
                if d["n"] and eid and available(self.hass.states.get(eid)):
                    await self._hand_over(src, i, eid, d["n"], write_meta(meta))
