"""Statistics: My Day per person and day, figures for the statistics page, bears of the month."""

from __future__ import annotations

from datetime import date, timedelta
import logging
import random
import time
from typing import Any

from homeassistant.core import callback
from homeassistant.util import dt as dt_util

from .const import (
    CONF_BEARS_PUSH,
    PANEL_URL,
    URL_BEARS,
)
from . import bears
from .parser import (
    MARKER,
    read_meta,
    write_meta,
)
from .core import local_day
from .push import Push

_LOGGER = logging.getLogger(__name__)

# My Day per person and day ([planned, done]) is kept this long; statistics are computed again after this many seconds
MYDAY_KEEP = timedelta(days=800)

STATS_CACHE = 60

# A list that is not loaded at midnight: the day is counted once it is there, at the latest at this hour
MYDAY_WAIT = 6


class Statistics(Push):
    """Statistics: My Day per person and day, figures for the statistics page, bears of the month."""

    async def _myday_catch_up(self) -> None:
        """Counting My Day starts with the first start of this version; a day missed while Home Assistant was off is
        recorded afterwards as well as it still can be (tasks planned again since then are missing)."""
        yesterday = dt_util.now().date() - timedelta(days=1)
        if not self.data["myday_since"]:
            self.data["myday_since"] = (yesterday + timedelta(days=1)).isoformat()
            self.data["myday_at"] = yesterday.isoformat()
            self._save()
        elif self.data["myday_at"] < yesterday.isoformat():
            await self.async_record_myday(yesterday)

    async def async_record_myday(self, day: date) -> None:
        """End of a day: per person, how many tasks were in My Day and how many of them got done that day. Each task
        left open counts one more day left over (⚙ mv)."""
        iso = day.isoformat()
        if self.data["myday_at"] >= iso:
            return
        shared = self.list_id("shared")
        wanted = [eid for eid in {shared, *(self.person_list(p) for p in self.persons())} if eid]
        if dt_util.now().hour < MYDAY_WAIT and not all(self.is_available(eid) for eid in wanted):
            return
        lists: dict[str, list[dict[str, Any]]] = {}
        for eid in wanted:
            try:
                lists[eid] = await self._items(eid)
            except Exception:  # noqa: BLE001
                lists[eid] = []
        # From here on this day counts as recorded, also for a second call while the tasks are written
        self.data["myday_at"] = iso
        left: dict[tuple[str, str], tuple[dict[str, Any], int]] = {}
        for pid in self.persons():
            slug = pid.split(".", 1)[1]
            planned = done = 0
            for eid in (self.person_list(pid), shared):
                for i in lists.get(eid or "", []):
                    m = read_meta(i.get("description"))
                    if not m or (m.get("day") if eid != shared else (m.get("dy") or {}).get(slug)) != iso:
                        continue
                    planned += 1
                    if i.get("status") == "completed":
                        done += int(local_day(m.get("xt") or i.get("completed")) == iso)
                    else:
                        key = (eid, i["uid"])
                        left[key] = (i, left.get(key, (i, 0))[1] + 1)
            if planned:
                self.data["myday"].setdefault(pid, {})[iso] = [planned, done]
        for (eid, uid), (i, times) in left.items():
            m = read_meta(i.get("description")) or {}
            m["mv"] = int(m.get("mv") or 0) + times
            try:
                await self._todo("update_item", eid, item=uid, description=write_meta(m))
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Could not count %s as left over", i.get("summary"), exc_info=True)
        cut = (day - MYDAY_KEEP).isoformat()
        for days in self.data["myday"].values():
            for k in [k for k in days if k < cut]:
                del days[k]
        self._stats = None
        self._save()

    async def async_statistics(self) -> dict[str, Any]:
        """Numbers per person for the household comparison of the statistics page. Only dates and counts, no titles:
        done tasks as [day, hour, hours from creation to done or None, in the shared list 0/1, due day or ""], days of
        new tasks and of checked-off shopping items, and My Day per day ([planned, done])."""
        if self._stats and time.monotonic() - self._stats[0] < STATS_CACHE:
            return self._stats[1]
        people = self.persons()
        out: dict[str, dict[str, Any]] = {
            p: {"id": p, "name": self.first_name(p), "done": [], "new": [], "shop": [], "myday": dict(self.data["myday"].get(p, {}))}
            for p in people
        }

        def who(value: Any, owner: str | None) -> str | None:
            return value if value in out else owner

        for eid, owner in self.task_lists().items():
            try:
                items = await self._items(eid)
            except Exception:  # noqa: BLE001
                continue
            for i in items:
                if i.get("summary") == MARKER:
                    continue
                m = read_meta(i.get("description")) or {}
                if not m.get("rv") and (p := who(m.get("cp"), owner)) and (day := local_day(m.get("c"))):
                    out[p]["new"].append(day)
                if i.get("status") != "completed":
                    continue
                p = who(m.get("x"), owner)
                stamp = dt_util.parse_datetime(str(m.get("xt") or i.get("completed") or ""))
                if not p or not stamp:
                    continue
                stamp = dt_util.as_local(stamp)
                # Repeating tasks were not lying around, they were not due yet
                begun = None if m.get("ro") or m.get("rr") or m.get("rv") else dt_util.parse_datetime(str(m.get("c") or ""))
                hours = round(max(0.0, (stamp - begun).total_seconds()) / 3600, 2) if begun else None
                out[p]["done"].append([stamp.date().isoformat(), stamp.hour, hours, int(owner is None), str(m.get("d") or "")[:10]])
        for key, done in (("history", None), ("shopping", ["completed"])):
            eid = self.list_id(key)
            if not eid:
                continue
            try:
                items = await self._items(eid, done)
            except Exception:  # noqa: BLE001
                continue
            for i in items:
                m = read_meta(i.get("description")) or {}
                day = str(m.get("d") or "")[:10] if key == "history" else local_day(m.get("xt") or i.get("completed"))
                if m.get("x") in out and day:
                    out[m["x"]]["shop"].append(day)
        result = {"since": self.data["myday_since"], "today": dt_util.now().date().isoformat(), "persons": [out[p] for p in people]}
        self._stats = (time.monotonic(), result)
        return result

    @callback
    def _bears_tick(self, _now: Any) -> None:
        self.hass.async_create_task(self.async_bears_push(), eager_start=True)

    async def async_bears_push(self) -> None:
        """On the 1st from 18:00, once: the bears of the past month (busy, shopping, speedy) to everyone, with a
        picture of them. Needs two people; a month nobody earned a title in sends nothing."""
        now = dt_util.now()
        if now.day != 1 or now.hour < 18 or not self.options.get(CONF_BEARS_PUSH, True):
            return
        month = (now.date().replace(day=1) - timedelta(days=1)).strftime("%Y-%m")
        people = self.persons()
        if self.data["bears_sent"] == month or len(people) < 2:
            return
        self.data["bears_sent"] = month
        self._save()
        lang = "de" if self.language.split("-")[0] == "de" else "en"
        stats = await self.async_statistics()
        won = bears.titles(stats["persons"], month, lang)
        if not any(won.values()):
            return
        title, message = bears.message(won, {p["id"]: p["name"] for p in stats["persons"]}, month, lang)
        picture = "".join(
            f"{bears.PICTURE[key][0]}{random.randrange(bears.VARIANTS)}" for key in bears.TITLES if won[key]
        )
        for pid in people:
            await self.async_push(
                pid, title, message, "todo_app_bears", [], "active",
                url=f"/{PANEL_URL}?statistik=haushalt&monat={month}", image=f"{URL_BEARS}?b={picture}",
            )
