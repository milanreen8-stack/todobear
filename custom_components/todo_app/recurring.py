"""Repeating tasks: once one is done, the next one is added; unchecking takes that back.

Only the integration does this, whoever checked it off (cards, push, Home Assistant's own view, an automation, the other
household). It looks at the lists after each check-off and at the start, and may stop anywhere in between:

- A completed task that still has its rhythm (⚙ rr) has no successor yet. The next one names it in ⚙ rv. Once that is
  there, the rhythm of the completed one moves to ⚙ ro, so that a successor someone deletes does not come back.
- An open task with ⚙ ro was unchecked. If nobody changed the successor (⚙ rh), it goes again.

In a list shared with another household both may add the next one. It has the same id (⚙ g) in both, made from that of
the one before, so it is the same task.
"""

from __future__ import annotations

from collections.abc import Callable
import hashlib
import json
import logging
from typing import Any

from homeassistant.components.todo import DOMAIN as TODO_DOMAIN
from homeassistant.const import EVENT_CALL_SERVICE, EVENT_STATE_CHANGED
from homeassistant.core import Event, callback
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

from .core import available, local_day, now_iso
from .households import Households
from .parser import MARKER, read_meta, write_meta
from .rhythm import next_date, reminder_at, reminder_offset, rhythm, to_date
from .tasks import FEATURE_DUE_DATE

_LOGGER = logging.getLogger(__name__)

SOON = 0.5  # seconds after a check-off
AGAIN = 60  # seconds until the next try if a list could not be written

Item = dict[str, Any]


def next_id(gid: str) -> str:
    """Id of the next task in a list shared with another household."""
    return hashlib.sha256(f"{gid} next".encode()).hexdigest()[:16]


def again_id(gid: str) -> str:
    """Id instead of this one, whose task was removed when the one before was unchecked. Removed ids never come back."""
    return hashlib.sha256(f"{gid} again".encode()).hexdigest()[:16]


