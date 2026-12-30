"""Lists shared between two households: two real Home Assistants in one test, and a small stand-in for the service
between them (cloud/sync, which has tests of its own)."""

from __future__ import annotations

import asyncio
import base64
from contextlib import asynccontextmanager
from itertools import count
import json
import secrets
import time
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from pytest_homeassistant_custom_component.common import async_test_home_assistant

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.loader import DATA_CUSTOM_COMPONENTS

from custom_components.todo_app import households, merge
from custom_components.todo_app.connection import Mailbox, Refused
from custom_components.todo_app.pairing import Cipher, Exchange, link_code, link_key, new_secret, split_link, token_hash

from .test_integration import add, install, items, meta, prepare
from .test_moving import names, tasks

ANNA, SHARED = "todo.aufgaben_anna", "todo.aufgaben_geteilt"


class Service:
    """What worker.js does, as far as the integration sees it."""

    def __init__(self) -> None:
        self.boxes: dict = {}
        self.down = False
        self.seen: list[str] = []

    async def invite(self, _hass, token, link_token):
        self.check()
        box = secrets.token_hex(16)
        self.boxes[box] = {"a": token_hash(token), "b": token_hash(link_token), "msg": {"a": {}, "b": {}}, "ws": {}, "s": count(1), "ended": None}
        return {"box": box, "until": (time.time() + 86400) * 1000}

    def check(self):
        if self.down:
            raise TimeoutError

    def off(self, down=True):
        self.down = down
        if down:
            for b in self.boxes.values():
                for q in b["ws"].values():
                    q.put_nowait(None)

    @asynccontextmanager
    async def open(self, _hass, box, token):
        self.check()
        if not (b := self.boxes.get(box)):
            raise Refused("not_found")
        role = next((r for r in "ab" if b[r] == token_hash(token)), None)
        if not role:
            raise Refused("forbidden")
        if b["ended"] == role:
            raise Refused("ended")
        other = "b" if role == "a" else "a"
        if role in b["ws"]:
            b["ws"][role].put_nowait(None)
        q = b["ws"][role] = asyncio.Queue()
        tell = lambda r, m: r in b["ws"] and b["ws"][r].put_nowait(m)  # noqa: E731
        q.put_nowait({"t": "peer", "on": int(other in b["ws"])})
        tell(other, {"t": "peer", "on": 1})
        for s, d in b["msg"][role].items():
            q.put_nowait({"t": "msg", "s": s, "d": d})
        if b["ended"]:
            q.put_nowait({"t": "ended"})
            self.boxes.pop(box, None)

        async def say(**m):
            if b["ws"].get(role) is not q:
                raise ConnectionError
            if m["t"] == "put":
                s = next(b["s"])
                self.seen.append(m["d"])
                b["msg"][other][s] = m["d"]
                tell(other, {"t": "msg", "s": s, "d": m["d"]})
                q.put_nowait({"t": "ok", "n": m["n"]})
            elif m["t"] == "ack":
                b["msg"][role].pop(m["s"], None)
            elif m["t"] == "pair" and not b.get("paired"):
                b["paired"], b["b"] = True, m["h"]
            elif m["t"] == "end":
                # Whoever is away hears of it later
                b["ended"] = role
                if other in b["ws"] or not b.get("paired"):
                    tell(other, {"t": "ended"})
                    self.boxes.pop(box, None)

        mailbox = Mailbox(None)
        mailbox.say, mailbox.hear = say, q.get
        try:
            yield mailbox
        finally:
            if b["ws"].get(role) is q:
                del b["ws"][role]
                tell(other, {"t": "peer", "on": 0})


class Home:
    def __init__(self, hass, app, user, pushes) -> None:
        self.hass, self.app, self.user, self.pushes = hass, app, user, pushes

    async def call(self, service, **data):
        s = self.hass.services
        answer = s.supports_response("todo_app", service).value != "none"
        return await s.async_call("todo_app", service, data, blocking=True, return_response=answer, context=Context(user_id=self.user))

    async def tasks(self, name="Garten"):
        return {i["summary"]: i for i in tasks(await items(self.hass, SHARED)) if meta(i)["l"] == name}

    async def update(self, title, **data):
        fields = data.pop("meta", None)
        item = (await self.tasks())[title]
        if fields:
            data["description"] = "⚙ " + json.dumps({**meta(item), **fields})
        await self.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": item["uid"], **data}, blocking=True)

    async def remove(self, title):
        await self.hass.services.async_call("todo", "remove_item", {"entity_id": SHARED, "item": (await self.tasks())[title]["uid"]}, blocking=True)

    def titles(self):
        return [p.data["title"] for p in self.pushes]

    def record(self):
        h = next(iter(self.app.data["households"].values()))
        return next(iter(h["lists"].values()))


