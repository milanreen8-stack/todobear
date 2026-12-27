"""Tasks of a shared list given to one person (⚙ p, by ⚙ pv): that person hears about it once.

As with new shared lists (moving.py), the integration looks at the list instead of having the cards report it. That
covers what was given offline or in another household, and what is taken back within a moment causes no push.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.components.todo import DOMAIN as TODO_DOMAIN
from homeassistant.const import EVENT_CALL_SERVICE
from homeassistant.core import Event, callback
from homeassistant.helpers.event import async_call_later

from .const import ACTION_DONE
from .lexicon import lex, list_shown
from .parser import MARKER, read_meta
from .tasks import Tasks

SOON = 3  # seconds after a change


class Assigning(Tasks):
    """Tells people about the tasks they are given."""

    def __init__(self, *args: Any) -> None:
        super().__init__(*args)
        self._assign_timer: Callable[[], None] | None = None

    @callback
    def async_start_assigning(self) -> None:
        self._unsubs += [
            self.hass.bus.async_listen(EVENT_CALL_SERVICE, self._on_shared_change, event_filter=self._shared_change_filter),
            self._stop_assigning,
        ]

    @callback
    def _stop_assigning(self) -> None:
        if self._assign_timer:
            self._assign_timer()
            self._assign_timer = None

    @callback
    def _shared_change_filter(self, data: Any) -> bool:
        if data["domain"] != TODO_DOMAIN or data["service"] not in ("add_item", "update_item", "remove_item"):
            return False
        eid = data["service_data"].get("entity_id")
        return self.list_id("shared") in (eid if isinstance(eid, list) else [eid])

    @callback
    def _on_shared_change(self, _event: Event) -> None:
        self._stop_assigning()
        self._assign_timer = async_call_later(self.hass, SOON, self._assign_now)

    async def _assign_now(self, _now: Any) -> None:
        self._assign_timer = None
        await self.async_check_assigned()

    async def async_check_assigned(self) -> None:
        """Push to people who were given a task, and take the push off their phones once it is done or someone else's."""
        eid = self.list_id("shared")
        if not eid or not self.is_whole(eid):
            return
        try:
            items = await self._items(eid, ["needs_action"])
        except Exception:  # noqa: BLE001 - next minute
            return
        people = self.persons()
        tasks = {i["uid"]: (i, m) for i in items if i.get("summary") != MARKER and (m := read_meta(i.get("description"))) and m.get("p") in people}
        known: dict[str, list[Any]] | None = self.data["assigned"]
        now: dict[str, list[Any]] = {}
        pushes, over = [], []
        for uid, (item, m) in tasks.items():
            before = (known or {}).get(uid)
            if before and before[0] == m["p"]:
                now[uid] = before
                continue
            # Not to oneself, and not again for each task of a series
            tell = known is not None and m.get("pv") != m["p"] and (before is not None or not m.get("rv"))
            now[uid] = [m["p"], int(tell)]
            if tell:
                pushes.append((item, m))
        for uid, (person, told) in (known or {}).items():
            if told and now.get(uid, [""])[0] != person:
                over.append((person, uid))
        if now == known:
            return
        self.data["assigned"] = now
        self._save()
        for person, uid in over:
            await self.async_unpush(person, f"todo_app_for_{uid}")
        lx = lex(self.language)
        for item, m in pushes:
            by = self._giver(m.get("pv"))
            await self.async_push(
                m["p"], lx["assigned"].format(name=by) if by else lx["assigned_none"],
                item["summary"], f"todo_app_for_{item['uid']}",
                [{"action": f"{ACTION_DONE}|{eid}|{item['uid']}", "title": lx["done"]}], "active",
                detail=list_shown(str(m.get("l") or ""), self.language) or lx["tasks"],
            )

    def _giver(self, person: Any) -> str:
        """First name of who gave the task; "h.Name" is someone of another household."""
        person = str(person or "")
        return self.first_name(person) if person.startswith("person.") else person[2:] if person.startswith("h.") else ""
