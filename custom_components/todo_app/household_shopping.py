"""The shopping list of one household, used by another one as well.

One household ("own") offers its shopping list, the other one ("guest") gets a to-do list of its own that mirrors it. Both
are compared like shared lists of tasks (households.py), with the fields of merge.SHOP. Stores, departments and learned
words stay with the household the list belongs to: it sends its stores over, sorts in what the guest typed ("raw") and
sends back what became of it. Until then the guest shows what it makes of it itself.

In data["households"][…]["lists"] such a list has "shop": "own" or "guest". The guest keeps "eid" and "entry" (to-do list
and its config entry) and "conf" (the stores of the other household), the owner "conf" as last sent.
"""

from __future__ import annotations

from collections.abc import Callable
import logging
import secrets
import time
from typing import Any

from homeassistant.components.todo import DOMAIN as TODO_DOMAIN
from homeassistant.core import Event, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util, slugify

from .const import PANEL_URL
from .core import available
from .households import Households, Item, _error, _first_names, _list_name, _short
from .lexicon import lex
from .merge import GID, MAX_TITLE, SHOP, Record
from .parser import MARKER, display, parse_item, read_meta, same_item, write_meta
from .shopping import Shopping

_LOGGER = logging.getLogger(__name__)

QUIET = 60  # seconds without a new item of the other household until the push about them
KEEP_GONE = 90 * 24 * 3600 * 1000  # milliseconds a deleted item is remembered: every night takes what was bought
MAX_STORES, MAX_WORDS = 60, 100


def _words(value: Any) -> list[str]:
    return [w for v in value[:MAX_WORDS] if (w := _short(v))] if isinstance(value, list) else []


def _conf(m: dict[str, Any]) -> dict[str, Any]:
    """Stores of the other household, as far as they are proper ones."""
    stores = m.get("stores") if isinstance(m.get("stores"), list) else []
    return {
        "stores": [{"n": n, "w": _words(s.get("w")), "a": _words(s.get("a"))} for s in stores[:MAX_STORES] if isinstance(s, dict) and (n := _short(s.get("n")))],
        "default": _short(m.get("default")), "emoji": _short(m.get("emoji"), 16), "other": _short(m.get("other")),
    }