async def home(hass, path):
    path.mkdir()
    pushes = await prepare(hass, path)
    app = (await install(hass)).runtime_data
    return Home(hass, app, next(u.id for u in await hass.auth.async_get_users() if u.name == "Anna"), pushes)


@pytest.fixture
async def two(hass: HomeAssistant, tmp_path):
    service = Service()
    with (
        patch.object(households, "async_invite", service.invite), patch.object(households, "async_open", service.open),
        patch.object(households, "SETTLE", 3600), patch.object(households, "RETRY", (0.02,)),
    ):
        async with async_test_home_assistant() as second:
            second.data.pop(DATA_CUSTOM_COMPONENTS)
            second.config.location_name = "Haus am See"
            one = await home(hass, tmp_path / "one")
            two_ = await home(second, tmp_path / "two")
            yield SimpleNamespace(a=one, b=two_, service=service)
            for h in (one, two_):
                h.app.async_stop_households()
            # As the harness does for the first one: unload everything, or timers are left over
            for entry in second.config_entries.async_entries():
                if entry.state is ConfigEntryState.LOADED:
                    await second.config_entries.async_unload(entry.entry_id)
            await second.async_stop(force=True)


async def look(two):
    """What happens shortly after a change and every minute. In these tests only where they say so, so that the order is fixed."""
    for x in (two.a, two.b):
        await x.app.async_sync_all()


async def soon(check) -> None:
    for _ in range(500):
        if check():
            return
        await asyncio.sleep(0.02)
    raise AssertionError("did not happen")


async def settle(two, same=True):
    """Until both have the same, several times in a row."""
    await look(two)
    calm = 0
    for _ in range(300):
        await asyncio.sleep(0.02)
        a, b = two.a.record(), two.b.record()
        quiet = not a["apply"] and not b["apply"] and not any(h["out"] for x in (two.a, two.b) for h in x.app.data["households"].values())
        calm = calm + 1 if quiet and merge.digest(a["tasks"], a["gone"]) == merge.digest(b["tasks"], b["gone"]) else 0
        if calm == 5:
            return
    raise AssertionError("no agreement")


@pytest.fixture
async def shared(two):
    """Anna's own list Garten, taken over by the second household."""
    a, b = two.a, two.b
    await add(a.hass, ANNA, "⚙ Listen", json.dumps(["Haus", "Garten"]))
    await add(a.hass, ANNA, "Hecke", '⚙ {"l":"Garten","d":"2027-03-01","sub":[["Leiter",0],["Schere",0]],"no":"Oben","cp":"person.anna","r":"2027-01-01T09:00:00"}')
    await add(a.hass, ANNA, "Rasen", '⚙ {"l":"Garten"}')
    await add(a.hass, ANNA, "Steuer", '⚙ {"l":"Haus"}')
    link = (await a.call("invite_household", list="Garten"))["link"]
    got = await b.call("open_invitation", link=f"Anna teilt eine Liste mit dir: {link}")
    two.link, two.offer = link, got
    await b.call("answer_offer", household=got["household"], offer=got["offers"][0]["id"], accept=True, persons=["person.ben"])
    await settle_accept(two)
    return two


async def settle_accept(two):
    for _ in range(200):
        await asyncio.sleep(0.02)
        if two.a.record()["state"] == "on" and two.a.record()["tasks"]:
            return await settle(two)
    raise AssertionError("not accepted")


async def test_invite_accept(shared) -> None:
    a, b = shared.a, shared.b
    assert shared.offer["offers"][0] | {"id": ""} == {"id": "", "name": "Garten", "count": 2, "by": "Anna"}
    there = await b.tasks()
    assert set(there) == {"Hecke", "Rasen"} == set(await a.tasks())
    m = meta(there["Hecke"])
    assert (m["d"], m["sub"], m["no"], m["cp"]) == ("2027-03-01", [["Leiter", 0], ["Schere", 0]], "Oben", "h.Anna")
    # Reminders stay at home, and so do the other lists
    assert "r" not in m and "2027-01-01" in str(await a.tasks()) and "Steuer" not in str(await items(b.hass, SHARED))
    assert [e["p"] for e in names(await items(b.hass, SHARED))] == [["person.anna", "person.ben"]]
    assert "FÜ: Anna macht mit" in a.titles()
    attr = a.hass.states.get("sensor.todobear_einkauf").attributes
    assert attr["households"][0]["name"] == "Haus am See" and attr["households"][0]["state"] == "on" and attr["invites"] == []
    # Nothing secret in the state, and the service saw nothing readable
    h = next(iter(a.app.data["households"].values()))
    assert h["key"] not in str(attr) and h["token"] not in str(attr)
    assert "Hecke" not in str(shared.service.seen) and "Garten" not in str(shared.service.seen)