def _print(title: str, m: dict[str, Any]) -> str:
    """Changes when someone changes the task. Not with its list, which can be renamed or shared as a whole."""
    files = [f.get("i") for f in m.get("f") or [] if isinstance(f, dict)]
    what = [title, *(m.get(k) or "" for k in ("d", "r", "no", "day")), m.get("s") or "Offen", m.get("sub") or [],
            m.get("dy") or {}, m.get("nach") or [], m.get("rr"), files, *([m["p"]] if m.get("p") else []), *([m["pr"]] if m.get("pr") else [])]
    return hashlib.sha256(json.dumps(what, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]


class Recurring(Households):
    """Repeating tasks."""

    def __init__(self, *args: Any) -> None:
        super().__init__(*args)
        self._repeat_lists: set[str] = set()
        self._repeat_timer: Callable[[], None] | None = None

    @callback
    def async_start_recurring(self) -> None:
        self._unsubs += [
            self.hass.bus.async_listen(EVENT_CALL_SERVICE, self._on_checked, event_filter=self._checked_filter),
            self.hass.bus.async_listen(EVENT_STATE_CHANGED, self._on_task_list, event_filter=self._task_list_filter),
            self._stop_recurring,
        ]
        self._look_for_done(self.task_lists())

    @callback
    def _stop_recurring(self) -> None:
        if self._repeat_timer:
            self._repeat_timer()
            self._repeat_timer = None

    @callback
    def _checked_filter(self, data: Any) -> bool:
        return data["domain"] == TODO_DOMAIN and data["service"] == "update_item" and "status" in data["service_data"]

    @callback
    def _on_checked(self, event: Event) -> None:
        eid = event.data["service_data"].get("entity_id")
        self._look_for_done(eid if isinstance(eid, list) else [eid])

    @callback
    def _task_list_filter(self, data: Any) -> bool:
        return data["entity_id"].startswith("todo.") and data["entity_id"] in self.task_lists()

    @callback
    def _on_task_list(self, event: Event) -> None:
        self._look_for_done([event.data["entity_id"]])

    @callback
    def _look_for_done(self, lists: Any, delay: float = SOON) -> None:
        if found := set(lists) & set(self.task_lists()):
            self._repeat_lists |= found
            self._stop_recurring()
            self._repeat_timer = async_call_later(self.hass, delay, self._repeat_now)

    async def _repeat_now(self, _now: Any) -> None:
        self._repeat_timer = None
        await self.async_repeat()

    async def async_repeat(self) -> None:
        """Bring the series in the lists that changed up to date."""
        lists, self._repeat_lists = self._repeat_lists, set()
        async with self._reminder_lock:
            for eid in lists:
                try:
                    await self._repeat_list(eid)
                except Exception:  # noqa: BLE001
                    _LOGGER.warning("Could not add the next repeating task in %s, trying again", eid, exc_info=True)
                    self._look_for_done([eid], AGAIN)

    async def _repeat_list(self, eid: str) -> None:
        if not available(self.hass.states.get(eid)):
            return  # looked at once it is back
        items = [(i, m) for i in await self._items(eid) if i.get("summary") != MARKER and (m := read_meta(i.get("description")))]
        for i, m in items:
            done = i.get("status") == "completed"
            if not (m.get("rr") if done else m.get("ro")):
                continue
            ids, deleted = self._next_ids(m["g"]) if isinstance(m.get("g"), str) else ([], False)
            following = next(((j, n) for j, n in items if j is not i and (n.get("rv") == i["uid"] or n.get("g") in ids)), None)
            if done:
                await self._checked(eid, i, m, following, ids[-1] if ids else None, deleted)
            else:
                await self._unchecked(eid, i, m, following)

    async def _checked(self, eid: str, item: Item, m: dict[str, Any], following: Any, gid: str | None, deleted: bool) -> None:
        rr = rhythm(m["rr"])
        if rr and (new := self._next(item, m, rr)):
            if following:
                j, n = following
                if not n.get("rv") and j.get("status") != "completed":
                    # It came from the other household, which does not know what this one keeps to itself
                    own = {k: new[k] for k in ("r", "rn", "rp", "rz", "f", "k", "q") if k in new and not n.get(k)}
                    n = {**n, **own, "rv": item["uid"]}
                    n["rh"] = _print(j["summary"], n)
                    await self.update_item(eid, j["uid"], n)
            elif not deleted:
                await self._add_next(eid, item, new, gid)
        rest = {k: v for k, v in m.items() if k != "rr"}
        await self.update_item(eid, item["uid"], {**rest, "ro": rr} if rr else rest)

    async def _add_next(self, eid: str, item: Item, new: dict[str, Any], gid: str | None) -> None:
        if gid:
            new["g"] = gid
        new["rh"] = _print(item["summary"], new)
        data = {}
        if int(self.hass.states.get(eid).attributes.get("supported_features") or 0) & FEATURE_DUE_DATE:
            data["due_date"] = new["dn"] = new["d"]
        uid = await self._add(eid, item["summary"], write_meta(new), **data)
        # In the place of the one that is done. Only for the looks: new ones are at the end otherwise
        try:
            if entity := self.hass.data[TODO_DOMAIN].get_entity(eid):
                await entity.async_move_todo_item(uid=uid, previous_uid=item["uid"])
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Could not move the next task in %s", eid, exc_info=True)

    async def _unchecked(self, eid: str, item: Item, m: dict[str, Any], following: Any) -> None:
        rr = m.pop("ro")
        same = None
        if following:
            j, n = following
            if j.get("status") != "completed" and n.get("rh") and n["rh"] == _print(j["summary"], n):
                same = j["uid"]
                m.setdefault("rr", rr)
        await self.update_item(eid, item["uid"], m)
        if same:
            await self._remove(eid, [same])

    def _next_ids(self, gid: str) -> tuple[list[str], bool]:
        """Ids the next task has had, last the one it has or gets, and whether someone deleted it. If it went before the
        task was checked off (this time), that was because the task had been unchecked: then there is another one."""
        lists = [x for h in self.data["households"].values() for x in h["lists"].values()]
        # [value, stamp]. Still open there: checked off just now
        checked = [d[1] for x in lists if (d := x["tasks"].get(gid, {}).get("done")) and isinstance(d[0], list) and d[0][0]]
        ids = [next_id(gid)]
        while gone := [x["gone"][ids[-1]] for x in lists if ids[-1] in x["gone"]]:
            if checked and max(gone) > max(checked):
                return ids, True
            ids.append(again_id(ids[-1]))
        return ids, False

    @staticmethod
    def _next(item: Item, m: dict[str, Any], rr: dict[str, Any]) -> dict[str, Any] | None:
        """⚙ block of the next task. My Day, "waiting for" and who did it belong to the one that is done."""
        today = dt_util.now().date()
        done = min(to_date(local_day(m.get("xt") or item.get("completed"))) or today, today)
        due = to_date(m.get("d")) or done
        planned = to_date(m.get("rd")) or due
        try:
            day = next_date(rr, planned, due, done)
            offset = m.get("rz") or reminder_offset(m)
            remind = reminder_at(offset, day)
        except (ValueError, OverflowError):  # after the year 9999
            return None
        new = {"l": m.get("l") or "", "d": day.isoformat(), "r": "", "rn": 0, "s": "Offen",
               "sub": [[s[0], 0] for s in m.get("sub") or [] if isinstance(s, list) and s], "no": m.get("no") or "",
               "c": now_iso(), "rr": rr, "rd": day.isoformat(), "rv": item["uid"]}
        new.update({k: m[k] for k in ("cp", "p", "pv", "pr", "f", "k", "q") if m.get(k)})
        if remind:
            new["rz"] = offset
            # Done so early that the next reminder would have been before: only this one is left out
            if remind > dt_util.now().strftime("%Y-%m-%dT%H:%M:%S"):
                new["r"] = remind
                if m.get("rp"):
                    new["rp"] = m["rp"]
        return new
