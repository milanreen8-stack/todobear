"""Shared lists: sharing one that is already in use (it moves with all its tasks from a person's list to the shared one),
the way back, and the push to people someone shares a list with."""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import json
import logging
from typing import Any
from urllib.parse import quote

from homeassistant.exceptions import ServiceValidationError
from homeassistant.util import slugify

from .const import DOMAIN, PANEL_URL
from .core import available
from .lexicon import lex, list_shown
from .parser import META, clean, read_meta, write_meta
from .tasks import FEATURE_DUE_DATE, Tasks

_LOGGER = logging.getLogger(__name__)

# Item that holds the names of the lists (data-format.md), and the list the cards show when there is none yet
# ("Ohne Liste", which they show for tasks without a list when the default list is gone, is never in there)
LISTS_ITEM = "⚙ Listen"
FIRST_LIST = "Aufgaben"
GROUP_SEP = " / "

Item = dict[str, Any]


def _same(a: Item, b: Item) -> bool:
    return all(a.get(k) == b.get(k) for k in ("summary", "description", "status", "due"))


def _marker(items: list[Item]) -> Item | None:
    return next((i for i in items if i.get("summary") == LISTS_ITEM), None)


def _tasks(items: list[Item]) -> list[Item]:
    return [i for i in items if i.get("summary") != LISTS_ITEM]


def _list_of(item: Item) -> str:
    return (read_meta(item.get("description")) or {}).get("l") or ""


def _names(items: list[Item]) -> list[Any]:
    """Content of the item with the list names, [] if there is none."""
    try:
        names = json.loads((_marker(items) or {}).get("description") or "[]")
    except ValueError:
        return []
    return names if isinstance(names, list) else []


def _own_lists(items: list[Item]) -> list[str]:
    """Names of a person's lists. "Garden / " is an empty group, not a list. Nothing saved yet: the cards show the first list."""
    return [n for n in _names(items) if isinstance(n, str) and not n.endswith(GROUP_SEP)] if _marker(items) else [FIRST_LIST]


def _in_own(item: Item, name: str, items: list[Item]) -> bool:
    """Is this task in that list of the person? Where tasks without a list belong (Alexa, Google, automations) only the cards know
    (the person's default list), and they file them before they share a list. What came in since then stays private."""
    return (_list_of(item) or ("" if _marker(items) else FIRST_LIST)) == name


def _without(names: list[Any], old: str) -> list[Any]:
    """The names without this list. A group stays, even when its last list goes."""
    group, sep, _ = old.partition(GROUP_SEP)
    rest = [n for n in names if n != old]
    if not sep or any(n.startswith(group + sep) if isinstance(n, str) else isinstance(n, dict) and n.get("g") == group for n in rest):
        return rest
    return [group + sep if n == old else n for n in names]


def _shared_in(name: str, group: str) -> dict[str, str]:
    """How a person's names say that they keep a shared list in one of their groups."""
    return {"s": name, "g": group}


def _regrouped(names: list[Any], old: str, new: str = "") -> list[Any]:
    """The names with the shared list "old" called "new" in its group, or without it. The group stays."""
    out: list[Any] = []
    for n in names:
        if not isinstance(n, dict) or n.get("s") != old:
            out.append(n)
        elif new:
            out.append({**n, "s": new})
        elif not any((isinstance(o, str) and o.startswith(f"{n.get('g')}{GROUP_SEP}")) or (isinstance(o, dict) and o is not n and o.get("g") == n.get("g")) for o in names):
            out.append(f"{n.get('g')}{GROUP_SEP}")
    return out


def _shared_entries(items: list[Item]) -> list[dict[str, Any]]:
    return [e for e in _names(items) if isinstance(e, dict)]


def _moved_meta(item: Item, name: str) -> dict[str, Any]:
    m = read_meta(item.get("description"))
    if m is None:
        # Typed in another app: the description is an ordinary note
        m = {"no": item["description"]} if item.get("description") else {}
    m["l"] = name
    if item.get("status") == "completed" and not m.get("xt") and item.get("completed"):
        # The copy is completed now, the task was earlier
        m["xt"] = item["completed"]
    return m


def shared_meta(item: Item, name: str, person: str) -> dict[str, Any]:
    """⚙ block of a person's task as it belongs in the shared list "name"."""
    m = _moved_meta(item, name)
    slug = person.split(".", 1)[1]
    # My Day is kept per person there
    for own, each in (("day", "dy"), ("mo", "mdo")):
        m.pop(each, None)
        if value := m.pop(own, None):
            m[each] = {slug: value}
    if m.get("r") and not m.get("rp"):
        # Without it, everyone would get the reminder
        m["rp"] = person
    return m


def own_meta(item: Item, name: str, person: str) -> dict[str, Any]:
    """⚙ block of a shared task as it belongs in the person's own list "name"."""
    m = _moved_meta(item, name)
    slug = person.split(".", 1)[1]
    for own, each in (("day", "dy"), ("mo", "mdo")):
        value = m.pop(each, None)
        m.pop(own, None)
        if isinstance(value, dict) and value.get(slug):
            m[own] = value[slug]
    # The others do not see the task any more, so reminders come to the owner of the list
    m.pop("rp", None)
    # Nor is there anyone else to give it to
    m.pop("p", None)
    m.pop("pv", None)
    return m