async def test_names_the_people_who_have_the_list(shared) -> None:
    a, b = shared.a, shared.b
    who = lambda h: list(h.hass.states.get("sensor.todobear_einkauf").attributes["households"][0]["who"].values())  # noqa: E731
    await soon(lambda: who(a) == [["Anna", "Ben"]] and who(b) == [["Anna"]])
    # Now only Ben has it there. And the other household, just updated, asks for nothing and still learns it
    marker = next(i for i in await items(b.hass, SHARED) if i["summary"] == "⚙ Listen")
    entry = {**names([marker])[0], "p": ["person.ben"]}
    await b.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": marker["uid"], "description": json.dumps([entry])}, blocking=True)
    await look(shared)
    await soon(lambda: who(a) == [["Ben"]])
    a.record().pop("who")
    shared.service.off()
    shared.service.off(False)
    await soon(lambda: who(a) == [["Ben"]])


async def test_profile_colors_reach_the_other_household(shared) -> None:
    a, b = shared.a, shared.b
    colors = lambda h: h.hass.states.get("sensor.todobear_einkauf").attributes["households"][0]["colors"]  # noqa: E731
    await soon(lambda: colors(a) == {"Anna": "pink", "Ben": "green"} and colors(b) == {"Anna": "pink"})
    b.app.set_color(b.user, "teal")
    await soon(lambda: colors(a) == {"Anna": "teal", "Ben": "green"})
    # An older version there names no colors, and nonsense is left out
    h = next(iter(a.app.data["households"].values()))
    lid = next(iter(h["lists"]))
    await a.app._receive(h, {"t": "who", "l": lid, "p": ["Anna"]})
    await a.app._receive(h, {"t": "who", "l": lid, "p": ["Anna", "Ben"], "c": {"Anna": "url(x)", "Ben": ["red"], "Eve": "red"}})
    assert colors(a) == {"Anna": "teal", "Ben": "green"}


async def test_link_works_once(shared) -> None:
    b = shared.b
    b.app.async_stop_households()
    b.app.data["households"].clear()
    with pytest.raises(ServiceValidationError, match="invitation_invalid|not valid"):
        await b.call("open_invitation", link=shared.link)


async def test_changes_both_ways(shared) -> None:
    a, b = shared.a, shared.b
    await b.update("Hecke", status="completed", meta={"s": "Erledigt", "x": "person.ben", "xt": "2026-12-23T10:00:00"})
    await b.update("Rasen", rename="Rasen mähen", due_date="2027-04-01", meta={"d": "2027-04-01", "dn": "2027-04-01"})
    await add(b.hass, SHARED, "Beet", '⚙ {"l":"Garten","cp":"person.ben"}')
    await settle(shared)
    there = await a.tasks()
    assert there["Hecke"]["status"] == "completed" and meta(there["Hecke"])["x"] == "h.Ben" and meta(there["Hecke"])["r"]
    assert there["Rasen mähen"]["due"] == "2027-04-01" and meta(there["Beet"])["cp"] == "h.Ben"
    await a.update("Hecke", status="needs_action", meta={"s": "Offen"})
    await a.remove("Beet")
    await settle(shared)
    there = await b.tasks()
    assert set(there) == {"Hecke", "Rasen mähen"} and there["Hecke"]["status"] == "needs_action" and "x" not in meta(there["Hecke"])


async def test_priority_both_ways(shared) -> None:
    a, b = shared.a, shared.b
    for home, value in ((a, 1), (b, 3), (a, None)):
        await home.update("Rasen", meta={"pr": value})
        await settle(shared)
        assert [meta((await h.tasks())["Rasen"]).get("pr") for h in (a, b)] == [value] * 2
    # Not a priority, for example from a file edited by hand
    await a.update("Rasen", meta={"pr": [2]})
    await settle(shared)
    assert "pr" not in meta((await b.tasks())["Rasen"])


async def test_nobody_left_on_the_list(shared) -> None:
    """Everyone who had it here is gone: the sharing ends at night, both keep the tasks."""
    a, b = shared.a, shared.b
    await b.app.async_end_orphans()
    assert b.record()["state"] == "on"
    with patch.object(b.app, "persons", return_value=["person.gast"]):
        await b.app.async_end_orphans()
    for _ in range(200):
        await asyncio.sleep(0.02)
        if not any(h["lists"] for h in a.app.data["households"].values()):
            break
    for home in (a, b):
        assert not any(h["lists"] for h in home.app.data["households"].values())
        assert {"Hecke", "Rasen"} <= set(await home.tasks())


async def test_change_is_noticed_at_once(shared) -> None:
    """Without the look every minute."""
    with patch.object(households, "SETTLE", 0.3):
        await shared.a.update("Hecke", rename="Hecke neu")
        for _ in range(500):
            await asyncio.sleep(0.02)
            if "Hecke neu" in await shared.b.tasks():
                return
    raise AssertionError("not noticed")


