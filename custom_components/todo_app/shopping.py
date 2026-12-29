"""Shopping list: sorting new items in, stores, learned departments, "… is out shopping", archive."""

from __future__ import annotations

from datetime import timedelta
import logging
from typing import Any

from homeassistant.components.todo import DOMAIN as TODO_DOMAIN, TodoItem, TodoItemStatus
from homeassistant.core import callback
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from .const import (
    ACTION_ADD,
    CONF_SHOPPING_PUSH,
)
from .lexicon import lex
from .shared import async_exchange, dept_name, shareable
from .parser import (
    MARKER,
    default_store,
    display,
    merge_quantity,
    parse_item,
    read_meta,
    same_item,
    stores_or_default,
    write_meta,
)
from .core import available
from .push import Push

_LOGGER = logging.getLogger(__name__)

SOURCES = ("source:",)

# "… is out shopping": more than TRIP_ITEMS checked off by one person within TRIP_WINDOW, at most once per TRIP_QUIET
TRIP_ITEMS = 3

TRIP_WINDOW = timedelta(minutes=5)

TRIP_QUIET = timedelta(hours=2)


class Shopping(Push):
    """Shopping list: sorting new items in, stores, learned departments, "… is out shopping", archive."""

    def stores(self) -> list[dict[str, Any]]:
        return stores_or_default(self.data["stores"], self.language, self.hass.config.country)

    def standard(self) -> str:
        return default_store(self.stores(), self.data["default"])

    def mirrors(self) -> dict[str, Any]:
        """Lists here that mirror the shopping list of another household (household_shopping.py)."""
        return {}

    def _added_by(self, _eid: str, _text: str) -> dict[str, str]:
        """⚙ fields: who typed it (cp, if known) and when (c), see household_shopping.py."""
        return {"c": dt_util.now().isoformat()}

    async def _shopping_changed(self) -> None:
        await self.async_classify()
        await self._check_trip()

    async def async_classify(self) -> None:
        """Parse new shopping items (no ⚙ block yet) into name, quantity, store, person, department.

        An item that is already open (same name, store, person) is not added twice: its quantity goes up instead.
        """
        eid = self.list_id("shopping")
        if not eid:
            return
        async with self._shop_lock:
            items = await self._items(eid, ["needs_action"])
            new = [i for i in items if i.get("summary") and i["summary"] != MARKER and read_meta(i.get("description")) is None]
            if not new:
                return
            sorted_in = [(i["uid"], m) for i in items if i["summary"] != MARKER and (m := read_meta(i.get("description")))]
            stores, std, persons, known = self.stores(), self.standard(), self._person_words(), self.known_words()
            for i in new:
                d = parse_item(i["summary"], self.language, stores, std, persons, known)
                desc = (i.get("description") or "").strip()
                src = ""
                if desc.startswith(SOURCES):
                    # From an inbox list (inbox.py): "source:<origin>", the item's note in the lines below
                    first, _, desc = desc.partition("\n")
                    src, desc = first.partition(":")[2].strip(), desc.strip()
                d["s"] = src if src in ("alexa", "google") else "app"
                # What a voice assistant brought has no person
                d |= {"c": dt_util.now().isoformat()} if src else self._added_by(eid, i["summary"])
                if desc:
                    # Note from the inbox, written in another app, or in a list from before TodoBear: the ⚙ block takes
                    # its place
                    d["no"] = desc
                try:
                    if twin := next(((uid, m) for uid, m in sorted_in if same_item(m, d)), None):
                        await self._add_to_twin(eid, *twin, d)
                        await self._todo("remove_item", eid, item=i["uid"])
                        continue
                    await self._todo("update_item", eid, item=i["uid"], rename=display(d), description=write_meta(d))
                    sorted_in.append((i["uid"], d))
                except Exception:  # noqa: BLE001 - item may have been removed meanwhile
                    _LOGGER.debug("Could not classify %s", i.get("summary"), exc_info=True)

    async def _add_to_twin(self, eid: str, uid: str, m: dict[str, Any], d: dict[str, Any]) -> None:
        """The item is on the list already: more of it instead of a second one."""
        m["q"] = merge_quantity(m.get("q"), d["q"])
        m["p"] = m.get("p") or d["p"]
        m["u"] = max(int(m.get("u") or 0), int(d["u"] or 0))
        if d.get("no") and d["no"] not in (m.get("no") or ""):
            m["no"] = "\n".join(x for x in (m.get("no"), d["no"]) if x)
        await self._todo("update_item", eid, item=uid, rename=display(m), description=write_meta(m))

    async def _check_trip(self) -> None:
        """More than three items checked off by one person within 5 minutes: that person is out shopping."""
        eid = self.list_id("shopping")
        if not eid or not self.options.get(CONF_SHOPPING_PUSH, True):
            return
        since = dt_util.utcnow() - TRIP_WINDOW
        recent: dict[str, list[str]] = {}
        for i in await self._items(eid, ["completed"]):
            m = read_meta(i.get("description")) or {}
            t = dt_util.parse_datetime(str(m.get("xt") or "").replace("Z", "+00:00"))
            # xs: checked off together in the app (multi-select), that is tidying up the list, not shopping
            if m.get("x") and not m.get("xs") and t and t >= since:
                recent.setdefault(str(m["x"]), []).append(str(m.get("l") or ""))
        for pid, stores in recent.items():
            if len(stores) > TRIP_ITEMS:
                await self.async_trip(pid, max(set(stores), key=stores.count))

    async def async_shopping_started(self, user_id: str | None, store: str = "") -> bool:
        """Shopping mode switched on in the app."""
        pid = self.person_of_user(user_id)
        return bool(pid) and await self.async_trip(pid, store)

    async def async_trip(self, pid: str, store: str = "") -> bool:
        """Tell everyone else that pid is out shopping; they can add what is missing right in the notification."""
        if not self.options.get(CONF_SHOPPING_PUSH, True) or pid not in self.persons():
            return False
        now = dt_util.utcnow().timestamp()
        if now - self._trips.get(pid, 0) < TRIP_QUIET.total_seconds():
            return False
        self._trips[pid] = now
        lx = lex(self.language)
        eid = self.list_id("shopping")
        open_items = [m for i in await self._items(eid, ["needs_action"]) if (m := read_meta(i.get("description"))) and m.get("n")] if eid else []
        stores = [str(m.get("l") or "") for m in open_items]
        if not store and stores:
            store = max(set(stores), key=stores.count)
        n = sum(1 for m in open_items if not store or m.get("l") == store)
        count = lx["trip_none"] if n == 0 else lx["trip_one"] if n == 1 else lx["trip_items"].format(n=n)
        message = f"{lx['trip_ask']} {count}"
        action = {"action": ACTION_ADD, "title": lx["add"], "behavior": "textInput",
                  "textInputButtonTitle": lx["add"], "textInputPlaceholder": lx["add_hint"]}
        for other in self.persons():
            if other != pid:
                await self.async_push(other, "🛒 " + lx["trip"].format(name=self.first_name(pid)), message,
                                      "todo_app_trip", [action], level="active", detail=store)
        return True

    async def async_set_field(self, uid: str, key: str, value: Any, eid: str | None = None) -> None:
        """Change one field of a shopping item (key n/a/l/p/u/q); a department is learned for next time.
        eid: the copy of another household's list, which learns for itself."""
        own = self.list_id("shopping")
        eid = eid or own
        if eid not in (own, *self.mirrors()):
            return
        if not eid or (key == "n" and not str(value or "").strip()):
            return
        async with self._shop_lock:
            item = next((i for i in await self._items(eid) if i.get("uid") == uid), None)
            meta = read_meta(item.get("description")) if item else None
            if meta is None:
                return
            if key == "u":
                try:
                    meta[key] = int(float(value or 0))
                except (TypeError, ValueError):
                    meta[key] = 0
            else:
                meta[key] = "" if value is None else str(value)
            await self._todo("update_item", eid, item=uid, rename=display(meta), description=write_meta(meta))
            if key == "a" and value and meta.get("n") and eid == own:
                self.data["learned"][str(meta["n"]).lower().strip()] = str(value)
                if pair := shareable(meta["n"], str(value), self.language):
                    self.data["outbox"][pair[0]] = pair[1]
                self._save()

    def known_words(self) -> dict[str, str]:
        """Item name → department: shared words, overridden by what this installation learned itself."""
        shared = {w: n for w, d in self.data["shared"].items() if (n := dept_name(d, self.language))}
        return shared | self.data["learned"]

    @callback
    def _share_tick(self, _now: Any = None) -> None:
        self.hass.async_create_task(self.async_share(), eager_start=True)

    async def async_share(self) -> None:
        """Hand over own corrections and take in what all installations learned (cloud/worker.js)."""
        if self._sharing:
            return
        self._sharing = True
        try:
            outbox = dict(self.data["outbox"])
            handed, words = await async_exchange(self.hass, self.data["install_id"], outbox)
            for w, d in handed.items():
                if self.data["outbox"].get(w) == d:
                    del self.data["outbox"][w]
            if words is not None:
                self.data["shared"] = words
                self.data["shared_at"] = dt_util.utcnow().timestamp()
            self._save()
        finally:
            self._sharing = False

    @callback
    def set_stores(self, stores: list[dict[str, Any]], default: str | None, emoji: str | None, name: str | None = None) -> None:
        """Save the shopping list edited in the card. No stores: back to the defaults. The name is the one of the to-do list."""
        clean = []
        for s in stores or []:
            if isinstance(s, dict) and s.get("n"):
                clean.append({"n": str(s["n"]), "w": [str(w).lower() for w in s.get("w") or []], "a": [str(a) for a in s.get("a") or []]})
        self.data["stores"] = clean
        self.data["default"] = default or ""
        if emoji is not None:
            self.data["emoji"] = emoji
        if (name := (name or "").strip()) and self.can_rename():
            er.async_get(self.hass).async_update_entity(self.list_id("shopping"), name=name)
        self._save()
        self._changed()

    def can_rename(self) -> bool:
        """Only lists in the entity registry can get another name."""
        eid = self.list_id("shopping")
        return bool(eid and er.async_get(self.hass).async_get(eid))

    @callback
    def hide_cart(self) -> None:
        """Hide the items already in the cart until they are archived at night."""
        self.data["cart_hidden_until"] = dt_util.utcnow().timestamp()
        self._save()
        self._changed()

    async def _to_history(self, hist: str, summary: str, description: str) -> None:
        """Local To-do writes the whole file with every change: there the item is added already checked off, in one go.
        The service only adds open items, so other lists get it in two steps."""
        entity = self.hass.data[TODO_DOMAIN].get_entity(hist)
        if entity and entity.platform.platform_name == "local_todo":
            await entity.async_create_todo_item(TodoItem(summary=summary, status=TodoItemStatus.COMPLETED, description=description))
            return
        await self._todo("add_item", hist, item=summary, description=description)
        try:
            await self._todo("update_item", hist, item=summary, status="completed")
        except Exception:  # noqa: BLE001 - it is in the history, so it must not come a second time
            _LOGGER.warning("Could not check off %s", summary, exc_info=True)

    async def async_archive(self) -> int:
        """Move checked-off shopping items into the history list (statistics) and clear them."""
        shop, hist = self.list_id("shopping"), self.list_id("history")
        if not shop or not hist or not available(self.hass.states.get(hist)):
            return 0
        other = lex(self.language)["other"]
        async with self._shop_lock:
            done = [i for i in await self._items(shop, ["completed"]) if i.get("summary") != MARKER]
            if not done:
                return 0
            stamp = dt_util.now().strftime("%H:%M")
            kept: set[str] = set()
            for idx, i in enumerate(done, 1):
                m = read_meta(i.get("description"))
                if m is None:
                    m = {"no": (i.get("description") or "").strip()}
                t = dt_util.parse_datetime(str(m.get("xt") or ""))
                day = (dt_util.as_local(t) if t else dt_util.now()).strftime("%Y-%m-%d")
                name = m.get("n") or i["summary"]
                summary = f"{name} · {day} {stamp} #{idx}"
                meta = {"n": name, "q": m.get("q") or "", "a": m.get("a") or other, "l": m.get("l") or "",
                        "p": m.get("p") or "", "x": m.get("x") or "", "d": day}
                if m.get("no") and not str(m["no"]).startswith(SOURCES):
                    meta["no"] = m["no"]
                try:
                    await self._to_history(hist, summary, write_meta(meta))
                    kept.add(i["uid"])
                except Exception:  # noqa: BLE001 - not in the history: stays in the cart until the next night
                    _LOGGER.warning("Could not archive %s", summary, exc_info=True)
            # Only what is in the history now, and only if it is still checked off
            if gone := [i["uid"] for i in await self._items(shop, ["completed"]) if i["uid"] in kept]:
                await self._todo("remove_item", shop, item=gone)
            return len(gone)
