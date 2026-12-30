"""Sharing lists with another household that has a Home Assistant of its own.

Each household keeps the list in its own shared to-do list and works on that alone. This part notices what changed
there, tells the other household, and writes down what changed at theirs. How two changes to the same task go together
is in merge.py, the invitation link and the encryption in pairing.py, the service in between in connection.py and cloud/sync.

Stored per household (data["households"], key is the mailbox): how to reach it, what is waiting to be sent, and per list
"tasks" (every task as last agreed: field → [value, stamp]) and "gone" (deleted ones). A task has the same id "g" in
the ⚙ blocks of both households. Invitations nobody accepted yet are in data["invites"], by mailbox as well.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from contextlib import suppress
from dataclasses import dataclass, field
from datetime import UTC, datetime
import hashlib
import json
import logging
import random
import re
import secrets
import time
from typing import Any
from urllib.parse import quote

import aiohttp

from homeassistant.const import EVENT_CALL_SERVICE
from homeassistant.core import Event, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.event import async_call_later

from .connection import MAX_MESSAGE, Mailbox, Refused, async_invite, async_open
from .const import COLORS, DOMAIN, PANEL_URL, SYNC_URL
from .core import available
from .history import DONE_BY_HA, FIELD_ACTIONS
from .lexicon import lex, list_shown
from .merge import FIELDS, GID, MAX_AHEAD, MAX_TITLE, NEEDS, PRIORITIES, SHOP, Record, digest, merge, stamp_ok
from .moving import Moving, _in_own, _list_of, _marker, _names, _own_lists, _shared_entries, _tasks
from .pairing import INVITER, JOINER, Cipher, Exchange, link_code, link_key, link_token, new_secret, new_token, split_link, token_hash
from .parser import read_meta, write_meta
from .rhythm import rhythm
from .tasks import FEATURE_DUE_DATE

_LOGGER = logging.getLogger(__name__)

MAX_INVITES = 10
ANSWER = 25  # seconds the other household has to answer while someone waits for it
SETTLE = 1.5  # seconds after a change until the list is compared: a card often writes several times in a row
RETRY = (5, 15, 60, 300, 900)  # seconds until the next try to connect
CHUNK = 60_000  # characters of tasks in one message
CHUNK_GONE = 1000  # deleted tasks in one message
MAX_WAITING = 400  # messages waiting here; beyond that the lists are compared in full on the next connection
MAX_LISTS, MAX_TASKS = 50, 5000

# What this version understands beyond lists of tasks. Older ones do not say anything here
# "trim": deleted tasks are forgotten after KEEP_DELETED, so they do not count when the lists are compared
# "repeat": repeating tasks (recurring.py)
# "assign": tasks given to one person (assigning.py)
# "prio": priority of a task
ABILITIES = ["shop", "trim", "repeat", "assign", "prio", "pick"]
KEEP_DELETED = 365 * 24 * 3600 * 1000  # milliseconds
# What a task has only in this household. Kept while a task moves to another list, which here is deleting and adding
LOCAL = ("dy", "mdo", "r", "rn", "rp", "f", "k", "mv", "rz", "ro", "rv", "rh")
MAX_KEPT = 500

HASH = re.compile(r"[0-9a-f]{64}")

Item = dict[str, Any]


def _error(key: str, **placeholders: str) -> ServiceValidationError:
    return ServiceValidationError(translation_domain=DOMAIN, translation_key=key, translation_placeholders=placeholders or None)


def _short(value: Any, limit: int = 60) -> str:
    """A name from the other household: one line, not too long."""
    return " ".join(value.split())[:limit] if isinstance(value, str) else ""


def _first_names(value: Any) -> list[str]:
    return [n for p in value[:20] if (n := _short(p))] if isinstance(value, list) else []


def _colors(value: Any, names: list[str]) -> dict[str, str]:
    """Profile colors the other household names (older versions do not) for these people."""
    return {n: c for n in names if (c := value.get(n)) in COLORS} if isinstance(value, dict) else {}


def _abilities(m: dict[str, Any]) -> list[str]:
    return [a for a in m["can"][:20] if a in ABILITIES] if isinstance(m.get("can"), list) else []


def _mark(box: str, hid: str) -> str:
    """A connection as an invitation names it: only who has the connection as well can tell which one it is."""
    return hashlib.sha256(f"{box} {hid}".encode()).hexdigest()[:32]


def _list_name(value: Any) -> str:
    # " / " separates group and list
    return _short(value, 100).replace(" / ", " ").strip()


@dataclass
class Link:
    """What is only known while Home Assistant runs."""

    task: asyncio.Task[None] | None = None
    box: Mailbox | None = None
    there: bool = False  # the other household is connected
    state: str = "connecting"
    news: asyncio.Event = field(default_factory=asyncio.Event)
    sent: set[int] = field(default_factory=set)


class Households(Moving):
    """Sharing lists with another household that has a Home Assistant of its own."""

    def __init__(self, *args: Any) -> None:
        super().__init__(*args)
        self._waiting: dict[str, asyncio.Task[None]] = {}
        self._ending: asyncio.Task[None] | None = None
        self._links: dict[str, Link] = {}
        self._settle: Callable[[], None] | None = None
        self._sync_lock = asyncio.Lock()
        # Under _sync_lock: changes found in the lists of a household, sent together (async_sync_lists)
        self._found: list[tuple[str, dict[str, Any], dict[str, Any]]] = []
        self._authors: dict[str, dict[str, list[str]]] = {}  # with them: task → field → [who, when]
        self._kept: dict[str, dict[str, Any]] = {}  # task → its fields of LOCAL

    # Start and stop

    @callback
    def async_start_households(self) -> None:
        self._unsubs.append(self.hass.bus.async_listen(EVENT_CALL_SERVICE, self._on_todo_call, event_filter=self._todo_call_filter))
        for hid in self.data["households"]:
            self._link(hid)
        for box in self.data["invites"]:
            self._wait(box)
        self._end_later(0)

    @callback
    def async_stop_households(self) -> None:
        if self._ending:
            self._ending.cancel()
            self._ending = None
        if self._settle:
            self._settle()
            self._settle = None
        for task in self._waiting.values():
            task.cancel()
        self._waiting = {}
        for link in self._links.values():
            if link.task:
                link.task.cancel()
        self._links = {}

    @callback
    def async_introduce_again(self) -> None:
        """Connect anew: the others then learn who is here now."""
        for hid, link in list(self._links.items()):
            if link.task:
                link.task.cancel()
            self._link(hid)

    @callback
    def _link(self, hid: str) -> None:
        link = self._links[hid] = Link()
        link.task = self.hass.async_create_background_task(self._stay_connected(hid, link), f"todo_app household {hid[:6]}")

    async def _save_now(self) -> None:
        """What was received may only be acknowledged once it is stored."""
        await self._store.async_save(self.data)

    # What the cards show

    def households_attribute(self) -> list[dict[str, Any]]:
        out = []
        for hid, h in self.data["households"].items():
            link = self._links.get(hid)
            out.append({
                "id": hid, "name": h["name"], "people": h["people"], "colors": h.get("colors", {}), "on": bool(link and link.there), "seen": h["seen"], "since": h["since"],
                "state": link.state if link else "off", "waiting": len(h["out"]),
                "lists": {lid: x["name"] for lid, x in h["lists"].items() if x["state"] == "on" and "shop" not in x},
                "who": {lid: x["who"] for lid, x in h["lists"].items() if x["state"] == "on" and x.get("who") and "shop" not in x},
                "asked": [x["name"] for x in h["lists"].values() if x["state"] == "asked" and "shop" not in x],
                "offers": self._offers(h),
                # Tasks can be given to people there
                **({"assign": 1} if "assign" in h.get("can", []) else {}),
                # A list can be offered to some of the people there
                **({"pick": 1} if "pick" in h.get("can", []) else {}),
            })
        return out

    def _offers(self, h: dict[str, Any]) -> list[dict[str, Any]]:
        return [{
            "id": lid, "name": o["name"], "count": o["count"], "by": o["by"], **({"shop": 1} if "shop" in o else {}), **({"for": p} if (p := self._offered_to(o)) else {}),
        } for lid, o in h["offers"].items()]

    def _offered_to(self, offer: dict[str, Any]) -> list[str]:
        """The people an offered list is for, [] if it is for everyone. The other household only knows first names."""
        return [p for p in self.persons() if self.first_name(p) in offer.get("for", [])]

    def invites_attribute(self) -> list[dict[str, Any]]:
        """Invitations on their way. Not the links: whoever reads the state could accept them."""
        return [{"id": box, "list": i["offer"]["list"], "shared": i["offer"]["shared"], **({"shop": 1} if "shop" in i["offer"] else {}), "until": int(i["until"])} for box, i in self.data["invites"].items()]

    # Inviting

    async def _offer(self, person: str, name: str, shared: bool) -> dict[str, Any]:
        """The person's list as it can be offered to another household."""
        source, target = self._both_lists(person)
        own, common = await self._items(source), await self._items(target)
        entries = _shared_entries(common)
        if shared:
            entry = next((e for e in entries if e.get("n") == name and person in (e.get("p") or [])), None)
            if not entry:
                raise _error("list_missing")
            if entry.get("h") in self._shared_ids():
                raise _error("household_already")
            there, called = [i for i in _tasks(common) if _list_of(i) == name], name
        else:
            names = _own_lists(own)
            there, called = [i for i in _tasks(own) if _in_own(i, name, own)], name.rsplit(" / ", 1)[-1]
            if not there and name not in names:
                raise _error("list_missing")
            if any(e.get("n") == called for e in entries):
                raise _error("list_exists", name=called)
        return {"id": secrets.token_hex(8), "person": person, "list": name, "shared": shared, "name": called,
                "count": sum(1 for i in there if i.get("status") == "needs_action")}

    def _person(self, user_id: str | None) -> str:
        person = self.person_of_user(user_id)
        if person not in self.persons():
            raise _error("cannot_share")
        return person

    async def _shopping_offer(self, person: str) -> dict[str, Any]:
        """The shopping list as it can be offered to another household (household_shopping.py)."""
        raise NotImplementedError

    async def async_invite_household(self, user_id: str | None, name: str, shared: bool, shopping: bool = False) -> dict[str, Any]:
        """Link for another household to share this list, good for a day and one household."""
        person = self._person(user_id)
        offer = await (self._shopping_offer(person) if shopping else self._offer(person, name, shared))
        name, shared = offer["list"], offer["shared"]
        invites = self.data["invites"]
        # One link per list, and not without end
        for box in [b for b, i in invites.items() if (i["offer"]["list"], i["offer"]["shared"]) == (name, shared)] + list(invites)[: max(0, len(invites) - MAX_INVITES + 1)]:
            await self.async_cancel_invite(box)
        token, secret = new_token(), new_secret()
        try:
            got = await async_invite(self.hass, token, link_token(secret))
            box, until = str(got["box"]), got["until"] / 1000
            link = f"{SYNC_URL}/e#{link_code(box, secret)}"
        except (aiohttp.ClientError, TimeoutError, Refused, KeyError, TypeError, ValueError) as err:
            raise _error("household_unreachable") from err
        invites[box] = {"token": token, "secret": secret.hex(), "until": until, "offer": offer}
        await self._save_now()
        self._wait(box)
        self._changed()
        return {"id": box, "link": link, "until": int(until), "by": self.first_name(person)}

    async def async_withdraw_invite(self, user_id: str | None, box: str) -> None:
        """Someone takes an invitation back: whoever could have sent it."""
        person = self._person(user_id)
        if not (inv := self.data["invites"].get(box)):
            return
        offer = inv["offer"]
        if offer["person"] != person and not offer.get("shop") and not (offer["shared"] and person in await self._people(offer["list"])):
            raise _error("list_missing")
        await self.async_cancel_invite(box)

    async def _people(self, name: str) -> list[str]:
        """Who has this shared list here."""
        if (items := await self._shared_items()) is None:
            raise _error("list_unavailable")
        entry = next((e for e in _shared_entries(items) if e.get("n") == name), {})
        return entry.get("p") or []

    async def async_cancel_invite(self, box: str) -> None:
        """The link does not count any more."""
        inv = self.data["invites"].pop(box, None)
        if task := self._waiting.pop(box, None):
            task.cancel()
        if not inv:
            return
        self._save()
        self._changed()
        await self._end_mailbox(box, inv["token"])

    async def _end_mailbox(self, box: str, token: str) -> None:
        """Tell the service that this mailbox is over. Until it knows, the other household believes to be connected and
        the token, which is also in older backups, opens the mailbox: without a connection it is told later."""
        self.data["ended"][box] = token
        self._save()
        if not await self._say_end(box, token):
            self._end_later(RETRY[0])

    async def _say_end(self, box: str, token: str) -> bool:
        """True once the mailbox is closed."""
        try:
            async with async_open(self.hass, box, token) as mailbox:
                await mailbox.say(t="end")
        except Refused as err:
            if err.reason not in ("not_found", "forbidden", "ended"):
                return False
        except (aiohttp.ClientError, TimeoutError, ConnectionError):
            return False
        self.data["ended"].pop(box, None)
        self._save()
        return True

    @callback
    def _end_later(self, wait: float) -> None:
        if self.data["ended"] and (not self._ending or self._ending.done()):
            self._ending = self.hass.async_create_background_task(self._end_rest(wait), "todo_app end mailboxes")

    async def _end_rest(self, wait: float) -> None:
        failed = 0
        while self.data["ended"]:
            await asyncio.sleep(wait)
            for box, token in list(self.data["ended"].items()):
                await self._say_end(box, token)
            failed += 1
            wait = RETRY[min(failed, len(RETRY) - 1)]

    @callback
    def _wait(self, box: str) -> None:
        self._waiting[box] = self.hass.async_create_background_task(self._wait_for_guest(box), f"todo_app invitation {box[:6]}")

    async def _wait_for_guest(self, box: str) -> None:
        inv = self.data["invites"][box]
        failed = 0
        while time.time() < inv["until"]:
            try:
                async with async_open(self.hass, box, inv["token"]) as mailbox:
                    failed = 0
                    if await self._greet(box, inv, mailbox):
                        return
            except Refused as err:
                if err.reason in ("not_found", "forbidden", "ended"):
                    break
            except (aiohttp.ClientError, TimeoutError, ConnectionError):
                pass
            failed += 1
            await asyncio.sleep(RETRY[min(failed, len(RETRY)) - 1])
        self.data["invites"].pop(box, None)
        self._waiting.pop(box, None)
        self._save()
        self._changed()

    async def _greet(self, box: str, inv: dict[str, Any], mailbox: Mailbox) -> bool:
        """Answer whoever has the link, see _knock. True once a household is connected."""
        secret = bytes.fromhex(inv["secret"])
        first = Cipher(INVITER, box, link_key(box, secret))
        guest: dict[str, Any] | None = None
        offer = inv["offer"]
        while (m := await mailbox.hear()) is not None:
            if m.get("t") != "msg":
                continue
            data = first.open(m.get("d")) or {}
            if "p" in data:
                run = Exchange(box, secret)
                key = run.key(data["p"])
                if key and HASH.fullmatch(str(data.get("h"))):
                    # An older version would take a shopping list for a list of tasks: it hears of it once it is updated
                    knows = not offer.get("shop") or "shop" in _abilities(data)
                    guest = {"key": key, "h": data["h"], "knows": knows}
                    hello = {**self._hello(), "offer": {"id": offer["id"], **self._offer_message(offer)} if knows else {}}
                    if same := self._same_household(box, data.get("in")):
                        # Connected already: the list goes there, and this mailbox is not needed
                        guest["same"] = same
                        hello["in"] = _mark(box, same)
                        if offer.get("shop") and self._shares_shopping(self.data["households"][same]):
                            hello["offer"] = {}
                    await mailbox.say(t="put", n=0, d=first.seal({"p": run.public, "re": data["p"], "m": Cipher(INVITER, box, key).seal(hello)}))
            elif "m" in data and guest and (hello := Cipher(INVITER, box, guest["key"]).open(data["m"])):
                if (old := self.data["households"].get(guest.get("same", ""))) and hello.get("in"):
                    asks = not (offer.get("shop") and self._shares_shopping(old))
                    if asks:
                        self._ask(old, offer)
                    self.data["invites"].pop(box, None)
                    self._waiting.pop(box, None)
                    await self._save_now()
                    with suppress(aiohttp.ClientError, ConnectionError, TimeoutError):
                        async with asyncio.timeout(ANSWER):
                            await mailbox.say(t="put", n=1, d=Cipher(INVITER, box, guest["key"]).seal({"t": "hello"}))
                            # Until the service has it. The guest ends the mailbox once it has read this
                            while (m := await mailbox.hear()) is not None and (m.get("t"), m.get("n")) != ("ok", 1):
                                pass
                    if asks:
                        self._announce(old, offer)  # in case the guest missed the answer
                    self._changed()
                    return True
                # It has the lasting key: keep it. The connection then tells the service (see "pair" in _talk)
                h = self._new_household(box, INVITER, inv["token"], guest["key"], hello)
                h["pair"] = guest["h"]
                x = h["lists"][offer["id"]] = self._asked(offer)
                if not guest["knows"]:
                    x["unsent"] = 1
                self.data["invites"].pop(box, None)
                self._waiting.pop(box, None)
                await self._save_now()
                self._link(box)
                self._changed()
                return True
            await mailbox.say(t="ack", s=m["s"])
        return False

    def _hello(self) -> dict[str, Any]:
        return {"t": "hello", "v": 1, "can": ABILITIES, "name": self.hass.config.location_name, "people": [self.first_name(p) for p in self.persons()][:20]}

    def _same_household(self, box: str, marks: Any) -> str:
        """The connection both households have already, "" if there is none."""
        if not isinstance(marks, list):
            return ""
        return next((hid for hid in self._usable() if _mark(box, hid) in marks), "")

    def _usable(self) -> list[str]:
        """Connections the service still knows, as far as this household has heard."""
        return [hid for hid in self.data["households"] if not (link := self._links.get(hid)) or link.state != "lost"]

    @staticmethod
    def _shares_shopping(h: dict[str, Any]) -> bool:
        return any(x.get("shop") == "own" and x["state"] == "on" for x in h["lists"].values())

    def _new_household(self, box: str, role: str, token: str, key: str, hello: dict[str, Any]) -> dict[str, Any]:
        h = self.data["households"][box] = self._household_data(role, token, key, hello)
        return h

    def _household_data(self, role: str, token: str, key: str, hello: dict[str, Any]) -> dict[str, Any]:
        h = {
            "role": role, "token": token, "key": key, "name": "", "people": [], "since": int(time.time()), "seen": int(time.time()),
            "n": 0, "out": [], "lists": {}, "offers": {},
        }
        self._introduce(h, hello)
        return h

    @staticmethod
    def _introduce(h: dict[str, Any], hello: dict[str, Any]) -> None:
        h["name"] = _short(hello.get("name")) or "Home"
        h["people"] = _first_names(hello.get("people"))
        h["can"] = _abilities(hello)

    # Accepting an invitation

    async def async_open_invitation(self, user_id: str | None, text: str) -> dict[str, Any]:
        """Connect with the household that sent this link. Returns it and the list it offers."""
        self._person(user_id)
        parts = split_link(text)
        if not parts:
            raise _error("invitation_invalid")
        box, secret = parts
        if box in self.data["invites"]:
            raise _error("invitation_own")
        # Opened a second time: perhaps it led to a household that was connected already
        hid = next((k for k, v in self.data["households"].items() if box == k or box in v.get("via", [])), "")
        if not hid:
            try:
                async with asyncio.timeout(ANSWER), async_open(self.hass, box, link_token(secret)) as mailbox:
                    h, hid = await self._knock(box, secret, mailbox)
            except Refused as err:
                raise _error("invitation_invalid" if err.reason in ("not_found", "forbidden", "ended") else "household_unreachable") from err
            except TimeoutError as err:
                raise _error("household_silent") from err
            except (aiohttp.ClientError, ConnectionError) as err:
                raise _error("household_unreachable") from err
            if hid == box:
                self.data["households"][box] = h
            await self._save_now()
            if hid == box:
                self._link(box)
            self._changed()
        h = self.data["households"][hid]
        # The list of this link first
        return {"household": hid, "name": h["name"], "offers": sorted(self._offers(h), key=lambda o: o["id"] != h.get("via_offer"))}

    async def _knock(self, box: str, secret: bytes, mailbox: Mailbox) -> tuple[dict[str, Any], str]:
        """Agree on a key with the household that sent the link:
        1. p, h: public key of this run and the hash of the access token to use later (sealed with the link's key)
        2. p, re, m: the other one's public key, which run it answers, and its name and offer (m: sealed with the new key)
        3. m: name and people of this household, sealed with the new key: proves that it is there
        Then its first ordinary message shows that it kept this household. That one is not acknowledged, so it comes
        again on the new connection.
        "in" in 1 to 3: connections this household has. If the other one has one of them too, the list goes there and no
        second connection is made. Older versions do not say or answer it.
        Returns the household and its id."""
        first = Cipher(JOINER, box, link_key(box, secret))
        run, token = Exchange(box, secret), new_token()
        await mailbox.say(t="put", n=0, d=first.seal({"p": run.public, "h": token_hash(token), "can": ABILITIES, "in": [_mark(box, hid) for hid in self._usable()]}))
        h: dict[str, Any] | None = None
        offer: dict[str, Any] = {}
        same = ""
        while (m := await mailbox.hear()) is not None:
            if m.get("t") != "msg":
                continue
            if h and Cipher(JOINER, box, h["key"]).open(m.get("d")):
                if not (old := self.data["households"].get(same)):
                    return h, box
                self._add_offer(old, offer, offer.get("id"))
                old["via"] = [*old.get("via", []), box][-10:]
                old["via_offer"] = offer.get("id")
                with suppress(aiohttp.ClientError, ConnectionError):
                    await mailbox.say(t="end")
                return old, same
            data = first.open(m.get("d")) or {}
            if not h and data.get("re") == run.public and (key := run.key(data.get("p"))):
                cipher = Cipher(JOINER, box, key)
                if hello := cipher.open(data.get("m")):
                    h = self._household_data(JOINER, token, key, hello)
                    offer = hello["offer"] if isinstance(hello.get("offer"), dict) else {}
                    self._add_offer(h, offer, offer.get("id"))
                    same = self._same_household(box, [hello.get("in")])
                    await mailbox.say(t="put", n=0, d=first.seal({"m": cipher.seal({**self._hello(), **({"in": 1} if same else {})})}))
            await mailbox.say(t="ack", s=m["s"])
        raise ConnectionError

    # Offering, accepting and ending lists

    def _household(self, hid: str) -> dict[str, Any]:
        h = self.data["households"].get(hid)
        if not h:
            raise _error("household_missing")
        return h

    @staticmethod
    def _asked(offer: dict[str, Any]) -> dict[str, Any]:
        x = {"state": "asked", "name": offer["name"], "from": offer, "tasks": {}, "gone": {}, "apply": {}, "last": 0}
        if offer.get("shop"):
            x["shop"] = "own"
        return x

    def _offer_message(self, offer: dict[str, Any]) -> dict[str, Any]:
        return {"name": offer["name"], "count": offer["count"], "by": self.first_name(offer["person"]), **({"shop": 1} if offer.get("shop") else {}), **({"for": offer["for"]} if offer.get("for") else {})}

    def _add_offer(self, h: dict[str, Any], m: dict[str, Any], lid: Any) -> bool:
        """Keep a list the other household offers. False if it is not a proper one or already here."""
        name, count = _list_name(m.get("name")), m.get("count")
        if name and m.get("shop"):
            name = _list_name(f"{lex(self.language)['list_shopping']} {h['name']}")
        if not isinstance(lid, str) or not GID.match(lid) or lid in h["lists"] or not name or len(h["offers"]) >= MAX_LISTS:
            return False
        new = lid not in h["offers"]
        h["offers"][lid] = {"name": name, "count": count if isinstance(count, int) else 0, "by": _short(m.get("by"))}
        if m.get("shop"):
            h["offers"][lid]["shop"] = 1
        elif names := _first_names(m.get("for")):
            h["offers"][lid]["for"] = names
        return new

    async def async_offer_list(self, user_id: str | None, hid: str, name: str, shared: bool, people: list[str] | None = None) -> None:
        """Offer another list to a household that is already connected, to these people there or to everyone."""
        person, h = self._person(user_id), self._household(hid)
        offer = await self._offer(person, name, shared)
        if chosen := [n for n in h["people"] if n in (people or [])]:
            offer["for"] = chosen
        self._offer_to(h, offer)

    @callback
    def _ask(self, h: dict[str, Any], offer: dict[str, Any]) -> None:
        """Note that this list is offered, instead of an earlier offer of the same one."""
        for lid, x in list(h["lists"].items()):
            if x["state"] == "asked" and (x["from"]["list"], x["from"]["shared"]) == (offer["list"], offer["shared"]):
                if not x.get("unsent"):
                    self._send(h, {"t": "leave", "l": lid})
                del h["lists"][lid]
        h["lists"][offer["id"]] = self._asked(offer)

    @callback
    def _offer_to(self, h: dict[str, Any], offer: dict[str, Any]) -> None:
        self._ask(h, offer)
        self._announce(h, offer)
        self._save()
        self._changed()

    @callback
    def _announce(self, h: dict[str, Any], offer: dict[str, Any]) -> None:
        x = h["lists"][offer["id"]]
        if offer.get("shop") and "shop" not in h.get("can", []):
            x["unsent"] = 1  # its version is older: once it is updated (household_shopping.py)
        else:
            self._send(h, {"t": "offer", "l": offer["id"], **self._offer_message(offer)})

    async def async_answer_offer(self, user_id: str | None, hid: str, lid: str, accept: bool, others: list[str], name: str = "") -> str:
        """Accept (for the calling person and others) or decline a list. Returns the name it has here."""
        person, h = self._person(user_id), self._household(hid)
        offer = h["offers"].get(lid)
        invited = self._offered_to(offer) if offer else []
        if not offer or (invited and person not in invited):
            raise _error("list_missing")
        if not accept and len(invited) > 1:
            # The others can still take it
            offer["for"] = [n for n in offer["for"] if n != self.first_name(person)]
            await self._save_now()
            self._changed()
            return ""
        called = ""
        if accept:
            called = _list_name(name) or offer["name"]
            people = [person, *(p for p in dict.fromkeys(others) if p in self.persons() and p != person)]
            async with self._sync_lock, self._reminder_lock:
                _, target = self._both_lists(person)
                items = await self._items(target)
                names = _names(items)
                if any(isinstance(e, dict) and e.get("n") == called for e in names):
                    raise _error("list_exists", name=called)
                await self._write_names(target, items, [*names, {"n": called, "p": people, "h": lid}])
                h["lists"][lid] = {"state": "on", "name": called, "who": _first_names([offer["by"]]), "tasks": {}, "gone": {}, "apply": {}, "last": 0}
        h["offers"].pop(lid, None)
        self._send(h, {"t": "accept" if accept else "leave", "l": lid, "by": self.first_name(person)})
        await self._save_now()
        self._changed()
        return called

    async def async_leave_list(self, user_id: str | None, name: str) -> None:
        """Stop sharing a list with the other household. Both keep it."""
        person = self._person(user_id)
        shared = any(x["name"] == name and "shop" not in x and x["state"] == "on" for h in self.data["households"].values() for x in h["lists"].values())
        member = shared and person in await self._people(name)
        for h in self.data["households"].values():
            for lid, x in list(h["lists"].items()):
                if x["name"] == name and "shop" not in x and (member if x["state"] == "on" else x["from"]["person"] == person):
                    await self._forget(h, lid)
                    self._send(h, {"t": "leave", "l": lid, "by": self.first_name(person)})
        self._save()
        self._changed()

    async def async_disconnect_household(self, user_id: str | None, hid: str) -> None:
        """End everything with a household. Both keep the lists."""
        self._person(user_id)
        h = self._household(hid)
        for lid in list(h["lists"]):
            await self._forget(h, lid)
        h["offers"] = {}
        h["out"] = []
        link = self._links.pop(hid, None)
        if link and link.task:
            link.task.cancel()
        del self.data["households"][hid]
        self._save()
        self._changed()
        await self._end_mailbox(hid, h["token"])

    async def _forget(self, h: dict[str, Any], lid: str) -> list[str]:
        """The list is only this household's again: it stays, without the mark. Returns who has it here."""
        people: list[str] = []
        async with self._sync_lock, self._reminder_lock:
            h["lists"].pop(lid, None)
            eid = self.list_id("shared")
            if eid and available(self.hass.states.get(eid)):
                items = await self._items(eid)
                names = _names(items)
                if entry := next((e for e in names if isinstance(e, dict) and e.get("h") == lid), None):
                    people = [p for p in entry.get("p") or [] if p in self.persons()]
                    await self._write_names(eid, items, [{k: v for k, v in e.items() if k != "h"} if isinstance(e, dict) and e.get("h") == lid else e for e in names])

        return people

    @staticmethod
    def _left_key(x: dict[str, Any]) -> str:
        """The push when the other household ended this list."""
        return {"own": "household_shop_gone", "guest": "household_shop_left"}.get(x.get("shop", ""), "household_left")

    async def _tell(self, people: list[str], key: str, h: dict[str, Any], lid: str, name: str, by: Any = "", url: str = "") -> None:
        lx = lex(self.language)
        who, shown = _short(by) or h["name"], list_shown(name, self.language)
        for pid in people:
            await self.async_push(
                pid, *(lx[k].format(name=who, home=h["name"], list=shown) for k in (key, f"{key}_line")), f"todo_app_household_{lid}", [], "active",
                url=url or f"/{PANEL_URL}?liste={quote(name, safe='')}", detail=lx[f"{key}_text"].format(name=who, home=h["name"], list=shown),
            )

    # The connection

    @callback
    def _send(self, h: dict[str, Any], message: dict[str, Any]) -> None:
        """Send as soon as there is a connection; it waits in the storage until the service has it."""
        h["n"] += 1
        h["out"].append([h["n"], message])
        if len(h["out"]) > MAX_WAITING:
            # Away for long: the changes themselves are not needed, the lists are compared when it is back
            h["out"] = [o for o in h["out"] if o[1]["t"] != "tasks"]
        for hid, household in self.data["households"].items():
            if household is h and hid in self._links:
                self._links[hid].news.set()

    async def _stay_connected(self, hid: str, link: Link) -> None:
        failed = 0
        while h := self.data["households"].get(hid):
            begun = time.monotonic()
            try:
                async with async_open(self.hass, hid, h["token"]) as mailbox:
                    link.box, link.state = mailbox, "on"
                    link.sent.clear()
                    self._changed()
                    if await self._talk(hid, h, link, mailbox):
                        return
            except Refused as err:
                # Gone at the service. The lists stay, and people decide whether to connect again
                link.state = "lost" if err.reason in ("not_found", "forbidden", "ended") else "off"
            except (aiohttp.ClientError, TimeoutError):
                link.state = "off"
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Connection to another household failed")
                link.state = "off"
            else:
                link.state = "off"
            link.box, link.there = None, False
            self._changed()
            failed = 1 if time.monotonic() - begun > 120 else failed + 1
            wait = RETRY[-1] * 4 if link.state == "lost" else RETRY[min(failed, len(RETRY)) - 1]
            link.news.clear()
            await asyncio.sleep(RETRY[0])
            with suppress(TimeoutError):
                # A change is worth a try at once
                await asyncio.wait_for(link.news.wait(), wait * random.uniform(0.8, 1.2))

    async def _talk(self, hid: str, h: dict[str, Any], link: Link, mailbox: Mailbox) -> bool:
        """Until the connection breaks. True if the other household ended everything."""
        cipher = Cipher(h["role"], hid, h["key"])
        if h.get("pair"):
            await mailbox.say(t="pair", h=h["pair"])
        await self.async_sync_lists(h)
        self._say_state(h)
        link.news.set()
        sender = self.hass.async_create_background_task(self._deliver(h, link, mailbox, cipher), "todo_app household send")
        try:
            while (m := await mailbox.hear()) is not None:
                kind = m.get("t")
                if kind == "msg":
                    if (data := cipher.open(m.get("d"))) is not None:
                        h.pop("pair", None)
                        try:
                            await self._receive(h, data)
                        except Exception:  # noqa: BLE001 - the same message again would fail again; the next comparison repairs it
                            _LOGGER.exception("Message of another household failed")
                        await self._save_now()
                        if hid not in self.data["households"]:
                            return True
                    await mailbox.say(t="ack", s=m["s"])
                elif kind == "ok":
                    h["out"] = [o for o in h["out"] if o[0] != m.get("n")]
                    link.sent.discard(m.get("n"))
                    self._save()
                    if not h["out"]:
                        self._changed()
                elif kind == "err":
                    if m.get("e") == "bad":
                        _LOGGER.warning("The service between the households refused a message")
                        h["out"] = [o for o in h["out"] if o[0] != m.get("n")]
                    # Too fast: again with the next connection
                    elif m.get("e") == "slow":
                        await asyncio.sleep(30)
                        return False
                elif kind == "peer":
                    if link.there or m.get("on"):
                        # Also when it leaves: seen until now
                        h["seen"] = int(time.time())
                    link.there = bool(m.get("on"))
                    if link.there:
                        # Perhaps it was updated and only now understands this
                        self._say_who(h)
                    self._changed()
                elif kind == "gap":
                    self._say_state(h)
                elif kind == "ended":
                    await self._ended(hid, h)
                    return True
        finally:
            sender.cancel()
        return False

    async def _deliver(self, h: dict[str, Any], link: Link, mailbox: Mailbox, cipher: Cipher) -> None:
        with suppress(aiohttp.ClientError, ConnectionError):
            while True:
                await link.news.wait()
                link.news.clear()
                for n, message in list(h["out"]):
                    if n not in link.sent:
                        link.sent.add(n)
                        await mailbox.say(t="put", n=n, d=cipher.seal(message))

    async def _ended(self, hid: str, h: dict[str, Any]) -> None:
        lists = [(lid, x["name"], self._left_key(x)) for lid, x in h["lists"].items() if x["state"] == "on"]
        told = [(await self._forget(h, lid), lid, name, key) for lid, name, key in lists]
        self.data["households"].pop(hid, None)
        self._links.pop(hid, None)
        self._save()
        self._changed()
        for people, lid, name, key in told:
            await self._tell(people, key, h, lid, name)

    # Messages

    async def _receive(self, h: dict[str, Any], m: dict[str, Any]) -> None:
        kind, lid = m.get("t"), m.get("l")
        if kind == "hello":
            self._introduce(h, m)
        elif kind == "state":
            await self._compare(h, m)
        elif not isinstance(lid, str) or not GID.match(lid):
            return
        elif kind == "offer":
            if self._add_offer(h, m, lid):
                self._changed()
                await self._tell(self._offered_to(h["offers"][lid]) or self.persons(), "household_offer", h, lid, h["offers"][lid]["name"], m.get("by"), f"/{PANEL_URL}?einladung={lid}")
        elif kind == "accept":
            await self._accepted(h, lid, m.get("by"))
        elif kind == "leave":
            h["offers"].pop(lid, None)
            await self._left(h, lid, m.get("by"))
            self._changed()
        elif kind == "who" and lid in h["lists"]:
            h["lists"][lid]["who"] = _first_names(m.get("p"))
            h["colors"] = {**h.get("colors", {}), **_colors(m.get("c"), h["lists"][lid]["who"])}
            self._changed()
        elif kind == "tasks" and h["lists"].get(lid, {}).get("state") == "on":
            await self._take(h, lid, m)

    async def _left(self, h: dict[str, Any], lid: str, by: Any = "") -> None:
        """The other household declined a list or does not share it any more."""
        if not (x := h["lists"].get(lid)):
            return
        if x["state"] == "on":
            await self._tell(await self._forget(h, lid), self._left_key(x), h, lid, x["name"], by)
            return
        del h["lists"][lid]
        await self._tell([x["from"]["person"]], "household_declined", h, lid, x["name"], by)
        if not h["lists"] and not h["offers"]:
            # It only came for this list
            hid = next(k for k, v in self.data["households"].items() if v is h)
            del self.data["households"][hid]
            self._links.pop(hid, None)
            self.hass.async_create_task(self._end_mailbox(hid, h["token"]))

    async def _accepted(self, h: dict[str, Any], lid: str, by: Any = "") -> None:
        """The other household takes the list: now it becomes a shared one here, if it was not, and goes over."""
        x = h["lists"].get(lid)
        if not x or x["state"] != "asked":
            return
        offer = x["from"]
        try:
            if offer["shared"]:
                async with self._reminder_lock:
                    _, target = self._both_lists(offer["person"])
                    items = await self._items(target)
                    names = _names(items)
                    entry = next((e for e in names if isinstance(e, dict) and e.get("n") == offer["list"]), None)
                    if not entry or entry.get("h") in self._shared_ids():
                        raise _error("list_missing")
                    entry["h"] = lid
                    await self._write_names(target, items, names)
            else:
                await self._share(offer["person"], offer["list"], {"n": offer["name"], "p": [offer["person"]], "h": lid})
        except ServiceValidationError:
            # Deleted or renamed since it was offered
            del h["lists"][lid]
            self._send(h, {"t": "leave", "l": lid})
            return
        x["state"] = "on"
        x["fresh"] = 1
        x["who"] = _first_names([by])
        x.pop("from")
        self._changed()
        await self.async_sync_lists(h)
        await self._tell([offer["person"]], "household_accepted", h, lid, offer["name"], by)

    @callback
    def _say_state(self, h: dict[str, Any], answer: bool = False) -> None:
        h["out"] = [o for o in h["out"] if o[1]["t"] != "state"]
        self._send(h, {"t": "state", "v": 1, "can": ABILITIES, "a": int(answer), "now": self._now(), "l": {lid: self._digest(h, x) for lid, x in h["lists"].items() if x["state"] == "on"}})

    @staticmethod
    def _digest(h: dict[str, Any], x: dict[str, Any]) -> str:
        # Deleted ones are forgotten at different times, so only what is there counts. Older versions count them
        if "shop" in x:
            return digest(x["tasks"], {}, SHOP)
        fields = {k: v for k, v in FIELDS.items() if k not in NEEDS or NEEDS[k] in h.get("can", [])}
        return digest(x["tasks"], {} if "trim" in h.get("can", []) else x["gone"], fields)

    @callback
    def _mend_clock(self, h: dict[str, Any], theirs: Any) -> None:
        """This household's clock was far ahead once: the other one does not take stamps from the future, and each new
        one is later than the last. Now that both clocks agree that it is earlier, these changes were made now."""
        if not isinstance(theirs, int) or isinstance(theirs, bool):
            return
        now = max(self._now(), theirs)
        for x in h["lists"].values():
            if x["last"] <= now + MAX_AHEAD:
                continue
            stamp = [now, h["role"]]
            for rec in x["tasks"].values():
                for value in rec.values():
                    if value[1][0] > now + MAX_AHEAD:
                        value[1] = list(stamp)
            for gid, t in x["gone"].items():
                if t[0] > now + MAX_AHEAD:
                    x["gone"][gid] = list(stamp)
            x["last"] = max([now, *(v[1][0] for rec in x["tasks"].values() for v in rec.values()), *(t[0] for t in x["gone"].values())])

    @callback
    def _say_who(self, h: dict[str, Any], lid: str = "") -> None:
        """Who has a list (or each of them) in this household: the cards of the other one name these people."""
        for k, x in h["lists"].items():
            if x["state"] == "on" and "told" in x and lid in ("", k):
                h["out"] = [o for o in h["out"] if (o[1]["t"], o[1].get("l")) != ("who", k)]
                colors = {self.first_name(p): c for p, c in self.colors().items()}
                self._send(h, {"t": "who", "l": k, "p": x["told"], "c": {n: colors[n] for n in x["told"] if n in colors}})

    async def _compare(self, h: dict[str, Any], m: dict[str, Any]) -> None:
        """What the other household has, as one number per list. Where it differs, send everything."""
        theirs = m.get("l")
        if not isinstance(theirs, dict):
            return
        h["seen"] = int(time.time())
        h["can"] = _abilities(m)
        self._mend_clock(h, m.get("now"))
        for lid in theirs:
            if h["lists"].get(lid, {}).get("state") == "asked":
                await self._accepted(h, lid)
            elif lid not in h["lists"]:
                self._send(h, {"t": "leave", "l": lid})
        await self.async_sync_lists(h)
        differs = []
        for lid, x in list(h["lists"].items()):
            if x["state"] != "on":
                continue
            if lid not in theirs:
                if x.get("met"):
                    await self._left(h, lid)
                continue
            x["met"] = 1
            if theirs[lid] != self._digest(h, x):
                differs.append((lid, {g: {f: list(v) for f, v in r.items()} for g, r in x["tasks"].items()}, dict(x["gone"])))
        self._send_found(h, differs)
        if differs and not m.get("a"):
            self._say_state(h, answer=True)

    @callback
    def _send_found(self, h: dict[str, Any], found: list[tuple[str, dict[str, Any], dict[str, Any]]]) -> None:
        """What was deleted goes first, in all lists: versions before 0.26.1 look for a task in every list, and one that
        moved from one shared list to another would be deleted in the new one."""
        for lid, _, gone in found:
            self._send_tasks(h, lid, {}, gone)
        for lid, tasks, _ in found:
            self._send_tasks(h, lid, tasks, {})

    @callback
    def _send_tasks(self, h: dict[str, Any], lid: str, tasks: dict[str, Any], gone: dict[str, Any]) -> None:
        """In parts, as a message has a limit."""
        part: dict[str, Any] = {}
        size = 0

        def send() -> None:
            # Who changed it, for the log over there (history.py)
            who = {g: w for g, f in part.items() if (w := {n: a for n, a in self._authors.get(g, {}).items() if n in f})}
            self._send(h, {"t": "tasks", "l": lid, "x": part, "g": {}, **({"w": who} if who else {})})

        for gid, fields in tasks.items():
            for name, value in fields.items():
                length = len(json.dumps(value, ensure_ascii=False).encode())
                if length > MAX_MESSAGE * 0.7:
                    value = value[:2]  # both values of a very long note: the new one is enough
                if part and size + length > CHUNK:
                    send()
                    part, size = {}, 0
                part.setdefault(gid, {})[name] = value
                size += length + 30
        if part:
            send()
        deleted = list(gone.items())
        for i in range(0, len(deleted), CHUNK_GONE):
            self._send(h, {"t": "tasks", "l": lid, "x": {}, "g": dict(deleted[i : i + CHUNK_GONE])})

    # The lists

    @staticmethod
    def _now() -> int:
        return int(time.time() * 1000)

    def _stamp(self, h: dict[str, Any], x: dict[str, Any]) -> list[Any]:
        """Later than everything known of this list, even if a clock is slow."""
        x["last"] = max(self._now(), x["last"] + 1)
        return [x["last"], h["role"]]

    def _synced(self) -> set[str | None]:
        """To-do lists that are compared as soon as someone writes to them."""
        return {self.list_id("shared")}

    @callback
    def _todo_call_filter(self, data: Any) -> bool:
        if data["domain"] != "todo" or data["service"] == "get_items" or not self.data["households"]:
            return False
        eid = data["service_data"].get("entity_id")
        return not self._synced().isdisjoint(eid if isinstance(eid, list) else [eid])

    @callback
    def _on_todo_call(self, _event: Event) -> None:
        """Someone (or this part) writes to the shared list: compare it once it is quiet."""
        if self._settle:
            self._settle()
        self._settle = async_call_later(self.hass, SETTLE, self._settled)

    async def _settled(self, _now: Any) -> None:
        self._settle = None
        await self.async_sync_all()

    async def async_sync_all(self) -> None:
        for h in list(self.data["households"].values()):
            await self.async_sync_lists(h)

    async def async_sync_lists(self, h: dict[str, Any]) -> None:
        """Compare the shared to-do list with what the two households last agreed on, both ways."""
        if not self._ready or not any(x["state"] == "on" for x in h["lists"].values()):
            return
        async with self._sync_lock, self._reminder_lock:
            items = await self._shared_items() if any(x["state"] == "on" and "shop" not in x for x in h["lists"].values()) else None
            self._found, self._authors = [], {}
            try:
                for lid in list(h["lists"]):
                    if h["lists"][lid]["state"] == "on":
                        await self._sync_list(h, lid, items)
            finally:
                if self._found:
                    self._send_found(h, self._found)
                    self._authors = {}
                    self._save()

    async def _sync_list(self, h: dict[str, Any], lid: str, items: list[Item] | None) -> None:
        if items is None:
            return
        await self._look(h, lid, items)
        if h["lists"].get(lid, {}).get("apply"):
            await self._write(h, lid)

    async def _shared_items(self) -> list[Item] | None:
        """The shared to-do list, None if it cannot be read (an empty answer must not look like deleted tasks)."""
        eid = self.list_id("shared")
        if not eid or not self.is_whole(eid):
            return None
        try:
            items = await self._items(eid)
        except Exception:  # noqa: BLE001 - next time
            return None
        return items if _marker(items) else None

    def _shared_ids(self) -> set[str]:
        return {lid for h in self.data["households"].values() for lid in h["lists"]}

    async def async_drop_marks(self) -> None:
        """Marks of connections this household does not know (any more), because its storage was deleted or the list could
        not be reached when sharing ended. They would keep the list from being shared again."""
        async with self._sync_lock, self._reminder_lock:
            names, known = _names(items := await self._shared_items() or []), self._shared_ids()
            if any(isinstance(e, dict) and e.get("h", "") not in {"", *known} for e in names):
                await self._write_names(self.list_id("shared"), items, [
                    {k: v for k, v in e.items() if k != "h"} if isinstance(e, dict) and e.get("h") not in known else e for e in names
                ])

    async def async_end_orphans(self) -> None:
        """Lists nobody here takes part in any more: nobody would see what the other household still sends. Both keep them.
        Only at night, so that someone removed by mistake can come back until then."""
        scope = set(self.persons())
        if not scope:
            return
        alone = {
            e["h"] for e in _shared_entries(await self._shared_items() or [])
            if e.get("h") and isinstance(e.get("p"), list) and e["p"] and not scope & set(e["p"])
        }
        for h in self.data["households"].values():
            for lid in [k for k, x in h["lists"].items() if k in alone and x["state"] == "on"]:
                await self._forget(h, lid)
                self._send(h, {"t": "leave", "l": lid})
        if alone:
            self._save()
            self._changed()

    @callback
    def _list_back(self, eid: str) -> None:
        """The list was lost, and its copy may lack the last changes: what both households agreed on counts."""
        for h in self.data["households"].values():
            for x in h["lists"].values():
                if x["state"] == "on" and eid == self._list_of_share(x):
                    x["apply"] = {**{g: [] for g in x["gone"]}, **{g: list(rec) for g, rec in x["tasks"].items()}}

    def _list_of_share(self, _x: dict[str, Any]) -> str | None:
        """The to-do list here that holds what is shared."""
        return self.list_id("shared")

    async def _look(self, h: dict[str, Any], lid: str, items: list[Item]) -> None:
        """Changes made here since the last time: into the record and to the other household."""
        x = h["lists"][lid]
        entries = _shared_entries(items)
        entry = next((e for e in entries if e.get("h") == lid), None)
        if not entry and (entry := next((e for e in entries if e.get("n") == x["name"] and not e.get("h")), None)):
            # Something wrote the names without the mark
            entry["h"] = lid
            fresh = await self._items(self.list_id("shared"))
            await self._write_names(self.list_id("shared"), fresh, [{**e, "h": lid} if isinstance(e, dict) and e.get("n") == x["name"] else e for e in _names(fresh)])
        if not entry:
            if any(_list_of(i) == x["name"] for i in _tasks(items)):
                return  # names are being written, or an old copy of them came back
            # Deleted here, or made a person's own list: the other household keeps it
            del h["lists"][lid]
            self._send(h, {"t": "leave", "l": lid})
            self._save()
            return
        who = [self.first_name(p) for p in entry.get("p") or [] if p in self.persons()]
        if x.get("told") != who:
            x["told"] = who
            self._say_who(h, lid)
            self._save()
        # While a list is renamed, tasks still have the old name for a moment
        names = {entry["n"], x["name"]} - {e.get("n") for e in entries if e is not entry}
        mine = [i for i in _tasks(items) if _list_of(i) in names]
        if not any(_list_of(i) == x["name"] for i in mine) or x["name"] == entry["n"]:
            x["name"] = entry["n"]
        eid = self.list_id("shared")
        by_gid: dict[str, Item] = {}
        # Just accepted over there. If the list was shared before, that household may have kept a copy with the old ids,
        # and versions before 0.29.0 would take it for this list (_write)
        fresh = x.pop("fresh", 0)
        for i in mine:
            m = read_meta(i.get("description")) or {}
            gid = m.get("g")
            if fresh or not isinstance(gid, str) or not GID.match(gid) or gid in by_gid or (gid in x["gone"] and gid not in x["apply"]):
                gid = m["g"] = secrets.token_hex(8)
                await self._todo("update_item", eid, item=i["uid"], description=write_meta(m))
                i["description"] = write_meta(m)
            by_gid[gid] = i
        gids = {i["uid"]: g for g, i in by_gid.items()}
        news: dict[str, Any] = {}
        for gid, i in by_gid.items():
            if gid in x["gone"]:
                continue
            rec: Record = x["tasks"].setdefault(gid, {})
            known = bool(rec)
            for name, value in self._shared_part(i, gids, h["role"]).items():
                have = rec.get(name)
                if name in NEEDS and not have and not value:
                    continue  # as good as nothing, and older records do not have it
                if name == "wait" and have and sorted(g for g in have[0] if g in by_gid) == value:
                    continue  # the others are still on their way
                if (have and have[0] == value) or name in x["apply"].get(gid, []) or not FIELDS[name](value):
                    continue
                rec[name] = [value, self._stamp(h, x)]
                news.setdefault(gid, {})[name] = [*rec[name], have[0]] if have else list(rec[name])
                if known and (last := self.last_change(i["uid"], name)) and (by := self._name_out(last[0]) if not last[0].startswith("u.") else ""):
                    self._authors.setdefault(gid, {})[name] = [by, last[1]]
        gone = {}
        for gid in [g for g in x["tasks"] if g not in by_gid and g not in x["apply"]]:
            del x["tasks"][gid]
            gone[gid] = x["gone"][gid] = self._stamp(h, x)
        if news or gone:
            self._found.append((lid, news, gone))
        if "trim" in h.get("can", []):
            old = self._now() - KEEP_DELETED
            for gid in [g for g, t in x["gone"].items() if t[0] < old and g not in x["apply"]]:
                del x["gone"][gid]

    def _shared_part(self, item: Item, gids: dict[str, str], role: str) -> dict[str, Any]:
        """The fields of merge.FIELDS of an item."""
        m = read_meta(item.get("description")) or {}
        done = item.get("status") == "completed"
        status = m.get("s") if m.get("s") in ("Offen", "In Arbeit", "Warten") else "Offen"
        eid = self.list_id("shared")
        refs = [str(r).split("|", 1) for r in m.get("nach") or []]
        return {
            "title": (item.get("summary") or "")[:MAX_TITLE].rstrip(),
            "done": [1, "Erledigt", self._name_out(m.get("x")), str(m.get("xt") or "")] if done else [0, status, "", ""],
            "due": str(m.get("d") or "")[:10],
            "steps": [[str(s[0]), 1 if s[1] else 0] for s in m.get("sub") or [] if isinstance(s, list) and len(s) > 1],
            "note": str(m.get("no") or ""),
            "wait": sorted({gids[r[1]] for r in refs if len(r) == 2 and r[0] == eid and r[1] in gids}),
            "made": [self._name_out(m.get("cp")), str(m.get("c") or "")],
            "files": min(len(m.get("f") or []) + int(m.get("fh") or 0), 1000),
            # A task that is done has handed it on to the next one
            "repeat": [rr, str(m.get("rd") or "")[:10]] if not done and (rr := rhythm(m.get("rr"))) else [],
            "prio": pr if (pr := m.get("pr")) in PRIORITIES else 0,
            "for": [*who, *(self._side_out(m.get("pv"), role) or ["", ""])] if (who := self._side_out(m.get("p"), role)) else [],
        }

    def _side_out(self, person: Any, role: str) -> list[str]:
        """[first name, household of that person] or []. Both households know someone by the same name."""
        person = str(person or "")
        if person.startswith("h."):
            return [person[2:], "b" if role == "a" else "a"] if person[2:] else []
        name = self._plain(self.first_name(person)) if person.startswith("person.") else ""
        return [name, role] if name else []

    def _side_in(self, h: dict[str, Any], name: str, side: str) -> str:
        """The other way round. Someone who does not take part here any more is nobody: then nobody has the task."""
        if side == h["role"]:
            return next((p for p in self.persons() if self._plain(self.first_name(p)) == name), "")
        return f"h.{name}" if side and (name := self._plain(name)) else ""

    @staticmethod
    def _plain(name: str) -> str:
        return _short(name.replace(".", " "))

    def _name_out(self, person: Any) -> str:
        """Who did it, as the other household sees it: a first name, no entity."""
        person = str(person or "")
        if person == DONE_BY_HA or not person:
            return person
        if person.startswith("person."):
            return self.first_name(person)[:60]
        return person.split(".", 1)[-1][:60]

    def _name_in(self, h: dict[str, Any], name: str, side: str) -> str:
        """The other way round. "h." marks people of the other household (they have no person here)."""
        if not name or name == DONE_BY_HA:
            return name
        if side == h["role"]:
            own = next((p for p in self.persons() if self.first_name(p) == name), None)
            if own:
                return own
        return f"h.{_short(name).replace('.', ' ')}"

    async def _take(self, h: dict[str, Any], lid: str, m: dict[str, Any]) -> None:
        """Changes of the other household: into the record, then into the list."""
        # First what was changed here meanwhile, so that it takes part
        await self.async_sync_lists(h)
        x = h["lists"].get(lid)
        if not x or x["state"] != "on":
            return
        now = self._now()
        tasks, gone = m.get("x"), m.get("g")
        h["seen"] = int(time.time())
        again: dict[str, Any] = {}
        for gid, t in (gone.items() if isinstance(gone, dict) else ()):
            if GID.match(gid) and stamp_ok(t, now) and gid not in x["gone"]:
                x["gone"][gid] = t
                x["last"] = max(x["last"], t[0])
                if x["tasks"].pop(gid, None) is not None:
                    x["apply"][gid] = []
        for gid, fields in (tasks.items() if isinstance(tasks, dict) else ()):
            # Deleting wins: the task was finished with on one side
            if not GID.match(gid) or gid in x["gone"] or not isinstance(fields, dict) or (gid not in x["tasks"] and len(x["tasks"]) >= MAX_TASKS):
                continue
            rec = x["tasks"].get(gid, {})
            changed, joined = merge(rec, fields, now, SHOP if "shop" in x else FIELDS)
            if not rec:
                continue
            if gid not in x["tasks"]:
                # Those that wait for the new one can say so now
                for g, other_rec in x["tasks"].items():
                    if gid in other_rec.get("wait", [[]])[0]:
                        x["apply"][g] = sorted({*x["apply"].get(g, []), "wait"})
            x["tasks"][gid] = rec
            x["last"] = max([x["last"], *(v[1][0] for v in rec.values())])
            if changed:
                self._note_authors(x, gid, changed, m.get("w") if "shop" not in x else None)
                x["apply"][gid] = sorted({*x["apply"].get(gid, []), *changed})
            if joined and h["role"] == INVITER:
                for name in joined:
                    rec[name] = [rec[name][0], self._stamp(h, x)]
                    again.setdefault(gid, {})[name] = list(rec[name])
        if again:
            self._send_tasks(h, lid, again, {})
        await self.async_sync_lists(h)

    @staticmethod
    def _note_authors(x: dict[str, Any], gid: str, changed: list[str], who: Any) -> None:
        """Who changed what over there, until it is written to the list here. Versions before 0.31 do not say."""
        said = who.get(gid) if isinstance(who, dict) else None
        for name in changed if isinstance(said, dict) else ():
            by = said.get(name)
            if isinstance(by, list) and len(by) == 2 and all(isinstance(v, str) and len(v) <= 100 for v in by):
                x.setdefault("by", {}).setdefault(gid, {})[name] = by

    def _who_changed(self, h: dict[str, Any], x: dict[str, Any], gid: str, rec: Record, fields: list[str]) -> dict[str, tuple[str, str]]:
        """For the log here (history.py). A field this household changed last is only being written again: no entry."""
        out = {}
        for name in fields:
            if name not in rec or name not in FIELD_ACTIONS or rec[name][1][1] == h["role"]:
                continue
            value, stamp = rec[name]
            by, at = x.get("by", {}).get(gid, {}).get(name) or ["", ""]
            if name == "done" and value[0]:
                by, at = by or value[2], at or value[3]
            who = self._name_in(h, by, stamp[1]) if by else f"h.{self._plain(h['name'])}"
            when = self.log_time(at or datetime.fromtimestamp(stamp[0] / 1000, UTC).isoformat())
            out.update(dict.fromkeys(FIELD_ACTIONS[name], (who, when)))
        return out

    async def _write(self, h: dict[str, Any], lid: str) -> None:
        """Bring the to-do list to the record, for the tasks in "apply". What fails stays there for the next time."""
        x, eid = h["lists"][lid], self.list_id("shared")
        there = await self._items(eid)
        # A task that moved to another shared list has the same id there. So has the copy in a list that was kept when
        # sharing it ended, if the same list is shared again
        others = {e.get("n") for e in _shared_entries(there) if e.get("h") != lid}
        items = {m["g"]: i for i in _tasks(there) if (m := read_meta(i.get("description")) or {}).get("g") and _list_of(i) not in others}
        dates = bool(int(self.hass.states.get(eid).attributes.get("supported_features") or 0) & FEATURE_DUE_DATE)
        # New ones first, so that others can wait for them
        for gid in sorted(x["apply"], key=lambda g: g in items):
            rec, item = x["tasks"].get(gid), items.get(gid)
            try:
                if rec is None:
                    if item:
                        self._keep(gid, read_meta(item["description"]) or {})
                        await self._remove(eid, [item["uid"]])
                elif not item:
                    if "title" not in rec:
                        continue  # the rest of it is still on its way
                    block = write_meta({"l": x["name"], "s": "Offen", "sub": [], "g": gid, **self._kept.get(gid, {})})
                    made = rec.get("made") or [["", ""], ["", ""]]
                    who = self._name_in(h, made[0][0], made[1][1]) or f"h.{self._plain(h['name'])}"
                    uid = await self._add(eid, rec["title"][0], block, who=who)
                    self._kept.pop(gid, None)
                    items[gid] = {"uid": uid, "summary": rec["title"][0], "status": "needs_action", "description": block}
                    await self._write_task(h, eid, items[gid], rec, list(rec), items, dates, None)
                else:
                    await self._write_task(h, eid, item, rec, x["apply"][gid], items, dates, self._who_changed(h, x, gid, rec, x["apply"][gid]))
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Could not write a task of another household", exc_info=True)
                continue
            del x["apply"][gid]
            x.get("by", {}).pop(gid, None)
        self._save()

    @callback
    def _keep(self, gid: str, m: dict[str, Any]) -> None:
        """The other household may have moved the task to another list, which then comes as a new one."""
        if own := {k: m[k] for k in LOCAL if m.get(k)}:
            self._kept[gid] = own
            if len(self._kept) > MAX_KEPT:
                del self._kept[next(iter(self._kept))]

    async def _write_task(self, h: dict[str, Any], eid: str, item: Item, rec: Record, fields: list[str], items: dict[str, Item], dates: bool, who: Any) -> None:
        m = read_meta(item.get("description")) or {}
        data: dict[str, Any] = {}
        for name in fields:
            if name not in rec:
                continue
            value, stamp = rec[name]
            if name == "title" and value != item.get("summary"):
                data["rename"] = value
            elif name == "done":
                m["s"] = value[1]
                if value[0]:
                    m.update({k: v for k, v in (("x", self._name_in(h, value[2], stamp[1])), ("xt", value[3])) if v})
                else:
                    m.pop("x", None)
                    m.pop("xt", None)
                data["status"] = "completed" if value[0] else "needs_action"
            elif name == "due":
                m["d"] = value
                if dates and value != str(item.get("due") or "")[:10]:
                    m["dn"] = value
                    data["due_date"] = value or None
            elif name == "steps":
                m["sub"] = [list(s) for s in value]
            elif name == "note":
                m["no"] = value
            elif name == "wait":
                own = {i["uid"] for i in items.values()}
                rest = [r for r in m.get("nach") or [] if not (str(r).startswith(f"{eid}|") and str(r).split("|", 1)[1] in own)]
                m["nach"] = rest + [f"{eid}|{items[g]['uid']}" for g in value if g in items]
            elif name == "made":
                m.update({k: v for k, v in (("cp", self._name_in(h, value[0], stamp[1])), ("c", value[1])) if v})
            elif name == "repeat":
                if value:
                    m["rr"] = value[0]
                    m.update({"rd": value[1]} if value[1] else {})
                elif not rec.get("done", [[0]])[0][0]:
                    # Done over there: the rhythm stays here until recurring.py has seen to the next one
                    m.pop("rr", None)
                    m.pop("rd", None)
            elif name == "prio":
                m.pop("pr", None)
                m.update({"pr": value} if value else {})
            elif name == "for":
                m.pop("p", None)
                m.pop("pv", None)
                if value and (person := self._side_in(h, value[0], value[1])):
                    m["p"] = person
                    m.update({k: v for k, v in (("pv", self._side_in(h, value[2], value[3])),) if v})
            elif name == "files":
                m["fh"] = max(0, value - len(m.get("f") or []))
        await self._todo("update_item", eid, who=who, item=item["uid"], description=write_meta(m), **data)