async def test_dependency(shared) -> None:
    a, b = shared.a, shared.b
    await a.update("Hecke", meta={"nach": [f"{SHARED}|{(await a.tasks())['Rasen']['uid']}", f"{ANNA}|x"]})
    await settle(shared)
    assert meta((await b.tasks())["Hecke"])["nach"] == [f"{SHARED}|{(await b.tasks())['Rasen']['uid']}"]
    assert len(meta((await a.tasks())["Hecke"])["nach"]) == 2


async def test_apart_then_together(shared) -> None:
    """Both change things while the service is down."""
    a, b, service = shared.a, shared.b, shared.service
    service.off()
    await a.update("Hecke", meta={"sub": [["Leiter", 1], ["Schere", 0]], "no": "Oben\nA"})
    await b.update("Hecke", rename="Hecke schneiden", meta={"sub": [["Leiter", 0], ["Schere", 1], ["Sack", 0]], "no": "Oben\nB"})
    await a.remove("Rasen")
    await b.update("Rasen", meta={"no": "zu spät"})
    await add(a.hass, SHARED, "Neu A", '⚙ {"l":"Garten"}')
    await add(b.hass, SHARED, "Neu B", '⚙ {"l":"Garten"}')
    await look(shared)
    service.off(False)
    await settle(shared)
    one, two_ = await a.tasks(), await b.tasks()
    assert set(one) == set(two_) == {"Hecke schneiden", "Neu A", "Neu B"}
    for there in (one, two_):
        m = meta(there["Hecke schneiden"])
        assert m["sub"] == [["Leiter", 1], ["Schere", 1], ["Sack", 0]]
        assert m["no"] == "Oben\nA\nB"
    assert len(await items(a.hass, SHARED)) == len(await items(b.hass, SHARED)) == 4


async def test_old_backup_takes_the_current_state(shared) -> None:
    a, b = shared.a, shared.b
    before = json.loads(json.dumps(b.app.data["households"]))
    old = await items(b.hass, SHARED)
    await a.update("Hecke", rename="Hecke neu")
    await a.remove("Rasen")
    await settle(shared)
    b.app.async_stop_households()
    for i in tasks(await items(b.hass, SHARED)):
        await b.hass.services.async_call("todo", "remove_item", {"entity_id": SHARED, "item": i["uid"]}, blocking=True)
    for i in tasks(old):
        await add(b.hass, SHARED, i["summary"], i["description"])
    b.app.data["households"] = before
    b.app._links = {}
    b.app.async_start_households()
    await settle(shared)
    assert set(await a.tasks()) == set(await b.tasks()) == {"Hecke neu"}


async def test_unavailable_list_is_not_deleted(shared) -> None:
    a, b = shared.a, shared.b
    state = b.hass.states.get(SHARED)
    b.hass.states.async_set(SHARED, "unavailable")
    await a.update("Rasen", rename="Rasen neu")
    await look(shared)
    await asyncio.sleep(0.3)
    assert set(await a.tasks()) == {"Hecke", "Rasen neu"}
    b.hass.states.async_set(SHARED, state.state, state.attributes)
    await b.app.async_sync_all()
    await settle(shared)
    assert set(await b.tasks()) == {"Hecke", "Rasen neu"}


async def test_rename_and_lost_mark(shared) -> None:
    """Each household names the list as it likes; names written without the mark get it back."""
    a, b = shared.a, shared.b
    lst = await items(b.hass, SHARED)
    marker = next(i for i in lst if i["summary"] == "⚙ Listen")
    entry = names(lst)[0]
    for i in tasks(lst):
        await b.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": i["uid"], "description": "⚙ " + json.dumps({**meta(i), "l": "Oma"})}, blocking=True)
    await b.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": marker["uid"], "description": json.dumps([{**entry, "n": "Oma"}])}, blocking=True)
    await look(shared)
    await b.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": marker["uid"], "description": json.dumps([{"n": "Oma", "p": entry["p"]}])}, blocking=True)
    await a.update("Rasen", rename="Rasen neu")
    await settle(shared)
    assert set(await a.tasks()) == set(await b.tasks("Oma")) == {"Hecke", "Rasen neu"}
    assert names(await items(b.hass, SHARED))[0]["h"] == entry["h"]


async def test_leaving_keeps_both_copies(shared) -> None:
    a, b = shared.a, shared.b
    await b.call("leave_household_list", list="Garten")
    await soon(lambda: "FÜ: Nicht mehr geteilt" in a.titles())
    for h in (a, b):
        assert set(await h.tasks()) == {"Hecke", "Rasen"} and all("h" not in e for e in names(await items(h.hass, SHARED)))
    await a.remove("Rasen")
    await look(shared)
    await asyncio.sleep(0.2)
    assert "Rasen" in await b.tasks()


