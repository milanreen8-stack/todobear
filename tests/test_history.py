"""The log of a task: who changed what and when, whichever way the change came."""

from __future__ import annotations

from datetime import timedelta
import json

import pytest

from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.util import dt as dt_util

from custom_components.todo_app import history

from .test_households import settle, shared, two  # noqa: F401 - fixtures
from .test_integration import add, items, meta, setup  # noqa: F401 - fixture

ANNA, BEN, SHARED = "todo.aufgaben_anna", "todo.aufgaben_ben", "todo.aufgaben_geteilt"
BASE = {"l": "Zuhause", "s": "Offen", "sub": [], "c": "2026-12-01T10:00:00.000Z", "cp": "person.anna"}


class Log:
    def __init__(self, hass, app, anna, ben) -> None:
        self.hass, self.app, self.anna, self.ben = hass, app, anna, ben

    async def call(self, service, eid, user=None, **data):
        if m := data.pop("meta", None):
            data["description"] = "⚙ " + json.dumps(m)
        await self.hass.services.async_call("todo", service, {"entity_id": eid, **data}, blocking=True, context=Context(user_id=(user or self.anna).id))

    async def uid(self, eid, title):
        return next(i["uid"] for i in await items(self.hass, eid) if i["summary"] == title)

    async def change(self, eid, title, user=None, drop=(), **fields):
        """As the cards do: the whole block, with status or new title as extra."""
        item = next(i for i in await items(self.hass, eid) if i["summary"] == title)
        extra = {k: fields.pop(k) for k in ("status", "rename") if k in fields}
        m = {k: v for k, v in {**meta(item), **fields}.items() if k not in drop}
        await self.call("update_item", eid, user, item=item["uid"], meta=m, **extra)

    async def of(self, eid, title, user=None):
        await self.app.async_read_log()
        return [(e["w"], e["a"], e.get("v")) for e in reversed(await self.app.async_log(user or self.anna, eid, await self.uid(eid, title)))]


@pytest.fixture
async def log(hass: HomeAssistant, setup) -> Log:  # noqa: F811
    anna = next(u for u in await hass.auth.async_get_users() if u.name == "Anna")
    ben = await hass.auth.async_create_user("Ben", group_ids=["system-users"])
    st = hass.states.get("person.ben")
    hass.states.async_set("person.ben", st.state, {**st.attributes, "user_id": ben.id})
    for eid, names in ((ANNA, ["Zuhause", "Arbeit"]), (SHARED, [{"n": "Urlaub", "p": ["person.anna", "person.ben"]}, {"n": "Geheim", "p": ["person.anna"]}])):
        await add(hass, eid, "⚙ Listen", json.dumps(names))
        await hass.services.async_call("todo", "update_item", {"entity_id": eid, "item": "⚙ Listen", "status": "completed"}, blocking=True)
    app = setup["entry"].runtime_data
    await app.async_read_log()
    return Log(hass, app, anna, ben)


async def test_fields(log: Log) -> None:
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    await log.app.async_read_log()
    await log.change(ANNA, "Hotel", d="2027-01-04", r="2027-01-04T09:00:00")
    await log.change(ANNA, "Hotel", d="2027-01-06", r="2027-01-06T09:00:00")  # the reminder only goes along
    await log.change(ANNA, "Hotel", pr=2, no="ruhig")
    await log.change(ANNA, "Hotel", sub=[["Anrufen", 0], ["Buchen", 0]])
    await log.change(ANNA, "Hotel", sub=[["Anrufen", 1], ["Buchen", 0]])
    await log.change(ANNA, "Hotel", sub=[["Anrufen", 1], ["Fest buchen", 0]])
    await log.change(ANNA, "Hotel", l="Arbeit", day="2027-01-02", rr={"u": "w", "n": 1, "w": [1]})
    await log.change(ANNA, "Hotel", rename="Hotel buchen", mo={"d": "2027-01-02", "p": 1}, rn=1)
    a = "person.anna"
    assert await log.of(ANNA, "Hotel buchen") == [
        (a, "new", None),
        (a, "due", ["", "2027-01-04"]), (a, "remind", ["", "2027-01-04T09:00"]), (a, "due", ["2027-01-04", "2027-01-06"]),
        (a, "prio", [0, 2]), (a, "note", None),
        (a, "step_add", ["Anrufen", "Buchen"]), (a, "step_done", ["Anrufen"]), (a, "step_name", ["Buchen", "Fest buchen"]),
        (a, "repeat", [None, {"u": "w", "n": 1, "w": [1]}]), (a, "move", ["Zuhause", "Arbeit", 0]), (a, "day_add", None),
        (a, "title", ["Hotel", "Hotel buchen"]),
    ]