class HouseholdShopping(Shopping, Households):
    """Sharing the shopping list with another household."""

    def __init__(self, *args: Any) -> None:
        super().__init__(*args)
        # Who typed what into a shopping list, and when: (list, text) → [(person, time)], until it is sorted in
        self._typed: dict[tuple[str, str], list[tuple[str, str]]] = {}
        # What came in from other households and nobody was told yet: list → (household, items, by), and its timer
        self._arrived: dict[str, tuple[dict[str, Any], list[str], list[str]]] = {}
        self._arrived_timer: dict[str, Callable[[], None]] = {}
        # Items of the own list that come back after its file was lost: neither new nor to be sorted in again
        self._returning: set[str] = set()

    @callback
    def async_stop_households(self) -> None:
        super().async_stop_households()
        for cancel in self._arrived_timer.values():
            cancel()
        self._arrived_timer = {}

    def _shop_lists(self, role: str) -> list[tuple[dict[str, Any], str, dict[str, Any]]]:
        """Lists of this kind that are in use, with their household."""
        return [(h, lid, x) for h in self.data["households"].values() for lid, x in h["lists"].items() if x.get("shop") == role and x["state"] == "on"]

    def mirrors(self) -> dict[str, tuple[dict[str, Any], dict[str, Any]]]:
        """To-do lists here that mirror the shopping list of another household."""
        return {x["eid"]: (h, x) for h, _, x in self._shop_lists("guest")}

    # What the cards show

    def households_attribute(self) -> list[dict[str, Any]]:
        out = super().households_attribute()
        for a in out:
            h = self.data["households"][a["id"]]
            a["can_shop"] = "shop" in h.get("can", [])
            for lid, x in h["lists"].items():
                if x.get("shop") == "own":
                    a["shop"] = {"id": lid, "on": x["state"] == "on", "who": x.get("who") or []}
                elif x.get("shop") == "guest":
                    a["shop_theirs"] = {"id": lid, "list": x["eid"], "name": x["name"], "who": x.get("who") or [], **self._their_conf(x)}
        return out

    def _their_conf(self, x: dict[str, Any]) -> dict[str, Any]:
        """Stores for the mirror. The first moments, until they arrive, those of this household do."""
        return x["conf"] or {"stores": self.stores(), "default": self.standard(), "emoji": "", "other": lex(self.language)["other"]}

    # Offering, accepting, ending

    async def _shopping_offer(self, person: str) -> dict[str, Any]:
        eid = self.list_id("shopping")
        if not eid or not available(self.hass.states.get(eid)):
            raise _error("list_unavailable")
        count = len([i for i in await self._items(eid, ["needs_action"]) if i.get("summary") != MARKER])
        return {"id": secrets.token_hex(8), "person": person, "list": "", "shared": False, "name": lex(self.language)["list_shopping"], "count": count, "shop": 1}

    async def async_offer_shopping(self, user_id: str | None, hid: str) -> None:
        """Offer the shopping list to a household that is already connected."""
        person, h = self._person(user_id), self._household(hid)
        if self._shares_shopping(h):
            raise _error("household_already")
        self._offer_to(h, await self._shopping_offer(person))

    async def async_answer_offer(self, user_id: str | None, hid: str, lid: str, accept: bool, others: list[str], name: str = "") -> str:
        person, h = self._person(user_id), self._household(hid)
        offer = h["offers"].get(lid)
        if not accept or not offer or not offer.get("shop"):
            return await super().async_answer_offer(user_id, hid, lid, accept, others, name)
        # Off the table while the list is being made: someone else may tap as well
        del h["offers"][lid]
        try:
            made = await self._create_mirror(_list_name(name) or offer["name"])
        except BaseException:
            h["offers"][lid] = offer
            raise
        called, eid, entry = made
        h["lists"][lid] = {
            "state": "on", "shop": "guest", "name": called, "eid": eid, "entry": entry, "conf": {}, "who": _first_names([offer["by"]]),
            "tasks": {}, "gone": {}, "apply": {}, "last": 0,
        }
        self._send(h, {"t": "accept", "l": lid, "by": self.first_name(person)})
        await self._save_now()
        self._watch()
        self._changed()
        return called

    async def _create_mirror(self, name: str) -> tuple[str, str, str]:
        """A new to-do list. Never one that is there already: what is on it would go to the other household."""
        reg = er.async_get(self.hass)
        async with self._lists_lock:
            for called in (name, *(f"{name} {n}" for n in range(2, 20))):
                eid = f"todo.{slugify(called)}"
                if self.hass.states.get(eid) or reg.async_get(eid) or self._local_list(called):
                    continue
                made = await self._create_list(called)
                if made and (e := reg.async_get(made)) and e.config_entry_id:
                    return called, made, e.config_entry_id
                break
        raise _error("list_unavailable")

    async def async_leave_shopping(self, user_id: str | None, lid: str) -> None:
        """Stop sharing a shopping list, by its id. The owner keeps it, the mirror goes."""
        person = self._person(user_id)
        for h in self.data["households"].values():
            if (x := h["lists"].get(lid)) and "shop" in x:
                await self._forget(h, lid)
                if not x.get("unsent"):
                    self._send(h, {"t": "leave", "l": lid, "by": self.first_name(person)})
        self._save()
        self._changed()

    async def _forget(self, h: dict[str, Any], lid: str) -> list[str]:
        x = h["lists"].get(lid)
        if not x or "shop" not in x:
            return await super()._forget(h, lid)
        async with self._sync_lock:
            h["lists"].pop(lid, None)
        if x["shop"] == "own":
            return [p for p in [x.get("person")] if p in self.persons()]
        await self._remove_mirror(x)
        return self.persons()

    async def _remove_mirror(self, x: dict[str, Any]) -> None:
        self._watch()
        entry = self.hass.config_entries.async_get_entry(x["entry"])
        if entry and entry.domain == "local_todo":
            await self.hass.config_entries.async_remove(entry.entry_id)

    async def _accepted(self, h: dict[str, Any], lid: str, by: Any = "") -> None:
        x = h["lists"].get(lid)
        if not x or x["state"] != "asked" or "shop" not in x:
            await super()._accepted(h, lid, by)
            return
        person = x.pop("from")["person"]
        x.pop("unsent", None)
        x.update(state="on", who=_first_names([by]), person=person)
        self._changed()
        await self.async_sync_lists(h)
        await self._tell([person], "household_shop_accepted", h, lid, x["name"], by)

    async def _tell(self, people: list[str], key: str, h: dict[str, Any], lid: str, name: str, by: Any = "", url: str = "") -> None:
        if key.startswith("household_shop") or (key == "household_declined" and name == lex(self.language)["list_shopping"]):
            url = f"/{PANEL_URL}?einkauf="
        await super()._tell(people, key, h, lid, name, by, url)

    @callback
    def _list_renamed(self, old: str, new: str) -> None:
        for _, _, x in self._shop_lists("guest"):
            if x["eid"] == old:
                x["eid"] = new
                self._save()
                self._watch()
                self._changed()
        super()._list_renamed(old, new)

    def _watch(self) -> None:
        super()._watch()
        self._watched |= set(self.mirrors())

    # Messages

    @callback
    def _say_who(self, h: dict[str, Any], lid: str = "") -> None:
        super()._say_who(h, lid)
        self._say_stores(h, lid)

    @callback
    def _say_stores(self, h: dict[str, Any], lid: str = "") -> None:
        """How the shopping list is sorted. Said again with each connection, like _say_who."""
        for k, x in h["lists"].items():
            if x["state"] == "on" and x.get("shop") == "own" and "conf" in x and lid in ("", k):
                h["out"] = [o for o in h["out"] if (o[1]["t"], o[1].get("l")) != ("shop", k)]
                self._send(h, {"t": "shop", "l": k, **x["conf"]})

    async def _receive(self, h: dict[str, Any], m: dict[str, Any]) -> None:
        if m.get("t") != "shop":
            await super()._receive(h, m)
            return
        x = h["lists"].get(m["l"]) if isinstance(m.get("l"), str) else None
        if x and x.get("shop") == "guest" and (conf := _conf(m)) != x["conf"]:
            x["conf"] = conf
            self._changed()

    async def _compare(self, h: dict[str, Any], m: dict[str, Any]) -> None:
        before = h.get("can", [])
        await super()._compare(h, m)
        if h["can"] == before or not h["can"]:
            return
        # Updated since the last time: now it understands the offer. Perhaps it does not know yet that this one does too
        for lid, x in h["lists"].items():
            if x.pop("unsent", None):
                self._send(h, {"t": "offer", "l": lid, **self._offer_message(x["from"])})
        if not m.get("a"):
            self._say_state(h, answer=True)
        self._changed()

    # Comparing

    def kept_lists(self) -> set[str]:
        return super().kept_lists() | set(self.mirrors())

    def _list_of_share(self, x: dict[str, Any]) -> str | None:
        if "shop" not in x:
            return super()._list_of_share(x)
        return x["eid"] if x["shop"] == "guest" else self.list_id("shopping")

    @callback
    def _list_back(self, eid: str) -> None:
        super()._list_back(eid)
        self._returning |= {g for _, _, x in self._shop_lists("own") if eid == self.list_id("shopping") for g in x["tasks"]}

    def _synced(self) -> set[str | None]:
        return super()._synced() | set(self.mirrors()) | ({self.list_id("shopping")} if self._shop_lists("own") else set())

    @callback
    def _typed_filter(self, data: Any) -> bool:
        return data["domain"] == TODO_DOMAIN and data["service"] == "add_item"

    @callback
    def _on_typed(self, event: Event) -> None:
        """Runs before the item is in the list, so before it is sorted in."""
        data, user = event.data["service_data"], event.context.user_id
        # Added in the reply to a notification: this part writes it, on behalf of that person (tasks.py)
        person = self.person_of_user(user) or self._writes.get(event.context.id)
        if not str(person or "").startswith("person.") or read_meta(data.get("description")) is not None:
            return
        eid, item = data.get("entity_id"), data.get("item")
        for e in eid if isinstance(eid, list) else [eid]:
            if e == self.list_id("shopping") or e in self.mirrors():
                if len(self._typed) > 200:
                    self._typed.clear()
                self._typed.setdefault((e, str(item).strip()), []).append((person, self._time_made(user, e, item)))

    def _added_by(self, eid: str, text: str) -> dict[str, str]:
        key = (eid, text.strip())
        if not (typed := self._typed.get(key)):
            return super()._added_by(eid, text)
        person, at = typed.pop(0)
        if not typed:
            del self._typed[key]
        return {"c": dt_util.as_local(dt_util.parse_datetime(at)).isoformat(), "cp": person}

    @callback
    def set_stores(self, *args: Any) -> None:
        super().set_stores(*args)
        for h, lid, x in self._shop_lists("own"):
            self._check_stores(h, lid, x)

    @callback
    def _check_stores(self, h: dict[str, Any], lid: str, x: dict[str, Any]) -> None:
        conf = _conf({"stores": self.stores(), "default": self.standard(), "emoji": self.data["emoji"], "other": lex(self.language)["other"]})
        if x.get("conf") != conf:
            x["conf"] = conf
            self._say_stores(h, lid)
            self._save()

    async def _shopping_changed(self) -> None:
        await self._classify_mirrors()
        await super()._shopping_changed()

    async def _classify_mirrors(self) -> None:
        """Sort in what was typed here into the list of another household, with its stores. It does so again itself
        and has the last word (_new_item)."""
        for eid, (h, x) in self.mirrors().items():
            async with self._shop_lock:
                items = [i for i in await self._items(eid, ["needs_action"]) if i.get("summary") and i["summary"] != MARKER]
                new = [i for i in items if read_meta(i.get("description")) is None]
                if not new:
                    continue
                there = [(i["uid"], m) for i in items if (m := read_meta(i.get("description")))]
                conf = self._their_conf(x)
                people = {n.lower(): f"h.{n}" for n in h["people"]}
                for i in new:
                    d = parse_item(i["summary"], self.language, conf["stores"], conf["default"], people, self.known_words())
                    d.update(s="app", raw=i["summary"], **self._added_by(eid, i["summary"]))
                    if note := (i.get("description") or "").strip():
                        d["no"] = note
                    try:
                        if twin := next(((uid, m) for uid, m in there if same_item(m, d)), None):
                            await self._add_to_twin(eid, *twin, d)
                            await self._todo("remove_item", eid, item=i["uid"])
                            continue
                        await self._todo("update_item", eid, item=i["uid"], rename=display(d), description=write_meta(d))
                        there.append((i["uid"], d))
                    except Exception:  # noqa: BLE001 - removed meanwhile
                        _LOGGER.debug("Could not classify %s", i.get("summary"), exc_info=True)

    async def _sync_list(self, h: dict[str, Any], lid: str, items: list[Item] | None) -> None:
        x = h["lists"][lid]
        if "shop" not in x:
            await super()._sync_list(h, lid, items)
            return
        if x["shop"] == "guest":
            await self._classify_mirrors()
            eid = x["eid"]
            if not self.hass.states.get(eid) and not er.async_get(self.hass).async_get(eid):
                # Someone deleted the to-do list in Home Assistant: nobody wants it any more
                del h["lists"][lid]
                self._send(h, {"t": "leave", "l": lid})
                self._watch()
                self._save()
                self._changed()
                return
        else:
            eid = self.list_id("shopping")
            self._check_stores(h, lid, x)
        who = [self.first_name(p) for p in self.persons()]
        if x.get("told") != who:
            x["told"] = who
            super()._say_who(h, lid)
            self._save()
        if not eid:
            return
        async with self._shop_lock:
            for _ in range(2):
                if (there := await self._shop_items(eid)) is None:
                    return
                await self._look_shop(h, lid, eid, there)
                if not x["apply"]:
                    return
                # What the owner made of new items goes back with the second look
                await self._write_shop(h, lid, eid)

    async def _shop_items(self, eid: str) -> list[Item] | None:
        """Everything on the list that is sorted in. None if it cannot be read: that must not look like deleted items."""
        if not self.is_whole(eid):
            return None
        try:
            items = await self._items(eid)
        except Exception:  # noqa: BLE001 - next time
            return None
        if not items and await self.is_lost(eid):
            return None
        return [i for i in items if i.get("summary") != MARKER and read_meta(i.get("description"))] if available(self.hass.states.get(eid)) else None

    async def _look_shop(self, h: dict[str, Any], lid: str, eid: str, items: list[Item]) -> None:
        """Changes made here since the last time, see _look."""
        x = h["lists"][lid]
        seen: set[str] = set()
        news: dict[str, Any] = {}
        for i in items:
            m = read_meta(i["description"]) or {}
            gid, raw = m.get("g"), None
            if not isinstance(gid, str) or not GID.match(gid) or gid in seen or (gid in x["gone"] and gid not in x["apply"]):
                gid, raw = secrets.token_hex(8), m.pop("raw", None)
                m["g"] = gid
                await self._todo("update_item", eid, item=i["uid"], description=write_meta(m))
            seen.add(gid)
            if gid in x["gone"]:
                continue
            rec: Record = x["tasks"].setdefault(gid, {})
            part = self._shop_part(i, m)
            if raw:
                part["raw"] = raw  # last, so that everything else counts as made of it (_new_item)
            for name, value in part.items():
                have = rec.get(name)
                if (have and have[0] == value) or name in x["apply"].get(gid, []) or not SHOP[name](value):
                    continue
                rec[name] = [value, self._stamp(h, x)]
                news.setdefault(gid, {})[name] = [*rec[name], have[0]] if have else list(rec[name])
        gone = {}
        for gid in [g for g in x["tasks"] if g not in seen and g not in x["apply"]]:
            del x["tasks"][gid]
            gone[gid] = x["gone"][gid] = self._stamp(h, x)
        old = [g for g, t in x["gone"].items() if t[0] < self._now() - KEEP_GONE and g not in x["apply"]]
        for gid in old:
            del x["gone"][gid]
        if news or gone:
            self._send_tasks(h, lid, news, gone)
        if news or gone or old:
            self._save()

    def _shop_part(self, item: Item, m: dict[str, Any]) -> dict[str, Any]:
        """The fields of merge.SHOP of an item."""
        done = item.get("status") == "completed"
        return {
            "name": str(m.get("n") or item.get("summary") or "")[:MAX_TITLE].rstrip(),
            "qty": str(m.get("q") or ""),
            "store": str(m.get("l") or ""),
            "dept": str(m.get("a") or ""),
            "urgent": m["u"] if isinstance(m.get("u"), int) else 0,
            "note": str(m.get("no") or ""),
            "for": self._name_out(m.get("p")),
            "from": str(m.get("s") or ""),
            "made": [self._name_out(m.get("cp")), str(m.get("c") or "")],
            "done": [1, self._name_out(m.get("x")), str(m.get("xt") or "")] if done else [0, "", ""],
        }

    def _shop_meta(self, h: dict[str, Any], x: dict[str, Any], m: dict[str, Any], rec: Record, fields: list[str]) -> dict[str, Any]:
        """Take fields of the record over into a ⚙ block."""
        for name in fields:
            if name not in rec:
                continue
            value, stamp = rec[name]
            if name in ("name", "qty", "store", "dept", "urgent"):
                m[{"name": "n", "qty": "q", "store": "l", "dept": "a", "urgent": "u"}[name]] = value
            elif name == "note" and (value or m.get("no")):
                m["no"] = value
            elif name == "from":
                m["s"] = value
            elif name == "for":
                # Always someone of the household the list belongs to
                own = next((p for p in self.persons() if self.first_name(p) == value), "")
                m["p"] = (own if x["shop"] == "own" else f"h.{_short(value).replace('.', ' ')}") if value else ""
            elif name == "made":
                if by := self._name_in(h, value[0], stamp[1]):
                    m["cp"] = by
                m["c"] = value[1]
            elif name == "done":
                for k in ("x", "xt", "xs"):
                    m.pop(k, None)
                if value[0]:
                    m.update({k: v for k, v in (("x", self._name_in(h, value[1], stamp[1])), ("xt", value[2])) if v})
        return m

    async def _write_shop(self, h: dict[str, Any], lid: str, eid: str) -> None:
        """Bring the to-do list to the record, for the items in "apply", see _write."""
        x = h["lists"][lid]
        items = {m["g"]: (i, m) for i in await self._items(eid) if (m := read_meta(i.get("description")) or {}).get("g")}
        for gid in list(x["apply"]):
            rec = x["tasks"].get(gid)
            item, m = items.get(gid, (None, {}))
            try:
                if rec is None:
                    if item:
                        await self._remove(eid, [item["uid"]])
                elif item:
                    m = self._shop_meta(h, x, m, rec, x["apply"][gid])
                    await self._todo("update_item", eid, item=item["uid"], rename=display(m), description=write_meta(m),
                                     status="completed" if rec.get("done", [[0]])[0][0] else "needs_action")
                elif "name" not in rec:
                    continue  # the rest of it is still on its way
                else:
                    await self._new_item(h, lid, eid, gid, rec, items)
            except Exception:  # noqa: BLE001 - next time
                _LOGGER.debug("Could not write an item of another household", exc_info=True)
                continue
            del x["apply"][gid]
        self._save()

    async def _new_item(self, h: dict[str, Any], lid: str, eid: str, gid: str, rec: Record, items: dict[str, tuple[Item, dict[str, Any]]]) -> None:
        x = h["lists"][lid]
        m = self._shop_meta(h, x, {"g": gid}, rec, list(rec))
        done = bool(rec.get("done", [[0]])[0][0])
        if x["shop"] == "own" and gid not in self._returning:
            if "raw" in rec:
                # Typed over there: this household knows its stores, people and departments best. What was changed after
                # typing stays
                text, stamp = rec["raw"]
                d = parse_item(text, self.language, self.stores(), self.standard(), self._person_words(), self.known_words())
                keep = [f for f, v in rec.items() if v[1] > stamp]
                m = self._shop_meta(h, x, {**m, **d}, rec, keep)
            if not done:
                twin = next(((i["uid"], t) for i, t in items.values() if i.get("status") == "needs_action" and same_item(t, m)), None)
                self._tell_later(h, lid, " ".join(s for s in (m["n"], m.get("q")) if s), rec.get("made", [[""]])[0][0])
                if twin:
                    await self._add_to_twin(eid, *twin, {"q": "", "p": "", "u": 0, **m})
                    del x["tasks"][gid]
                    x["gone"][gid] = self._stamp(h, x)
                    self._send_tasks(h, lid, {}, {gid: x["gone"][gid]})
                    return
        uid = await self._add(eid, display(m), write_meta(m))
        items[gid] = ({"uid": uid, "status": "completed" if done else "needs_action"}, m)
        if done:
            await self._todo("update_item", eid, item=uid, status="completed")

    # Telling the household about new items

    @callback
    def _tell_later(self, h: dict[str, Any], lid: str, item: str, by: str) -> None:
        """One push for everything typed in a row."""
        _, items, people = self._arrived.setdefault(lid, (h, [], []))
        items.append(item)
        if (by := _short(by)) and by not in people:
            people.append(by)
        if cancel := self._arrived_timer.pop(lid, None):
            cancel()

        async def tell(_now: Any) -> None:
            self._arrived_timer.pop(lid, None)
            await self._tell_arrived(lid)

        self._arrived_timer[lid] = async_call_later(self.hass, QUIET, tell)

    async def _tell_arrived(self, lid: str) -> None:
        h, items, people = self._arrived.pop(lid)
        lx = lex(self.language)
        who = f" {lx['and']} ".join(people) or h["name"]
        title = lx["shop_added"].format(name=who)
        shown = ", ".join(items[:8]) + (" …" if len(items) > 8 else "")
        for pid in self.persons():
            await self.async_push(pid, f"🛒 {title}", shown, f"todo_app_shop_{lid}_{int(time.time())}", [], "active",
                                  url=f"/{PANEL_URL}?einkauf=", detail=lx["shop_added_text"])