async def test_deleted_list_stays_at_the_other(shared) -> None:
    """The app takes the name out first, then the tasks. A look in between must not pass on that they are gone."""
    a, b = shared.a, shared.b
    marker = next(i for i in await items(a.hass, SHARED) if i["summary"] == "⚙ Listen")
    await a.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": marker["uid"], "description": "[]"}, blocking=True)
    await a.app.async_sync_all()
    for title in ("Hecke", "Rasen"):
        await a.remove(title)
        await a.app.async_sync_all()
    assert not next(iter(a.app.data["households"].values()))["lists"]
    await soon(lambda: not next(iter(b.app.data["households"].values()))["lists"])
    assert set(await b.tasks()) == {"Hecke", "Rasen"}


async def test_second_list_from_the_other_side(shared) -> None:
    a, b = shared.a, shared.b
    await add(b.hass, ANNA, "Kuchen", '⚙ {"l":"Fest"}')
    await add(b.hass, ANNA, "⚙ Listen", json.dumps(["Fest"]))
    hid = shared.offer["household"]
    await b.call("offer_list", household=hid, list="Fest")
    await soon(lambda: "FÜ: Liste von Anna" in a.titles())
    offer = a.hass.states.get("sensor.todobear_einkauf").attributes["households"][0]["offers"][0]
    assert a.pushes[-1].data["data"]["url"].endswith(f"?einladung={offer['id']}")
    await a.call("answer_offer", household=hid, offer=offer["id"], accept=True)
    for _ in range(500):
        await asyncio.sleep(0.02)
        if await a.tasks("Fest"):
            break
    assert set(await a.tasks("Fest")) == {"Kuchen"} == set(await b.tasks("Fest"))


async def test_declined(two) -> None:
    a, b = two.a, two.b
    await add(a.hass, ANNA, "⚙ Listen", json.dumps(["Garten"]))
    link = (await a.call("invite_household", list="Garten"))["link"]
    with pytest.raises(ServiceValidationError):
        await a.call("open_invitation", link=link)
    got = await b.call("open_invitation", link=link)
    await b.call("answer_offer", household=got["household"], offer=got["offers"][0]["id"], accept=False)
    await soon(lambda: not a.app.data["households"] and not b.app.data["households"] and not two.service.boxes)
    assert "FÜ: Anna lehnt ab" in a.titles()
    assert not a.app.data["households"] and not b.app.data["households"] and not two.service.boxes


async def test_withdrawn_and_replaced(two) -> None:
    a, b = two.a, two.b
    await add(a.hass, ANNA, "⚙ Listen", json.dumps(["Garten"]))
    first = await a.call("invite_household", list="Garten")
    second = await a.call("invite_household", list="Garten")
    await a.call("cancel_invite", invite=second["id"])
    for link in (first["link"], second["link"], "https://example.com/e#abc", ""):
        with pytest.raises(ServiceValidationError):
            await b.call("open_invitation", link=link)
    two.service.off()
    with pytest.raises(ServiceValidationError):
        await a.call("invite_household", list="Garten")


async def test_disconnect(shared) -> None:
    a, b = shared.a, shared.b
    await a.call("disconnect_household", household=shared.offer["household"])
    await soon(lambda: not a.app.data["households"] and not b.app.data["households"])
    assert set(await a.tasks()) == set(await b.tasks()) == {"Hecke", "Rasen"}


@pytest.mark.parametrize("restart", [False, True])
async def test_disconnect_without_connection(shared, restart) -> None:
    """Gone here at once. The service hears of it when it can be reached again, also after a restart, and then neither the
    other household nor the token of an old backup has a mailbox any more."""
    a, b = shared.a, shared.b
    hid = shared.offer["household"]
    token = a.app.data["households"][hid]["token"]
    shared.service.off()
    await a.call("disconnect_household", household=hid)
    assert not a.app.data["households"] and a.app.data["ended"] == {hid: token}
    assert hid in shared.service.boxes and b.app.data["households"]
    if restart:
        a.app.async_stop_households()
        shared.service.off(False)
        a.app.async_start_households()
    else:
        shared.service.off(False)
    await soon(lambda: not a.app.data["ended"] and not b.app.data["households"])
    assert hid not in shared.service.boxes
    assert set(await a.tasks()) == set(await b.tasks()) == {"Hecke", "Rasen"}


async def second_list(two) -> None:
    """Fest, shared by the first household over the connection that is there."""
    a, b = two.a, two.b
    await add(a.hass, ANNA, "Kuchen", '⚙ {"l":"Fest"}')
    marker = next(i for i in await items(a.hass, ANNA) if i["summary"] == "⚙ Listen")
    await a.hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": marker["uid"], "description": json.dumps(["Haus", "Fest"])}, blocking=True)
    hid = two.offer["household"]
    await a.call("offer_list", household=hid, list="Fest")
    offers = lambda: b.app.data["households"][hid]["offers"]  # noqa: E731
    await soon(offers)
    await b.call("answer_offer", household=hid, offer=next(iter(offers())), accept=True)
    await until(two, lambda t: t["b"]["Fest"] == {"Kuchen"})


