"""Free-text parsing for shopping items and voice tasks. Pure functions, no Home Assistant imports."""

from __future__ import annotations

from datetime import date, timedelta
import json
import re
from typing import Any

from .lexicon import DEPARTMENTS, OLD_CHILLED, default_stores, lang_of, lex

META = "⚙"
MARKER = "⚙ Listen"


# Characters some versions of Home Assistant write into a list's file but cannot read again (copied from a PDF, say)
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\x85\u2028\u2029]+")


def clean(text: str) -> str:
    """The text without control characters, line breaks and tabs stay."""
    return _CONTROL.sub(" ", text)


def read_meta(description: str | None) -> dict[str, Any] | None:
    """Return the ⚙ JSON block of an item description, or None."""
    d = (description or "").strip()
    if not d.startswith(META):
        return None
    try:
        m = json.loads(d[1:].strip())
    except ValueError:
        return {}
    return m if isinstance(m, dict) else {}


def write_meta(meta: dict[str, Any]) -> str:
    """Serialise a meta dict to the ⚙ description format."""
    return f"{META} {json.dumps(meta, ensure_ascii=False, separators=(',', ':'))}"


def stores_or_default(stores: list[dict[str, Any]] | None, language: str, country: str | None = None) -> list[dict[str, Any]]:
    """The saved stores, or the defaults for the country (else the language) if none are saved."""
    return stores if stores else default_stores(language, country)


def default_store(stores: list[dict[str, Any]], wanted: str | None) -> str:
    """The configured default store, or the first one."""
    names = [s.get("n") for s in stores]
    if wanted and wanted in names:
        return wanted
    return names[0] if names else ""


def department(name: str, language: str, learned: dict[str, str] | None = None) -> str:
    """Learned department first, otherwise the longest dictionary keyword contained in the name."""
    k = name.lower().strip()
    if learned and k in learned:
        return learned[k]
    lx = lex(language)
    found, size = lx["other"], 0
    padded = f" {k} "
    for dept, words in lx["words"].items():
        for w in words:
            if w in padded and len(w) > size:
                found, size = dept, len(w)
    return found


def split_chilled(name: str, language: str) -> str:
    """Department ID of something that was sorted into the former department for the whole fridge."""
    return "deli" if department(name, language) == DEPARTMENTS["deli"][lang_of(language)] else "chilled"


def department_now(dept: str, name: str) -> str:
    """The department an item called name is in now, if dept is the former one for the whole fridge; else dept."""
    lang = OLD_CHILLED.get(dept)
    return DEPARTMENTS[split_chilled(name, lang)][lang] if lang else dept


def departments_now(depts: list[str]) -> list[str]:
    """Departments of a store: the former one for the whole fridge becomes two, each at most once."""
    lang = next((OLD_CHILLED[d] for d in depts if d in OLD_CHILLED), None)
    if not lang:
        return depts
    dairy, meat, deli = (DEPARTMENTS[i][lang] for i in ("chilled", "meat", "deli"))
    new = list(dict.fromkeys(dairy if d in OLD_CHILLED else d for d in depts))
    if deli not in new:
        # Next to the meat, wherever that is in this store
        new.insert(new.index(meat if meat in new else dairy) + 1, deli)
    return new


def _capital(t: str) -> str:
    return t[:1].upper() + t[1:]


