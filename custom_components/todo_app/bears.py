"""Bears of the month: the three titles of the household statistics and the push that announces them on the 1st.

The cards show the same titles on the statistics page (FueListen._stBaeren in frontend-src/todo-app.js); both follow
the same rules:
- Busy bear: most tasks done. Shopping bear: most shopping items checked off. Both need at least one.
- Speedy bear: shortest typical time from creating a task to done (median), among people with at least MIN_SPEED tasks
  done in the month.
- A tie shares the title; for the speedy bear, equal means equal as shown (same rounded duration).
"""

from __future__ import annotations

import math
from typing import Any

TITLES = ("busy", "shop", "speed")
# Letter of each title in the address of the picture (views.BearsImageView) and its tiles in baeren/
PICTURE = {"busy": ("f", "fleiss"), "shop": ("e", "einkauf"), "speed": ("t", "tempo")}
VARIANTS = 3
MIN_SPEED = 5
ICON = {"busy": "🏆", "shop": "🛒", "speed": "⚡"}

TEXT: dict[str, dict[str, Any]] = {
    "de": {
        "title": "Die Bären des {month}",
        "months": ["Januars", "Februars", "März", "Aprils", "Mais", "Junis", "Julis", "Augusts", "Septembers", "Oktobers",
                   "Novembers", "Dezembers"],
        "busy": "Fleißbär",
        "shop": "Einkaufsbär",
        "speed": "Speed-Bär",
        "tasks": ("1 Aufgabe", "{n} Aufgaben"),
        "items": ("1 Einkauf", "{n} Einkäufe"),
        "each": "je {x}",
        "typical": "typisch {x}",
        "open": "noch frei",
        "and": "und",
        "units": ("Min.", "Std.", "Tag", "Tage"),
    },
    "en": {
        "title": "Bears of {month}",
        "months": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
                   "November", "December"],
        "busy": "Busy Bear",
        "shop": "Shopping Bear",
        "speed": "Speedy Bear",
        "tasks": ("1 task", "{n} tasks"),
        "items": ("1 item", "{n} items"),
        "each": "{x} each",
        "typical": "typically {x}",
        "open": "still open",
        "and": "and",
        "units": ("min", "h", "day", "days"),
    },
}


def _round(x: float) -> int:
    """Rounds like Math.round in the cards (halves up), so both show the same numbers."""
    return math.floor(x + 0.5)


def median(values: list[float]) -> float | None:
    if not values:
        return None
    s = sorted(values)
    i = len(s) // 2
    return s[i] if len(s) % 2 else (s[i - 1] + s[i]) / 2


def duration(hours: float, lang: str) -> str:
    """Hours as the cards show them (fueDauer): minutes, hours, or days with one decimal below 10."""
    t = TEXT[lang]
    mins, hrs, day, days = t["units"]
    if hours < 1:
        return f"{max(1, _round(hours * 60))} {mins}"
    if hours < 23.5:
        return f"{_round(hours)} {hrs}"
    d = hours / 24
    w = _round(d * 10) / 10 if d < 10 else _round(d)
    num = f"{w:g}".replace(".", "," if lang == "de" else ".")
    return f"{num} {day if w == 1 else days}"


def titles(persons: list[dict[str, Any]], month: str, lang: str = "de") -> dict[str, tuple[list[str], float] | None]:
    """Winners per title for one month ("YYYY-MM"): (person ids, value), None when nobody qualifies.

    persons: the entries of ToDoApp.async_statistics (id, done [[day, hour, hours or None, …]], shop [day, …])."""
    busy: dict[str, float] = {}
    shop: dict[str, float] = {}
    speed: dict[str, float] = {}
    for p in persons:
        done = [r for r in p.get("done") or [] if str(r[0]).startswith(month)]
        busy[p["id"]] = len(done)
        shop[p["id"]] = sum(1 for d in p.get("shop") or [] if str(d).startswith(month))
        if len(done) >= MIN_SPEED and (m := median([float(r[2]) for r in done if r[2] is not None])) is not None:
            speed[p["id"]] = m

    def best(values: dict[str, float], small: bool, same: Any) -> tuple[list[str], float] | None:
        ok = {k: v for k, v in values.items() if small or v > 0}
        if not ok:
            return None
        top = min(ok.values()) if small else max(ok.values())
        return [k for k, v in ok.items() if same(v) == same(top)], top

    return {
        "busy": best(busy, False, lambda v: v),
        "shop": best(shop, False, lambda v: v),
        "speed": best(speed, True, lambda v: duration(v, lang)),
    }


def _names(names: list[str], lang: str) -> str:
    if len(names) == 1:
        return names[0]
    last = f" {TEXT[lang]['and']} "
    return ", ".join(names[:-1]) + ("," if lang == "en" and len(names) > 2 else "") + last + names[-1]


def message(won: dict[str, tuple[list[str], float] | None], names: dict[str, str], month: str, lang: str) -> tuple[str, str]:
    """Title and text of the push: one line per title."""
    t = TEXT[lang]
    lines = []
    for key in TITLES:
        w = won.get(key)
        if not w:
            lines.append(f"{ICON[key]} {t[key]}: {t['open']}")
            continue
        who, value = w
        if key == "speed":
            what = t["typical"].format(x=duration(value, lang))
        else:
            one, many = t["tasks" if key == "busy" else "items"]
            what = one if value == 1 else many.format(n=int(value))
            if len(who) > 1:
                what = t["each"].format(x=what)
        lines.append(f"{ICON[key]} {t[key]}: {_names([names.get(p, p) for p in who], lang)}, {what}")
    title = t["title"].format(month=t["months"][int(month[5:7]) - 1])
    return title, "\n".join(lines)
