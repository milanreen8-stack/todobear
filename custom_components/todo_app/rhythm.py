"""Repeating tasks: the rhythm (⚙ rr) and the next date. Pure functions, no Home Assistant imports.

rr: {"u": "d", "w", "m" or "y", "n": every n-th, "w": [weekdays, Monday is 1], "t": day of the month, "a": 1 = counted
from the day it was done}. The cards have the same rules in frontend-src/aufgaben/wiederholen.js; both are tested with
tests/fixtures/rhythm.json.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any


def _int(v: Any, low: int, high: int) -> bool:
    return isinstance(v, int) and not isinstance(v, bool) and low <= v <= high


def rhythm(rr: Any) -> dict[str, Any] | None:
    """The rhythm as it should be, or None if this is none (a list can be edited by anything)."""
    if not isinstance(rr, dict) or rr.get("u") not in ("d", "w", "m", "y") or not _int(rr.get("n"), 1, 99):
        return None
    out: dict[str, Any] = {"u": rr["u"], "n": rr["n"]}
    if rr.get("a") == 1:
        return {**out, "a": 1}
    if rr["u"] == "w":
        days = rr.get("w")
        if not isinstance(days, list) or not days or not all(_int(w, 1, 7) for w in days):
            return None
        out["w"] = sorted(set(days))
    elif rr["u"] != "d":
        if not _int(rr.get("t"), 1, 31):
            return None
        out["t"] = rr["t"]
    return out


def to_date(value: Any) -> date | None:
    try:
        return date.fromisoformat(str(value or "")[:10])
    except ValueError:
        return None


def _months(d: date, months: int, day: int) -> date:
    """That many months later, on this day or the last one of a shorter month."""
    year, month = divmod(d.year * 12 + d.month - 1 + months, 12)
    last = (date(year + (month == 11), (month + 1) % 12 + 1, 1) - timedelta(days=1)).day
    return date(year, month + 1, min(day, last))


def next_date(rr: dict[str, Any], planned: date, due: date, done: date) -> date:
    """The date after one was done. planned: its date in the rhythm; due: where someone moved it to (else the same).
    What was missed is left out."""
    unit, n = rr["u"], rr["n"]
    if rr.get("a"):
        if unit in "dw":
            return done + timedelta(days=n * (7 if unit == "w" else 1))
        return _months(done, n * (12 if unit == "y" else 1), done.day)
    after = max(planned, due, done)
    if unit == "d":
        return planned + timedelta(days=((after - planned).days // n + 1) * n)
    if unit == "w":
        monday = planned - timedelta(days=planned.weekday())
        monday += timedelta(weeks=(after - monday).days // (7 * n) * n)
        return next(d for week in (0, n) for w in rr["w"] if (d := monday + timedelta(days=7 * week + w - 1)) > after)
    step = n * (12 if unit == "y" else 1)
    i = max(1, ((after.year - planned.year) * 12 + after.month - planned.month) // step)
    while (d := _months(planned, i * step, rr["t"])) <= after:
        i += 1
    return d


def follow(m: dict[str, Any]) -> None:
    """The due date (⚙ d) was changed outside the app. The first task of a series sets the rhythm, so that follows; of
    a later one (it has ⚙ rd) only this one moves."""
    rr, d = rhythm(m.get("rr")), to_date(m.get("d"))
    if not rr or not d or m.get("rd"):
        return
    if len(rr.get("w") or []) == 1:
        rr["w"] = [d.isoweekday()]
    if "t" in rr:
        rr["t"] = d.day
    m["rr"] = rr
    if offset := reminder_offset(m):
        m["rz"] = offset


def reminder_offset(m: dict[str, Any]) -> list[Any] | None:
    """The reminder relative to the date in the rhythm: [days, "HH:MM"]."""
    planned, day, time = to_date(m.get("rd") or m.get("d")), to_date(m.get("r")), str(m.get("r") or "")[11:16]
    return [(day - planned).days, time] if planned and day and len(time) == 5 else None


def reminder_at(offset: Any, planned: date) -> str:
    """The reminder for a date in the rhythm, or ""."""
    if not isinstance(offset, list) or len(offset) != 2 or not _int(offset[0], -3700, 3700) or len(str(offset[1])) != 5:
        return ""
    return f"{(planned + timedelta(days=offset[0])).isoformat()}T{offset[1]}:00"