async def test_together_and_back(log: Log) -> None:
    """Changing the same thing again within minutes is one entry, changing it back none."""
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    await log.app.async_read_log()
    for d in ("2027-01-04", "2027-01-05", "2027-01-06"):
        await log.change(ANNA, "Hotel", d=d)
    assert (await log.of(ANNA, "Hotel"))[1:] == [("person.anna", "due", ["", "2027-01-06"])]
    await log.change(ANNA, "Hotel", d="")
    assert (await log.of(ANNA, "Hotel"))[1:] == []


async def test_renamed_right_after_adding(log: Log) -> None:
    await log.call("add_item", ANNA, item="Hotl", meta=BASE)
    await log.change(ANNA, "Hotl", rename="Hotel")
    assert await log.of(ANNA, "Hotel") == [("person.anna", "new", None), ("person.anna", "title", ["Hotl", "Hotel"])]


async def test_list_renamed(log: Log) -> None:
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    await log.app.async_read_log()
    marker = next(i for i in await items(log.hass, ANNA) if i["summary"] == "⚙ Listen")
    await log.call("update_item", ANNA, item=marker["uid"], description=json.dumps(["Daheim", "Arbeit"]))
    await log.change(ANNA, "Hotel", l="Daheim")
    assert await log.of(ANNA, "Hotel") == [("person.anna", "new", None)]


async def test_who(hass: HomeAssistant, log: Log) -> None:
    app = log.app
    # Voice, an automation, Home Assistant's own view, a user without a person
    await app._todo("add_item", ANNA, item="Milch", description="⚙ " + json.dumps({**BASE, "q": "alexa"}))
    await app.async_create_task("Filter", "filter", target="person.anna")
    await app.async_read_log()
    assert await app.async_complete_task("filter", log.ben.id) == 1
    assert await log.of(ANNA, "Milch") == [("alexa", "new", None)]
    assert await log.of(ANNA, "Filter") == [("ha", "new", None), ("person.ben", "done", None)]
    await log.call("add_item", ANNA, item="Von Hand")
    await app.async_read_log()
    await log.call("update_item", ANNA, item="Von Hand", rename="Von Hand", description="", due_date="2027-01-04", status="needs_action")
    await app.async_check_reminders()  # takes over the date
    assert await log.of(ANNA, "Von Hand") == [("person.anna", "new", None), ("person.anna", "due", ["", "2027-01-04"])]
    guest = await hass.auth.async_create_user("Tablet", group_ids=["system-users"])
    await log.change(ANNA, "Milch", guest, status="completed", s="Erledigt")
    assert (await log.of(ANNA, "Milch"))[-1] == ("u.Tablet", "done", None)