async def until(two, check) -> None:
    """Until the lists of both look like this, and still do after a few more comparisons."""
    calm = 0
    for _ in range(400):
        await look(two)
        await asyncio.sleep(0.02)
        there = {n: {lst: set(await h.tasks(lst)) for lst in ("Garten", "Fest")} for n, h in (("a", two.a), ("b", two.b))}
        calm = calm + 1 if check(there) and not any(h["out"] for x in (two.a, two.b) for h in x.app.data["households"].values()) else 0
        if calm == 5:
            return
    raise AssertionError(f"did not happen: {there}")


@pytest.mark.parametrize("away", [False, True])
async def test_moved_between_two_shared_lists(shared, away) -> None:
    """Whichever of the lists was shared first: the task is in the new one in both households, with what only one of them knows."""
    await second_list(shared)
    own = {"r": "2027-05-01T09:00:00", "rp": "person.anna", "dy": {"anna": "2027-01-02"}}
    await shared.b.update("Rasen", meta=own)
    title, old = "Rasen", "Garten"
    for mover, new in ((shared.a, "Fest"), (shared.b, "Garten"), (shared.a, "Fest")):
        shared.service.off(away)
        item = (await mover.tasks(old))[title]
        await mover.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": item["uid"], "description": "⚙ " + json.dumps({**meta(item), "l": new})}, blocking=True)
        await look(shared)
        shared.service.off(False)
        want = {"Garten": {"Hecke"}, "Fest": {"Kuchen"}}
        want[new] = want[new] | {title}
        await until(shared, lambda t, want=want: t["a"] == t["b"] == want)
        if mover is shared.a and new == "Fest" and own:
            assert own.items() <= meta((await shared.b.tasks("Fest"))[title]).items()
            own = {}  # back in a list it was in before, it gets a new id
        old = new


async def test_clock_was_ahead(shared) -> None:
    a, b = shared.a, shared.b
    with patch.object(b.app, "_now", lambda: int(time.time() * 1000) + 3 * 86_400_000):
        await b.update("Rasen", rename="Rasen neu")
        await add(b.hass, SHARED, "Beet", '⚙ {"l":"Garten"}')
        await look(shared)
        await soon(lambda: not next(iter(b.app.data["households"].values()))["out"])
        assert set(await a.tasks()) == {"Hecke", "Rasen"}
    await b.update("Hecke", rename="Hecke neu")
    shared.service.off()
    shared.service.off(False)
    await until(shared, lambda t: t["a"]["Garten"] == t["b"]["Garten"] == {"Hecke neu", "Rasen neu", "Beet"})
    assert b.record()["last"] < time.time() * 1000 + 60_000
    await a.update("Rasen neu", rename="Rasen")
    await settle(shared)
    assert set(await b.tasks()) == {"Hecke neu", "Rasen", "Beet"}


async def test_very_long_title(shared) -> None:
    await add(shared.a.hass, SHARED, "X" * 1200, '⚙ {"l":"Garten"}')
    await settle(shared)
    assert "X" * 1000 in await shared.b.tasks() and "X" * 1200 in await shared.a.tasks()


@pytest.mark.parametrize("inviter", ["a", "b"])
async def test_link_to_a_connected_household(shared, inviter) -> None:
    """Another link between the same two: the list comes over the connection that is there."""
    one, other = (shared.a, shared.b) if inviter == "a" else (shared.b, shared.a)
    hid = shared.offer["household"]
    await one.hass.services.async_call("todo", "add_item", {"entity_id": ANNA, "item": "Kuchen", "description": '⚙ {"l":"Fest"}'}, blocking=True)
    link = (await one.call("invite_household", list="Fest"))["link"]
    for _ in range(2):  # a link is often tapped twice
        got = await other.call("open_invitation", link=link)
        assert got["household"] == hid and [o["name"] for o in got["offers"]] == ["Fest"]
    await other.call("answer_offer", household=hid, offer=got["offers"][0]["id"], accept=True)
    await until(shared, lambda t: t["a"]["Fest"] == t["b"]["Fest"] == {"Kuchen"})
    assert all(list(h.app.data["households"]) == [hid] and not h.app.data["invites"] for h in (one, other))
    assert list(shared.service.boxes) == [hid]


async def test_link_after_the_connection_was_lost(shared) -> None:
    a, b = shared.a, shared.b
    old = shared.offer["household"]
    await add(a.hass, ANNA, "Kuchen", '⚙ {"l":"Fest"}')
    shared.service.boxes.pop(old)
    for h in (a, b):
        link = h.app._links[old]
        link.box = None
        link.state = "lost"
    got = await b.call("open_invitation", link=(await a.call("invite_household", list="Fest"))["link"])
    assert got["household"] != old and len(b.app.data["households"]) == 2