class Moving(Tasks):
    """Sharing a list that is already in use, the way back, and the push to people someone shares a list with."""

    async def async_check_shares(self) -> None:
        """Every minute: tell people who are new to a shared list. Looking at the lists, instead of having the cards
        report it, also covers what was shared offline, and someone picked by mistake hears nothing if it is undone at
        once. The person who changed a list last stands first in its "p"."""
        eid = self.list_id("shared")
        if not eid or not available(self.hass.states.get(eid)):
            return
        try:
            items = await self._items(eid)
        except Exception:  # noqa: BLE001 - next minute
            return
        entries = [e for e in _shared_entries(items) if e.get("n") and isinstance(e.get("p"), list) and e["p"]]
        now: dict[str, list[str]] = {str(e["n"]): [str(p) for p in e["p"]] for e in entries}
        known: dict[str, list[str]] | None = self.data["shares"]
        if now == known or (known and not _marker(items)):
            return
        self.data["shares"] = now
        self._save()
        if known is None:
            return
        gone = {name: people for name, people in known.items() if name not in now}
        lx = lex(self.language)
        for name, people in now.items():
            before = known.get(name)
            if before is None:
                # Renamed: a name is gone, and everyone who had that list has this one
                old = next((n for n, had in gone.items() if set(had) <= set(people)), None)
                before = gone.pop(old) if old is not None else []
                if old is not None:
                    await self._regroup(before, old, name)
            else:
                await self._regroup([p for p in before if p not in people], name)
            count = sum(1 for i in items if i.get("status") == "needs_action" and _list_of(i) == name)
            for pid in people[1:]:
                if pid in before or pid not in self.persons():
                    continue
                tasks = lx["share_none"] if not count else lx["share_one"] if count == 1 else lx["share_items"].format(n=count)
                await self.async_push(
                    pid, lx["share"].format(name=self.first_name(people[0])),
                    f"{lx['quoted'].format(x=list_shown(name, self.language))} · {tasks}",
                    f"todo_app_share_{slugify(name)}", [], "active", url=f"/{PANEL_URL}?liste={quote(name, safe='')}",
                )

        for name, people in gone.items():
            await self._regroup(people, name)

    async def _regroup(self, people: list[str], old: str, new: str = "") -> None:
        """A shared list has another name or is gone: the groups these people keep it in follow."""
        for pid in people:
            eid = self.person_list(pid) if pid in self.persons() else None
            if not eid or not available(self.hass.states.get(eid)):
                continue
            async with self._reminder_lock:
                items = await self._items(eid)
                names = _names(items)
                if (changed := _regrouped(names, old, new)) != names:
                    await self._write_names(eid, items, changed)

    async def async_share_list(self, user_id: str | None, old: str, name: str, others: list[str], group: str | None = None) -> int:
        """Move the list "old" of the calling person to the shared lists, as "name", for them and others. For the person
        it stays in its group, or goes to this one ("": none). Returns the number of tasks."""
        person = self.person_of_user(user_id)
        with_whom = [p for p in dict.fromkeys(others) if p in self.persons() and p != person]
        if person not in self.persons() or not with_whom or not name.strip():
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="cannot_share")
        return await self._share(person, old, {"n": name.strip(), "p": [person, *with_whom]}, group)

    async def _share(self, person: str, old: str, entry: dict[str, Any], group: str | None = None) -> int:
        """Move the person's list "old" to the shared lists, there with this entry in the names."""
        name = entry["n"]
        # Reminders wait: they write to the same tasks and would see some twice
        async with self._reminder_lock:
            source, target = self._both_lists(person)
            own, shared = await self._items(source), await self._items(target)
            names = _own_lists(own)
            moving = [i for i in _tasks(own) if _in_own(i, old, own)]
            if not moving and old not in names:
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_missing")
            if any(e.get("n") == name for e in _shared_entries(shared)):
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_exists", translation_placeholders={"name": name})
            await self._move(source, target, moving, lambda i: shared_meta(i, name, person), entry, person)
            left = await self._items(source)
            if _marker(left):
                had, sep, _ = old.partition(GROUP_SEP)
                into = group if group is not None else had if sep else ""
                left_names = _regrouped(_names(left), name)
                if into:
                    at = left_names.index(old) + 1 if old in left_names else len(left_names)
                    left_names.insert(at, _shared_in(name, into))
                    # Not an empty group any more
                    left_names = [n for n in left_names if n != into + GROUP_SEP]
                await self._write_names(source, left, _without(left_names, old))
        return len(moving)

    async def async_unshare_list(self, user_id: str | None, old: str, name: str) -> int:
        """The other way round: the shared list "old" becomes a list of the calling person only, as "name"."""
        person = self.person_of_user(user_id)
        if person not in self.persons() or not name.strip():
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="cannot_share")
        name = name.strip()
        async with self._reminder_lock:
            target, source = self._both_lists(person)
            own, shared = await self._items(target), await self._items(source)
            if not any(e.get("n") == old and person in (e.get("p") or []) for e in _shared_entries(shared)):
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_missing")
            if name in _own_lists(own) or any(_list_of(i) == name for i in _tasks(own)):
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_exists_own", translation_placeholders={"name": name})
            moving = [i for i in _tasks(shared) if _list_of(i) == old]
            await self._move(source, target, moving, lambda i: own_meta(i, name, person), name, person)
            there = await self._items(target)
            if (names := _regrouped(_names(there), old)) != _names(there):
                await self._write_names(target, there, names)
            left = await self._items(source)
            # Without its name, nobody would see what is left (changed in the meantime)
            if not any(_list_of(i) == old for i in _tasks(left)):
                await self._write_names(source, left, [e for e in _names(left) if not (isinstance(e, dict) and e.get("n") == old)])
        return len(moving)

    def _both_lists(self, person: str) -> tuple[str, str]:
        """To-do list of the person and the shared one."""
        own, shared = self.person_list(person), self.list_id("shared")
        if not own or not shared or not all(available(self.hass.states.get(e)) for e in (own, shared)):
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_unavailable")
        return own, shared

    async def _move(self, source: str, target: str, moving: list[Item], convert: Callable[[Item], dict[str, Any]], entry: Any, who: str) -> None:
        """Move tasks to another to-do list and add the list to the names there.

        First every task is copied, then the name is added and only then the originals go. So nothing is lost if it
        breaks off."""
        copies: dict[str, str] = {}
        try:
            for item in moving:
                copies[item["uid"]] = await self._copy(target, item, convert(item), who)
            refs = {f"{source}|{a}": f"{target}|{b}" for a, b in copies.items()}
            await self._rewrite_refs(target, refs, set(copies.values()), series=copies)
            there = await self._items(target)
            names = _names(there)
            if isinstance(entry, str) and not _marker(there):
                names = [FIRST_LIST, *names]
            await self._write_names(target, there, [*names, entry])
        except BaseException:
            # The list stays as it was
            if copies:
                await asyncio.shield(self._remove(target, list(copies.values())))
            raise

        for eid in self.all_task_lists():
            if available(self.hass.states.get(eid)):
                await self._rewrite_refs(eid, refs, skip=set(copies) if eid == source else set())
        # What someone changed in the meantime stays in the old list instead of getting lost
        now = {i["uid"]: i for i in await self._items(source)}
        await self._remove(source, [i["uid"] for i in moving if i["uid"] in now and _same(i, now[i["uid"]])])

    async def _add(self, eid: str, summary: str, description: str, **data: Any) -> str:
        """Add an item and return its uid (Home Assistant does not tell it)."""
        summary, description = clean(summary), clean(description)
        before = {i["uid"] for i in await self._items(eid)}
        await self._todo("add_item", eid, item=summary, description=description, **data)
        for i in await self._items(eid):
            if i["uid"] not in before and i.get("summary") == summary and i.get("description") == description:
                return i["uid"]
        raise RuntimeError(f"New item not found in {eid}")

    async def _copy(self, eid: str, item: Item, meta: dict[str, Any], who: str) -> str:
        data: dict[str, Any] = {}
        due = str(item.get("due") or "")
        if due and int(self.hass.states.get(eid).attributes.get("supported_features") or 0) & FEATURE_DUE_DATE:
            data["due_date" if len(due) == 10 else "due_datetime"] = due
        uid = await self._add(eid, item["summary"], write_meta(meta), who=who, **data)
        if item.get("status") == "completed":
            # New items are always open
            await self._todo("update_item", eid, who=None, item=uid, status="completed")
        return uid

    async def _remove(self, eid: str, uids: list[str]) -> None:
        if uids:
            await self._todo("remove_item", eid, item=uids)

    async def _rewrite_refs(self, eid: str, refs: dict[str, str], only: set[str] | None = None, skip: set[str] = frozenset(),
                            series: dict[str, str] | None = None) -> None:
        """"Waiting for" names tasks by list and uid, a repeating task the one before it by uid (series): point them to the copies."""
        for i in await self._items(eid):
            if (only is not None and i["uid"] not in only) or i["uid"] in skip or not str(i.get("description") or "").startswith(META):
                continue
            m = read_meta(i["description"]) or {}
            waits = isinstance(m.get("nach"), list) and any(r in refs for r in m["nach"])
            follows = bool(series) and m.get("rv") in series
            if waits:
                m["nach"] = [refs.get(r, r) for r in m["nach"]]
            if follows:
                m["rv"] = series[m["rv"]]
            if waits or follows:
                await self._todo("update_item", eid, who=None, item=i["uid"], description=write_meta(m))

    async def _write_names(self, eid: str, items: list[Item], names: list[Any]) -> None:
        text = json.dumps(names, ensure_ascii=False)
        if marker := _marker(items):
            await self._todo("update_item", eid, item=marker["uid"], description=text)
        else:
            uid = await self._add(eid, LISTS_ITEM, text)
            await self._todo("update_item", eid, item=uid, status="completed")