def parse_item(
    text: str,
    language: str,
    stores: list[dict[str, Any]],
    standard: str,
    persons: dict[str, str] | None = None,
    learned: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Free text → {n name, q quantity, l store, p person, a department, u urgent}."""
    lx = lex(language)
    t = f" {text.strip()} "
    store, person, qty, urgent, fixed = standard, "", "", 0, False
    rx = rf"\s({lx['urgent']})\s"
    if re.search(rx, t, re.I):
        urgent = 1
        t = re.sub(rx, " ", t, flags=re.I)
    for s in stores:
        for w in [s.get("n")] + list(s.get("w") or []):
            if not w or fixed:
                continue
            rx = rf"\s({lx['store_prep']})?\s*{re.escape(w)}(s)?\s"
            if re.search(rx, t, re.I):
                store, fixed = s["n"], True
                t = re.sub(rx, " ", t, flags=re.I)
    for first, pid in (persons or {}).items():
        rx = rf"\s({lx['for']})\s+{re.escape(first)}\s"
        if first and re.search(rx, t, re.I):
            person = pid
            t = re.sub(rx, " ", t, flags=re.I)
    t = t.strip()
    if not t:
        # Only a store, a person or "urgent": then that is what is on the list
        t, store, person, urgent = text.strip(), standard, "", 0
    t = re.sub(rf"^(?:{lx['few']})\s+(?=\S)", "", t, flags=re.I)
    t = re.sub(rf"^(?:{lx['dozen']})\s+(?=\S)", "12 ", t, flags=re.I)
    # "1/2 kg", "1 ½ l": one number; "6-pack": two words
    comma = "." if lx["qty_filler"] else ","
    t = re.sub(r"^(?:(\d+)\s*)?(?:(?<!\d)1/2|½)\s*(?=[^\W\d])", lambda m: f"{m.group(1) or 0}{comma}5 ", t)
    t = re.sub(r"^(\d+)-(?=pack)", r"\1 ", t, flags=re.I)
    words = t.split(" ")
    if words[0].lower() in lx["numbers"] and len(words) > 1:
        t = lx["numbers"][words[0].lower()] + t[len(words[0]):]
    m = re.match(rf"^(\d+(?:[.,]\d+)?)(?!\s*%)\s*({lx['units_front']})?\s+(.+)$", t, re.I)
    if m:
        unit = (m.group(2) or "").lower()
        qty = m.group(1) + ("×" if unit in lx["units_count"] else " " + m.group(2))
        t = m.group(3)
    else:
        m = re.match(rf"^(.+?)\s+(\d+(?:[.,]\d+)?)\s*({lx['units_back']})?$", t, re.I)
        if m:
            unit = (m.group(3) or "").lower()
            qty = m.group(2) + ("×" if unit in lx["units_count"] else " " + m.group(3))
            t = m.group(1)
    if qty and lx["qty_filler"]:
        t = re.sub(lx["qty_filler"], "", t.strip(), flags=re.I)
    name = _capital(t.strip())
    dept = department(name, language, learned)
    if not fixed and dept != lx["other"]:
        own = next((s for s in stores if s.get("n") == store), None)
        if not (own and dept in (own.get("a") or [])):
            fitting = [s["n"] for s in stores if dept in (s.get("a") or [])]
            if fitting:
                store = fitting[0]
    return {"n": name, "q": qty, "l": store, "p": person, "a": dept, "u": urgent}


_QTY = re.compile(r"^(\d+(?:[.,]\d+)?)\s*(\S.*)?$")


def _qty(q: str) -> tuple[float, str] | None:
    """(amount, unit) of a quantity; no quantity is one piece, counts have the unit "×"."""
    q = q.strip()
    if not q:
        return 1.0, "×"
    m = _QTY.match(q)
    return (float(m.group(1).replace(",", ".")), (m.group(2) or "×").strip()) if m else None


def merge_quantity(a: str | None, b: str | None) -> str:
    """Quantity after the same item was added again: counts and equal units add up, others are joined with " + "."""
    parts = [p for p in (a or "").split(" + ") if p.strip()] or [""]
    add = _qty(b or "")
    for idx, part in enumerate(parts):
        have = _qty(part)
        if have and add and have[1].lower() == add[1].lower():
            total = have[0] + add[0]
            num = str(int(total)) if total.is_integer() else f"{total:g}"
            if "," in f"{a}{b}":
                num = num.replace(".", ",")
            parts[idx] = f"{num}×" if have[1] == "×" else f"{num} {have[1]}"
            return " + ".join(parts)
    return " + ".join([*(p.strip() or "1×" for p in parts), (b or "").strip() or "1×"])


def same_item(a: dict[str, Any], b: dict[str, Any]) -> bool:
    """Two shopping items are the same: same name and store, and not for two different people."""
    def name(m: dict[str, Any]) -> str:
        return " ".join(str(m.get("n") or "").lower().split())
    return bool(name(a)) and name(a) == name(b) and (a.get("l") or "") == (b.get("l") or "") and (
        not a.get("p") or not b.get("p") or a.get("p") == b.get("p")
    )


def display(meta: dict[str, Any]) -> str:
    """Item title shown in lists and widgets: name · quantity · store."""
    return " · ".join(str(x) for x in (meta.get("n"), meta.get("q"), meta.get("l")) if x)


def parse_task(text: str, language: str, persons: list[tuple[str, str]], today: date) -> dict[str, str]:
    """Voice task → {n title, target person id / "shared" / "", d due date}. persons: (first name, person id)."""
    lx = lex(language)
    t = f" {text.strip()} "
    target, due, called = "", "", ""
    rx = rf"\s({lx['for']})\s+({lx['shared']})\s"
    if re.search(rx, t, re.I):
        target = "shared"
        t = re.sub(rx, " ", t, flags=re.I)
    for first, pid in persons:
        if target:
            break
        if not first:
            continue
        vn, pos = re.escape(first), lx["possessive"]
        rx = rf"(^\s*{vn}({pos})?\s*:?\s|\s({lx['for']})\s+{vn}\s|\s{vn}{pos}\s)"
        if re.search(rx, t, re.I):
            target = pid
            if m := re.match(rf"\s*({vn})\s", t, re.I):
                called = m.group(1)
            t = re.sub(rx, " ", t, flags=re.I)
    days = list(lx["days"]) + lx["weekdays"]
    alt = "|".join(sorted(days, key=len, reverse=True))
    m = re.search(rf"\s(?:(?:{lx['day_prep']})\s+)?({alt})\s", t, re.I)
    if m:
        w = m.group(1).lower()
        if w in lx["days"]:
            due = (today + timedelta(days=lx["days"][w])).isoformat()
        else:
            delta = (lx["weekdays"].index(w) - today.weekday()) % 7 or 7
            due = (today + timedelta(days=delta)).isoformat()
        if not re.search(rf"\s(?:{lx['day_before']})$", t[:m.start()], re.I) and not re.match(rf"(?:{lx['day_after']})\s", t[m.end():], re.I):
            t = f"{t[:m.start()]} {t[m.end():]}"
    t = re.sub(r"\s+", " ", t).strip()
    if called and t and " " not in t:
        # "Ben anrufen" is about Ben, "Ben Reifen wechseln" is for him
        t, target = f"{called} {t}", ""
    if not t:
        # Only a name or a day
        return {"n": _capital(text.strip()), "target": "", "d": ""}
    return {"n": _capital(t), "target": target, "d": due}


def _groceries(
    text: str, language: str, stores: list[dict[str, Any]], persons: dict[str, str] | None, learned: dict[str, str] | None
) -> bool:
    """Whether every part ("Milch und Eier") is something from the supermarket. The keyword has to be the end of the part:
    "Hafermilch", but not "Reisepass", which only contains "Reis"."""
    lx = lex(language)
    name = parse_item(text, language, stores, "", persons, learned)["n"].lower()
    if re.search(rf"\b(?:{lx['fetch_from']})\b", name):
        return False

    def bought(part: str) -> bool:
        if learned and part in learned:
            return True
        # Short ones like "eis" and "öl" only on their own
        return any(
            re.search(lx["word_start"] + re.escape(w) + lx["word_end"] if len(w) > 3 else rf"(?:^|\s){re.escape(w)}$", part)
            for w in lx["groceries"]
        )

    return all(bought(p.strip()) for p in re.split(rf",|\s(?:{lx['and']})\s", name))


def shopping_from_task(
    text: str,
    language: str,
    stores: list[dict[str, Any]] | None = None,
    persons: dict[str, str] | None = None,
    learned: dict[str, str] | None = None,
) -> str:
    """If a voice task is really a shopping item ("Milch kaufen", "buy milk"), return the item, else "".

    "Milch holen" counts only for groceries, "Kinder holen" stays a task."""
    lx = lex(language)
    s = re.sub(rf"^{lx['shop_filler']}", "", re.sub(r"\s+", " ", text).strip().rstrip(".!"), flags=re.I)
    for key in ("shop", "shop_fetch"):
        for rx in lx[key]:
            if m := re.fullmatch(rx, s, re.I):
                item = re.sub(rf"^{lx['shop_filler']}", "", m.group(1).strip(), flags=re.I)
                if key == "shop" or _groceries(item, language, stores or [], persons, learned):
                    return item
    return ""


_NOTE_LINK = re.compile(r"\[([^\]]+)\]\(\s*(?:[^\s()]|\([^\s()]*\))+\s*\)")
_NOTE_MARK = re.compile(r"(?<![\\*~+])(\*\*\*|\*\*|\*|~~|\+\+)(?=\S)(.+?)(?<=\S)\1(?![*~+])")
_NOTE_ESC = re.compile(r"\\([!-/:-@\[-`{-~])")


def note_text(note: str | None) -> str:
    """A task note (Markdown from the note editor) as plain text for push messages: checklist lines as ☐/☑,
    bullets as •, links as their text, without the marks for bold, italic, underline and strikethrough."""
    lines = []
    for line in str(note or "").splitlines():
        if m := re.match(r"^\s*[-*•] \[( |x)\] ?(.*)$", line, re.I):
            line = ("☑ " if m.group(1).strip() else "☐ ") + m.group(2)
        elif m := re.match(r"^\s*[-*•] (.*)$", line):
            line = "• " + m.group(1)
        line = _NOTE_LINK.sub(r"\1", line)
        for _ in range(3):
            line = _NOTE_MARK.sub(r"\2", line)
        lines.append(_NOTE_ESC.sub(r"\1", line).rstrip())
    return "\n".join(lines).strip()