async def test_moved_to_a_shared_list(log: Log) -> None:
    """The log comes along, but what was before stays with the owner. So does My Day."""
    for title, eid in (("Hotel", ANNA), ("Koffer", ANNA)):
        await log.call("add_item", eid, item=title, meta=BASE | {"c": f"2026-12-01T10:00:00.{len(title)}Z"})
    await log.app.async_read_log()
    await log.change(ANNA, "Hotel", d="2027-01-04")
    old = next(i for i in await items(log.hass, ANNA) if i["summary"] == "Hotel")
    # As the cards move it: add there, then remove here
    await log.call("add_item", SHARED, item="Hotel", meta={**meta(old), "l": "Urlaub"})
    await log.call("remove_item", ANNA, item=old["uid"])
    await log.app.async_read_log()
    await log.change(SHARED, "Hotel", log.ben, dy={"ben": "2027-01-01"}, p="person.ben", pv="person.ben")
    move, given = ("person.anna", "move", ["Zuhause", "Urlaub", 1]), ("person.ben", "for", ["", "person.ben"])
    assert await log.of(SHARED, "Hotel") == [("person.anna", "new", None), ("person.anna", "due", ["", "2027-01-04"]), move, given]
    assert await log.of(SHARED, "Hotel", log.ben) == [move, given, ("person.ben", "day_add", None)]
    # A whole list, moved by the integration; a completed task is not completed again
    await log.change(ANNA, "Koffer", status="completed", s="Erledigt", x="person.anna")
    await log.app.async_share_list(log.anna.id, "Zuhause", "Reise", ["person.ben"])
    assert await log.of(SHARED, "Koffer", log.ben) == [("person.anna", "move", ["Zuhause", "Reise", 1])]
    assert [a for _, a, _ in await log.of(SHARED, "Koffer")] == ["new", "done", "move"]


async def test_only_for_those_who_see_the_task(log: Log) -> None:
    await log.call("add_item", ANNA, item="Meins", meta=BASE)
    await log.call("add_item", SHARED, item="Geschenk", meta={**BASE, "l": "Geheim"})
    await log.app.async_read_log()
    for eid, title in ((ANNA, "Meins"), (SHARED, "Geschenk")):
        assert await log.of(eid, title)
        with pytest.raises(ServiceValidationError):
            await log.of(eid, title, log.ben)


async def test_offline_time(log: Log) -> None:
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    await log.app.async_read_log()
    uid, at = await log.uid(ANNA, "Hotel"), dt_util.utcnow() - timedelta(hours=3)
    log.app.async_changed_at(log.anna.id, ANNA, uid, at)
    await log.change(ANNA, "Hotel", no="unterwegs")
    await log.change(ANNA, "Hotel", pr=1)
    entries = {e["a"]: e for e in await log.app.async_log(log.anna, ANNA, uid)}
    assert abs(dt_util.parse_datetime(entries["note"]["t"]) - at) < timedelta(seconds=1) and entries["note"]["s"] > entries["note"]["t"]
    assert "s" not in entries["prio"]
    # A clock that is ahead
    log.app.async_changed_at(log.anna.id, ANNA, uid, dt_util.utcnow() + timedelta(days=1))
    await log.change(ANNA, "Hotel", d="2027-01-04")
    assert dt_util.parse_datetime((await log.app.async_log(log.anna, ANNA, uid))[0]["t"]) <= dt_util.utcnow()


async def test_not_saved(log: Log, monkeypatch) -> None:
    """The disk is full: what never arrived in the list is taken out again."""
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    await log.app.async_read_log()
    uid = await log.uid(ANNA, "Hotel")
    log.app._update(ANNA, uid, {"rename": "Anders"}, "person.anna", history.now_iso())
    assert len(await log.of(ANNA, "Hotel")) == 2
    monkeypatch.setattr(history, "GIVE_UP", -1)
    assert await log.of(ANNA, "Hotel") == [("person.anna", "new", None)]


async def test_limits_and_deleted(log: Log, monkeypatch) -> None:
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    await log.app.async_read_log()
    monkeypatch.setattr(history, "MAX_ENTRIES", 5)
    for n in range(8):
        await log.change(ANNA, "Hotel", status="completed" if n % 2 == 0 else "needs_action")
    assert [a for _, a, _ in await log.of(ANNA, "Hotel")] == ["new", "done", "open", "done", "open"]
    uid = await log.uid(ANNA, "Hotel")
    await log.call("remove_item", ANNA, item=uid)
    await log.app.async_tidy_log()
    assert uid in log.app._log
    log.app._log[uid]["x"] = (dt_util.utcnow() - timedelta(days=31)).isoformat()
    await log.app.async_tidy_log()
    assert uid not in log.app._log


