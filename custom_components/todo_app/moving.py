"""Sharing a list that is already in use: it moves with all its tasks from a person's list to the shared one."""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any

from homeassistant.exceptions import ServiceValidationError

from .const import DOMAIN
from .core import available
from .parser import META, read_meta, write_meta
from .tasks import FEATURE_DUE_DATE, Tasks

_LOGGER = logging.getLogger(__name__)

# Item that holds the names of the lists (data-format.md), and the list the cards show when there is none yet
LISTS_ITEM = "⚙ Listen"
FIRST_LIST = "Aufgaben"

Item = dict[str, Any]


def _same(a: Item, b: Item) -> bool:
    return all(a.get(k) == b.get(k) for k in ("summary", "description", "status", "due"))


def _names(items: list[Item]) -> list[Any]:
    """Content of the item with the list names, [] if there is none."""
    marker = next((i for i in items if i.get("summary") == LISTS_ITEM), None)
    try:
        names = json.loads((marker or {}).get("description") or "[]")
    except ValueError:
        return []
    return names if isinstance(names, list) else []


def shared_meta(item: Item, name: str, person: str) -> dict[str, Any]:
    """⚙ block of a person's task as it belongs in the shared list "name"."""
    m = read_meta(item.get("description"))
    if m is None:
        # Typed in another app: the description is an ordinary note
        m = {"no": item["description"]} if item.get("description") else {}
    m["l"] = name
    slug = person.split(".", 1)[1]
    # My Day is kept per person there
    for own, each in (("day", "dy"), ("mo", "mdo")):
        m.pop(each, None)
        if value := m.pop(own, None):
            m[each] = {slug: value}
    if m.get("r") and not m.get("rp"):
        # Without it, everyone would get the reminder
        m["rp"] = person
    if item.get("status") == "completed" and not m.get("xt") and item.get("completed"):
        # The copy is completed now, the task was earlier
        m["xt"] = item["completed"]
    return m


class Moving(Tasks):
    """Sharing a list that is already in use."""

    async def async_share_list(self, user_id: str | None, old: str, name: str, others: list[str]) -> int:
        """Move the list "old" of the calling person to the shared lists, as "name", for them and others.

        First every task is copied, unseen because the shared list does not know the name yet; then the name is added
        and only then the originals go. So nothing is lost if it breaks off. Returns the number of tasks."""
        person = self.person_of_user(user_id)
        source, target = self.person_list(person), self.list_id("shared")
        with_whom = [p for p in dict.fromkeys(others) if p in self.persons() and p != person]
        if person not in self.persons() or not with_whom or not name.strip():
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="cannot_share")
        # Reminders wait: they write to the same tasks and would see some twice
        async with self._reminder_lock:
            if not source or not target or not all(available(self.hass.states.get(e)) for e in (source, target)):
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_unavailable")
            return await self._share_list(person, source, target, old, name.strip(), with_whom)

    async def _share_list(self, person: str, source: str, target: str, old: str, name: str, others: list[str]) -> int:
        own = await self._items(source)
        first = next(iter(_names(own)), FIRST_LIST)
        moving = [i for i in own if i.get("summary") != LISTS_ITEM and ((read_meta(i.get("description")) or {}).get("l") or first) == old]
        if not moving and old not in (_names(own) or [FIRST_LIST]):
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_missing")
        if any(isinstance(entry, dict) and entry.get("n") == name for entry in _names(await self._items(target))):
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_exists", translation_placeholders={"name": name})

        copies: dict[str, str] = {}
        try:
            for item in moving:
                copies[item["uid"]] = await self._copy(target, item, shared_meta(item, name, person))
            refs = {f"{source}|{a}": f"{target}|{b}" for a, b in copies.items()}
            await self._rewrite_refs(target, refs, set(copies.values()))
            await self._add_shared_name(target, {"n": name, "p": [person, *others]})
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
        if marker := next((i for i in now.values() if i.get("summary") == LISTS_ITEM), None):
            left = [n for n in _names([marker]) if n != old]
            await self._todo("update_item", source, item=marker["uid"], description=json.dumps(left, ensure_ascii=False))
        return len(moving)

    async def _add(self, eid: str, summary: str, description: str, **data: Any) -> str:
        """Add an item and return its uid (Home Assistant does not tell it)."""
        before = {i["uid"] for i in await self._items(eid)}
        await self._todo("add_item", eid, item=summary, description=description, **data)
        for i in await self._items(eid):
            if i["uid"] not in before and i.get("summary") == summary and i.get("description") == description:
                return i["uid"]
        raise RuntimeError(f"New item not found in {eid}")

    async def _copy(self, eid: str, item: Item, meta: dict[str, Any]) -> str:
        data: dict[str, Any] = {}
        due = str(item.get("due") or "")
        if due and int(self.hass.states.get(eid).attributes.get("supported_features") or 0) & FEATURE_DUE_DATE:
            data["due_date" if len(due) == 10 else "due_datetime"] = due
        uid = await self._add(eid, item["summary"], write_meta(meta), **data)
        if item.get("status") == "completed":
            # New items are always open
            await self._todo("update_item", eid, item=uid, status="completed")
        return uid

    async def _remove(self, eid: str, uids: list[str]) -> None:
        if uids:
            await self._todo("remove_item", eid, item=uids)

    async def _rewrite_refs(self, eid: str, refs: dict[str, str], only: set[str] | None = None, skip: set[str] = frozenset()) -> None:
        """"Waiting for" names tasks by list and uid: point it to the copies."""
        for i in await self._items(eid):
            if (only is not None and i["uid"] not in only) or i["uid"] in skip or not str(i.get("description") or "").startswith(META):
                continue
            m = read_meta(i["description"]) or {}
            if isinstance(m.get("nach"), list) and any(r in refs for r in m["nach"]):
                m["nach"] = [refs.get(r, r) for r in m["nach"]]
                await self._todo("update_item", eid, item=i["uid"], description=write_meta(m))

    async def _add_shared_name(self, eid: str, entry: dict[str, Any]) -> None:
        items = await self._items(eid)
        text = json.dumps([*_names(items), entry], ensure_ascii=False)
        if marker := next((i for i in items if i.get("summary") == LISTS_ITEM), None):
            await self._todo("update_item", eid, item=marker["uid"], description=text)
        else:
            uid = await self._add(eid, LISTS_ITEM, text)
            await self._todo("update_item", eid, item=uid, status="completed")
