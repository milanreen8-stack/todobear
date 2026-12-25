"""How two households agree on a task. Pure functions, no Home Assistant imports.

What belongs to the task itself is shared, split into the fields below. Each field has a value and a stamp
[milliseconds, household]; the later stamp wins. Both sides apply the same rules to the same messages, in any order and
as often as they arrive, and end up the same. Reminders, My Day, files and people stay in each household.
"""

from __future__ import annotations

import hashlib
import json
import re
from typing import Any

from .rhythm import rhythm

Stamp = list[Any]  # [ms, "a" or "b"]
Record = dict[str, list[Any]]  # field → [value, stamp]

STATUS = ("Offen", "In Arbeit", "Warten", "Erledigt")
GID = re.compile(r"^[0-9a-f]{16}$")
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
PRIORITIES = (1, 2, 3)  # urgent, important, can wait; 0 between households: none
MAX_TITLE, MAX_NOTE, MAX_STEPS, MAX_WAIT = 1000, 40_000, 300, 100
# A clock that is wrong by more than this does not count: its changes would win for ever
MAX_AHEAD = 24 * 3600 * 1000


def _text(limit: int) -> Any:
    return lambda v: isinstance(v, str) and len(v) <= limit


def _done(v: Any) -> bool:
    """[done, status, by, at]"""
    return (isinstance(v, list) and len(v) == 4 and v[0] in (0, 1) and v[1] in STATUS
            and isinstance(v[2], str) and len(v[2]) <= 100 and isinstance(v[3], str) and len(v[3]) <= 40)


def _steps(v: Any) -> bool:
    return isinstance(v, list) and len(v) <= MAX_STEPS and all(
        isinstance(s, list) and len(s) == 2 and isinstance(s[0], str) and s[1] in (0, 1) for s in v
    ) and sum(len(s[0]) for s in v) <= MAX_NOTE


def _repeat(v: Any) -> bool:
    """[] or [rhythm, date in the rhythm (or "")], see rhythm.py"""
    return v == [] or (isinstance(v, list) and len(v) == 2 and isinstance(v[0], dict) and rhythm(v[0]) == v[0]
                       and isinstance(v[1], str) and (v[1] == "" or bool(DATE.match(v[1]))))


def _for(v: Any) -> bool:
    """[] or [who has the task, household of that person ("a" or "b"), who gave it (or ""), household of that person]"""
    return v == [] or (isinstance(v, list) and len(v) == 4 and all(isinstance(n, str) and len(n) <= 100 for n in v)
                       and v[0] != "" and v[1] in ("a", "b") and v[3] in ("a", "b", ""))


# Field → is this a proper value? What another household sends is checked before it touches a list.
FIELDS: dict[str, Any] = {
    "title": lambda v: isinstance(v, str) and 0 < len(v.strip()) and len(v) <= MAX_TITLE and not v.startswith("⚙"),
    "done": _done,
    "due": lambda v: v == "" or (isinstance(v, str) and bool(DATE.match(v))),
    "steps": _steps,
    "note": _text(MAX_NOTE),
    "wait": lambda v: isinstance(v, list) and len(v) <= MAX_WAIT and all(isinstance(g, str) and GID.match(g) for g in v),
    "made": lambda v: isinstance(v, list) and len(v) == 2 and _text(100)(v[0]) and _text(40)(v[1]),
    "files": lambda v: isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= 1000,
    # Added later. Only between households that both know it (households.ABILITIES), or they would never agree
    "repeat": _repeat,
    "for": _for,
    "prio": lambda v: isinstance(v, int) and not isinstance(v, bool) and v in (0, *PRIORITIES),
}
# Field → ability the other household needs for it
NEEDS = {"repeat": "repeat", "for": "assign", "prio": "prio"}


# The same for an item of a shopping list (household_shopping.py)
SHOP: dict[str, Any] = {
    "name": lambda v: isinstance(v, str) and 0 < len(v.strip()) and len(v) <= MAX_TITLE and not v.startswith("⚙"),
    "qty": _text(100),
    "store": _text(100),
    "dept": _text(100),
    "urgent": lambda v: isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= 9,
    "note": _text(MAX_NOTE),
    "for": _text(100),
    "done": lambda v: isinstance(v, list) and len(v) == 3 and v[0] in (0, 1) and _text(100)(v[1]) and _text(40)(v[2]),
    "made": FIELDS["made"],
    "from": _text(20),
    # As typed. The household the list belongs to sorts it in with its own stores and departments
    "raw": _text(MAX_TITLE),
}


def stamp_ok(t: Any, now: int) -> bool:
    return (isinstance(t, list) and len(t) == 2 and isinstance(t[0], int) and not isinstance(t[0], bool)
            and 0 <= t[0] <= now + MAX_AHEAD and t[1] in ("a", "b"))


def merge_steps(first: list[Any], last: list[Any], base: list[Any]) -> list[Any]:
    """Both changed the steps: keep what either side added, ticked, unticked or removed. Order as in the later one."""
    was, one, two = ({s[0]: s[1] for s in v} for v in (base, first, last))
    out = []
    for text, tick in ((s[0], s[1]) for s in last):
        if text in was and text not in one:
            continue  # removed by the first
        if text in one and tick == was.get(text):
            tick = one[text]
        out.append([text, tick])
    return out + [s for s in first if s[0] not in two and s[0] not in was]


def merge_note(first: str, last: str, base: str) -> str:
    """Both changed the note: keep both texts, one below the other."""
    if first == base or not first.strip():
        return last
    if last == base or not last.strip():
        return first
    if first in last:
        return last
    if last in first:
        return first
    if base and base in last:
        return last.replace(base, first, 1)  # the later one only wrote around it
    return f"{first}\n\n{last}"[:MAX_NOTE]


MERGE = {"steps": merge_steps, "note": merge_note}


def merge(mine: Record, theirs: dict[str, Any], now: int, fields: dict[str, Any] = FIELDS) -> tuple[list[str], list[str]]:
    """Take over fields [value, stamp] or [value, stamp, value before] into "mine".

    Returns (fields whose value changed here, fields put together from both sides). Those the inviting household sends
    again, so that both have the same even if they put them together differently."""
    changed, joined = [], []
    for field, got in theirs.items():
        if field not in fields or not isinstance(got, list) or len(got) not in (2, 3) or not fields[field](got[0]) or not stamp_ok(got[1], now):
            continue
        value, stamp = got[0], list(got[1])
        have = mine.get(field)
        if have is None:
            mine[field] = [value, stamp]
            changed.append(field)
            continue
        if have[1] == stamp and have[0] == value:
            continue
        both = field in MERGE and len(got) == 3 and fields[field](got[2]) and have[0] not in (got[2], value) and value != got[2]
        if both:
            newer = stamp > have[1]
            first, last = (have[0], value) if newer else (value, have[0])
            new = MERGE[field](first, last, got[2])
            joined.append(field)
        elif [stamp, json.dumps(value)] > [have[1], json.dumps(have[0])]:
            new = value
        else:
            continue
        if new != have[0]:
            changed.append(field)
        mine[field] = [new, max(stamp, have[1])]
    return changed, joined


def digest(tasks: dict[str, Record], gone: dict[str, Any], fields: dict[str, Any] = FIELDS) -> str:
    """The same on both sides if both have the same."""
    data = [{g: {f: v for f, v in r.items() if f in fields} for g, r in tasks.items()}, sorted(gone)]
    return hashlib.sha256(json.dumps(data, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