async def test_only_who_has_the_list_may_end_it(shared) -> None:
    a = shared.a
    user = await a.hass.auth.async_create_user("Ben", group_ids=["system-users"])
    guest = await a.hass.auth.async_create_user("Gast", group_ids=["system-users"])
    state = a.hass.states.get("person.ben")
    a.hass.states.async_set("person.ben", state.state, {**state.attributes, "user_id": user.id})
    ben, stranger = Home(a.hass, a.app, user.id, []), Home(a.hass, a.app, guest.id, [])
    await ben.call("leave_household_list", list="Garten")
    assert a.record()["state"] == "on"
    invite = (await a.call("invite_household", list="Haus"))["id"]
    for who in (ben, stranger):
        with pytest.raises(ServiceValidationError):
            await who.call("cancel_invite", invite=invite)
    assert invite in a.app.data["invites"]
    await a.call("cancel_invite", invite=invite)
    assert not a.app.data["invites"]


async def test_deleted_tasks_are_forgotten_after_a_year(shared) -> None:
    a, b = shared.a, shared.b
    await a.remove("Rasen")
    await settle(shared)
    x = a.record()
    gid = next(iter(x["gone"]))
    x["gone"][gid] = [int(time.time() * 1000) - households.KEEP_DELETED - 1000, "a"]
    await look(shared)
    assert not x["gone"] and gid in b.record()["gone"]
    shared.service.seen.clear()
    shared.service.off()
    shared.service.off(False)
    h = next(iter(a.app.data["households"].values()))
    await soon(lambda: shared.service.seen and not h["out"])
    await asyncio.sleep(0.2)
    # Both count as the same, and nothing comes back
    assert households.Households._digest(h, x) == households.Households._digest(h, b.record())
    assert not x["gone"] and set(await a.tasks()) == set(await b.tasks()) == {"Hecke"}
    # An older version still counts them
    assert households.Households._digest({"can": []}, x) != households.Households._digest({"can": []}, b.record())


@pytest.mark.parametrize("old_version", [False, True])
@pytest.mark.parametrize("ended", ["leave", "disconnect"])
async def test_shared_again(shared, ended, old_version) -> None:
    """The other household kept its copy and takes the list as a new one, also from an older version that keeps the ids."""
    a, b = shared.a, shared.b
    if ended == "leave":
        await a.call("leave_household_list", list="Garten")
        await soon(lambda: not any(h["lists"] for h in b.app.data["households"].values()))
    else:
        await a.call("disconnect_household", household=next(iter(a.app.data["households"])))
        await soon(lambda: not b.app.data["households"])
    link = (await a.call("invite_household", list="Garten", shared=True))["link"]
    got = await b.call("open_invitation", link=link)
    look_a = a.app._look

    async def without_new_ids(h, lid, items):
        h["lists"][lid].pop("fresh", None)
        await look_a(h, lid, items)

    if old_version:
        a.app._look = without_new_ids
    await b.call("answer_offer", household=got["household"], offer=got["offers"][0]["id"], accept=True, persons=[], name="Garten neu")
    await settle_accept(shared)
    assert set(await a.tasks()) == set(await b.tasks()) == set(await b.tasks("Garten neu")) == {"Hecke", "Rasen"}
    # The old copy is on its own
    await a.update("Hecke", rename="Hecke neu")
    await a.remove("Rasen")
    await settle(shared)
    assert set(await b.tasks("Garten neu")) == {"Hecke neu"} and set(await b.tasks()) == {"Hecke", "Rasen"}


def test_link_and_keys() -> None:
    box, secret = secrets.token_hex(16), new_secret()
    code = link_code(box, secret)
    for text in (code, f" {code}\n", f"Hallo! https://x.dev/e#{code}\nBis bald"):
        assert split_link(text) == (box, secret)
    for text in ("", code[:-1], f"https://x.dev/e#{code}A", "Hallo"):
        assert split_link(text) is None
    a, b = Exchange(box, secret), Exchange(box, secret)
    assert a.key(b.public) == b.key(a.public) != link_key(box, secret)
    assert a.key("00" * 32) is None and a.key(5) is None and a.key("xyz") is None
    key = a.key(b.public)
    sealed = Cipher("a", box, key).seal({"t": "ü"})
    assert Cipher("b", box, key).open(sealed) == {"t": "ü"}
    assert Cipher("a", box, key).open(sealed) is None and Cipher("b", box, link_key(box, secret)).open(sealed) is None
    for junk in ("", "x", None, 5, "AAAA"):
        assert Cipher("b", box, key).open(junk) is None
    # Half a character, escaped or not, cannot be stored
    for plain in (b'{"t": "\\ud800"}', b'{"t": "\xed\xa0\x80"}', b"[" * 200_000):
        foreign = Cipher("a", box, key)
        assert Cipher("b", box, key).open(base64.b64encode(bytes(12) + foreign._out.encrypt(bytes(12), plain, None)).decode()) is None