async def test_kept_over_a_reload(hass: HomeAssistant, log: Log, setup) -> None:  # noqa: F811
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    await log.app.async_read_log()
    assert await hass.config_entries.async_reload(setup["entry"].entry_id)
    await hass.async_block_till_done()
    log.app = setup["entry"].runtime_data
    assert await log.of(ANNA, "Hotel") == [("person.anna", "new", None)]
    await log.change(ANNA, "Hotel", pr=1)
    assert len(await log.of(ANNA, "Hotel")) == 2


async def test_series(log: Log) -> None:
    await log.call("add_item", ANNA, item="Müll", meta={**BASE, "d": "2027-01-04", "rr": {"u": "w", "n": 1, "w": [1]}})
    await log.app.async_read_log()
    await log.change(ANNA, "Müll", status="completed", s="Erledigt")
    log.app._look_for_done([ANNA])
    await log.app.async_repeat()
    await log.app.async_read_log()
    logs = {i["status"]: [(e["w"], e["a"]) for e in await log.app.async_log(log.anna, ANNA, i["uid"])] for i in await items(log.hass, ANNA) if i["summary"] == "Müll"}
    assert logs == {"completed": [("person.anna", "done"), ("person.anna", "new")], "needs_action": [("", "next")]}


async def test_between_households(shared) -> None:  # noqa: F811
    a, b = shared.a, shared.b

    async def of(home, title):
        await home.app.async_read_log()
        user = await home.hass.auth.async_get_user(home.user)
        return [(e["w"], e["a"], e.get("v")) for e in reversed(await home.app.async_log(user, SHARED, (await home.tasks())[title]["uid"]))]

    title = next(iter(await a.tasks()))
    before = len(await of(b, title))
    await of(a, title)
    item = (await a.tasks())[title]
    for data in ({"rename": "Umgetopft"}, {"description": "⚙ " + json.dumps({**meta(item), "pr": 1})}):
        await a.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": item["uid"], **data}, blocking=True, context=Context(user_id=a.user))
    await settle(shared)
    assert (await of(a, "Umgetopft"))[-2:] == [("person.anna", "title", [title, "Umgetopft"]), ("person.anna", "prio", [0, 1])]
    there = (await of(b, "Umgetopft"))[before:]
    assert sorted(there) == [("h.Anna", "prio", [0, 1]), ("h.Anna", "title", [title, "Umgetopft"])]
    # The answer is no change of its own here
    assert [w for w, _, _ in await of(a, "Umgetopft")].count("h.Anna") == 0
    await a.hass.services.async_call("todo", "add_item", {"entity_id": SHARED, "item": "Säen", "description": "⚙ " + json.dumps({"l": "Garten", "s": "Offen", "no": "früh", "c": BASE["c"], "cp": "person.anna"})}, blocking=True, context=Context(user_id=a.user))
    await settle(shared)
    assert await of(b, "Säen") == [("h.Anna", "new", None)]


async def test_commands(hass: HomeAssistant, log: Log, hass_ws_client) -> None:
    """The card asks for the log and says when a change was made, over the connection it has anyway."""
    await log.call("add_item", ANNA, item="Hotel", meta=BASE)
    uid = await log.uid(ANNA, "Hotel")
    token = await hass.auth.async_create_refresh_token(log.anna, "https://example.com/app")
    ws = await hass_ws_client(hass, hass.auth.async_create_access_token(token))

    async def ask(**msg):
        await ws.send_json_auto_id(msg)
        return await ws.receive_json()

    at = "2026-12-01T10:00:00.000Z"
    assert (await ask(type="todo_app/changed_at", entity_id=ANNA, item=uid, at=at))["success"]
    assert not (await ask(type="todo_app/changed_at", entity_id=ANNA, item=uid, at="gestern"))["success"]
    res = await ask(type="call_service", domain="todo", service="update_item", service_data={"entity_id": ANNA, "item": uid, "status": "completed"})
    assert res["success"], res
    await log.app.async_read_log()
    res = await ask(type="todo_app/log", entity_id=ANNA, item=uid)
    assert res["success"], res
    done = next(e for e in res["result"]["log"] if e["a"] == "done")
    assert done["t"] == at and done["s"] > at