def test_foreign_values_are_checked() -> None:
    now = 1_800_000_000_000
    ok = [now, "b"]
    bad = {"title": ["⚙ Listen", ok], "note": ["x" * 40_001, ok], "due": ["morgen", ok], "done": [[1, "Weg", "", ""], ok],
           "steps": [[["a", 2]], ok], "wait": [["x"], ok], "files": [True, ok], "unknown": [1, ok], "made": [["a"], ok]}
    rec: dict = {}
    assert merge.merge(rec, bad, now) == ([], []) and rec == {}
    for stamp in ([now + 2 * 86400_000, "b"], [now, "c"], [-1, "a"], ["1", "a"], now, None):
        assert merge.merge(rec, {"title": ["Titel", stamp]}, now)[0] == []
    assert merge.merge(rec, {"title": ["Titel", ok]}, now)[0] == ["title"]


def test_same_result_in_any_order() -> None:
    one, two_ = {"title": ["A", [5, "a"]]}, {"title": ["B", [5, "b"]]}
    x, y = {}, {}
    for r in (one, two_, one):
        merge.merge(x, r, 10)
    for r in (two_, one):
        merge.merge(y, r, 10)
    assert x == y == {"title": ["B", [5, "b"]]}


async def test_offer_for_some_people(shared) -> None:
    """Only Ben is asked: no push for Anna there, she cannot answer, and the group stays with the one who shares."""
    a, b = shared.a, shared.b
    hid = shared.offer["household"]
    await add(a.hass, ANNA, "Kuchen", '⚙ {"l":"Feiern / Fest"}')
    await soon(lambda: "pick" in a.app.data["households"][hid].get("can", []))
    state = a.hass.states.get("sensor.todobear_einkauf").attributes["households"][0]
    assert state["pick"] == 1 and {"Anna", "Ben"} <= set(state["people"])
    told = []

    async def push(pid, title, message, *_args, **_kwargs):
        told.append((pid, title, message))

    with patch.object(b.app, "async_push", push):
        await a.call("offer_list", household=hid, list="Feiern / Fest", people=["Ben", "Nobody"])
        await soon(lambda: told)
    assert told == [("person.ben", "Liste von Anna", "„Fest“, zum Annehmen tippen")]
    offer = b.app.households_attribute()[0]["offers"][0]
    assert offer["for"] == ["person.ben"]
    with pytest.raises(ServiceValidationError):
        await b.call("answer_offer", household=hid, offer=offer["id"], accept=True)
    # Both are asked, Anna does not want it: Ben still can
    await a.call("offer_list", household=hid, list="Feiern / Fest", people=["Anna", "Ben"])
    offers = lambda: b.app.data["households"][hid]["offers"]  # noqa: E731
    await soon(lambda: [o["for"] for o in offers().values()] == [["Anna", "Ben"]])
    lid = next(iter(offers()))
    await b.call("answer_offer", household=hid, offer=lid, accept=False)
    assert b.app.households_attribute()[0]["offers"][0]["for"] == ["person.ben"]
    with patch.object(b.app, "person_of_user", lambda _user: "person.ben"):
        await b.call("answer_offer", household=hid, offer=lid, accept=True)
    await soon(lambda: lid in a.app.data["households"][hid]["lists"] and a.app.data["households"][hid]["lists"][lid]["state"] == "on")
    marker = next(i for i in await items(a.hass, ANNA) if i["summary"] == "⚙ Listen")
    assert {"s": "Fest", "g": "Feiern"} in json.loads(marker["description"])


async def test_log_names_the_author_not_the_assignee(shared):
    """Giving a task to somebody in the other household: the log there names who did it, not who got it."""
    a, b = shared.a, shared.b
    for home in (a, b):
        await home.app.async_read_log()
    item = (await a.tasks())["Hecke"]
    changed = {**meta(item), "p": "h.Ben", "pv": "person.anna", "d": "2027-04-01"}
    await a.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": item["uid"], "description": "⚙ " + json.dumps(changed)}, blocking=True, context=Context(user_id=a.user))
    await add(a.hass, SHARED, "Neu", "⚙ " + json.dumps({"l": "Garten", "p": "h.Ben", "pv": "person.anna", "cp": "person.anna"}))
    await settle(shared)
    await b.app.async_read_log()
    tasks = await b.tasks()

    def log(title: str) -> list[tuple[str, str]]:
        return [(e["a"], e["w"]) for e in b.app._log[tasks[title]["uid"]]["e"]]

    assert meta(tasks["Hecke"])["p"] == meta(tasks["Neu"])["p"] == "person.ben"
    assert log("Hecke")[-2:] == [("due", "h.Anna"), ("for", "h.Anna")]
    assert log("Neu") == [("new", "h.Anna")]
