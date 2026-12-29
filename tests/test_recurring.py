"""Repeating tasks: the next one comes when one is done, whoever checked it off."""

from __future__ import annotations

import asyncio
from datetime import date, timedelta
import json
from pathlib import Path
from unittest.mock import patch

import pytest

from homeassistant.core import Context, HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.todo_app import households, merge
from custom_components.todo_app.recurring import next_id
from custom_components.todo_app.rhythm import next_date, rhythm

from .test_households import SHARED, settle, shared, two  # noqa: F401 - fixtures
from .test_integration import add, items, meta, setup  # noqa: F401 - fixture

ANNA = "todo.aufgaben_anna"
WEEKLY = {"u": "w", "n": 1}


def day(n: int) -> str:
    return (dt_util.now().date() + timedelta(days=n)).isoformat()


def weekly(n: int = 0) -> dict:
    return {**WEEKLY, "w": [(dt_util.now().date() + timedelta(days=n)).isoweekday()]}


async def done(hass: HomeAssistant, app, item, eid: str = ANNA, **more) -> None:
    m = {**meta(item), "s": "Erledigt", "x": "person.anna", "xt": dt_util.utcnow().isoformat(), **more}
    await hass.services.async_call("todo", "update_item", {"entity_id": eid, "item": item["uid"], "status": "completed", "description": "⚙ " + json.dumps(m)}, blocking=True)
    app._look_for_done([eid])
    await app.async_repeat()


async def reopen(hass: HomeAssistant, app, item) -> None:
    await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": item["uid"], "status": "needs_action"}, blocking=True)
    app._look_for_done([ANNA])
    await app.async_repeat()


async def both(hass: HomeAssistant, eid: str = ANNA) -> tuple[list, list]:
    all_ = [i for i in await items(hass, eid) if i["summary"] != "⚙ Listen"]
    return [i for i in all_ if i["status"] == "needs_action"], [i for i in all_ if i["status"] == "completed"]


def test_next_date() -> None:
    d = date.fromisoformat
    for c in json.loads((Path(__file__).parent / "fixtures" / "rhythm.json").read_text()):
        assert rhythm(c["rr"]) == c["rr"]
        assert next_date(c["rr"], d(c["plan"]), d(c["due"]), d(c["done"])).isoformat() == c["next"], c["why"]


def test_foreign_rhythms() -> None:
    for bad in (None, 5, {}, {"u": "x", "n": 1}, {"u": "d", "n": 0}, {"u": "d", "n": True}, {"u": "w", "n": 1}, {"u": "w", "n": 1, "w": [8]}, {"u": "m", "n": 1, "t": 32}):
        assert rhythm(bad) is None
    ok = [1_800_000_000_000, "b"]
    for bad in (5, [None, ""], [{"u": "d", "n": 1}], [{"u": "d", "n": 1, "x": 1}, ""], [{"u": "d", "n": 1}, "morgen"]):
        assert merge.merge({}, {"repeat": [bad, ok]}, ok[0]) == ([], [])
    assert merge.merge({}, {"repeat": [[{"u": "d", "n": 1}, ""], ok]}, ok[0])[0] == ["repeat"]


async def test_next_task(hass: HomeAssistant, setup) -> None:  # noqa: F811
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "Müll", "⚙ " + json.dumps({"l": "Haus", "d": day(0), "day": day(0), "r": f"{day(-1)}T19:00:00", "rn": 1, "rp": "person.anna", "s": "In Arbeit",
        "sub": [["Papier", 1], ["Bio", 0]], "no": "Tonne", "nach": [f"{ANNA}|x"], "cp": "person.anna", "pr": 2, "mv": 3, "rr": weekly(), "c": "2026-01-01T00:00:00Z"}))
    await add(hass, ANNA, "Danach")
    await done(hass, app, (await items(hass, ANNA))[0])
    open_, old = await both(hass)
    assert [i["summary"] for i in open_] == ["Müll", "Danach"], "in the place of the old one"
    m = meta(open_[0])
    assert (m["d"], open_[0]["due"], m["r"], m["rn"], m["rp"]) == (day(7), day(7), f"{day(6)}T19:00:00", 0, "person.anna")
    assert (m["l"], m["sub"], m["no"], m["s"], m["rr"], m["pr"]) == ("Haus", [["Papier", 0], ["Bio", 0]], "Tonne", "Offen", weekly(), 2)
    assert not {"day", "nach", "mv", "x", "xt"} & set(m)
    assert len(old) == 1 and "rr" not in meta(old[0]) and meta(old[0])["ro"] == weekly()
    # Looking again adds nothing, nor does deleting the next one bring it back
    app._look_for_done([ANNA])
    await app.async_repeat()
    assert len((await both(hass))[0]) == 2
    await hass.services.async_call("todo", "remove_item", {"entity_id": ANNA, "item": open_[0]["uid"]}, blocking=True)
    app._look_for_done([ANNA])
    await app.async_repeat()
    assert [i["summary"] for i in (await both(hass))[0]] == ["Danach"]
    # Counted as done, but neither as new nor in how long tasks take
    anna = next(p for p in (await app.async_statistics())["persons"] if p["id"] == "person.anna")
    assert [d[2] for d in anna["done"]] == [None] and len(anna["new"]) == 1


async def test_undo(hass: HomeAssistant, setup) -> None:  # noqa: F811
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "Müll", "⚙ " + json.dumps({"l": "", "d": day(0), "rr": weekly()}))
    first = (await items(hass, ANNA))[0]
    await done(hass, app, first)
    await app.async_check_reminders()
    await reopen(hass, app, (await both(hass))[1][0])
    open_, old = await both(hass)
    assert not old and [i["uid"] for i in open_] == [first["uid"]] and meta(open_[0])["rr"] == weekly() and "ro" not in meta(open_[0])
    # Someone already worked on the next one: both stay, and only that one goes on
    await done(hass, app, open_[0])
    (following,), (old_,) = await both(hass)
    await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": following["uid"], "rename": "Müll und Glas"}, blocking=True)
    await reopen(hass, app, old_)
    assert {i["summary"]: "rr" in meta(i) for i in (await both(hass))[0]} == {"Müll": False, "Müll und Glas": True}


async def test_undo_after_sharing(hass: HomeAssistant, setup) -> None:  # noqa: F811
    """The list was shared under another name in the meantime: unchecking still takes back the next one."""
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "⚙ Listen", json.dumps(["Haus / Hof"]))
    await add(hass, ANNA, "Müll", "⚙ " + json.dumps({"l": "Haus / Hof", "d": day(0), "rr": weekly()}))
    await done(hass, app, (await both(hass))[0][0])
    user = next(u.id for u in await hass.auth.async_get_users() if u.name == "Anna")
    await app.async_share_list(user, "Haus / Hof", "Hof", ["person.ben"])
    (following,), (old,) = await both(hass, SHARED)
    assert meta(following)["rv"] == old["uid"]
    await hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": old["uid"], "status": "needs_action"}, blocking=True)
    app._look_for_done([SHARED])
    await app.async_repeat()
    (item,), rest = await both(hass, SHARED)
    assert not rest and item["uid"] == old["uid"] and meta(item)["rr"] == weekly()


async def test_noticed_by_itself(hass: HomeAssistant, setup) -> None:  # noqa: F811
    """Checked off in Home Assistant's own view, by an automation and by the push button: nobody calls anything."""
    for n, how in enumerate(("view", "action", "push")):
        await add(hass, ANNA, how, "⚙ " + json.dumps({"l": "", "d": day(0), "k": how, "rr": {"u": "d", "n": n + 1}}))
    uid = {i["summary"]: i["uid"] for i in await items(hass, ANNA)}
    await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": "view", "status": "completed"}, blocking=True)
    await hass.services.async_call("todo_app", "complete_task", {"key": "action"}, blocking=True)
    user = next(u for u in await hass.auth.async_get_users() if u.name == "Anna")
    hass.bus.async_fire("mobile_app_notification_action", {"action": f"TODO_APP_DONE|{ANNA}|{uid['push']}"}, context=Context(user_id=user.id))
    for _ in range(200):
        await asyncio.sleep(0.05)
        if len((await both(hass))[0]) == 3:
            break
    assert {i["summary"]: meta(i)["d"] for i in (await both(hass))[0]} == {"view": day(1), "action": day(2), "push": day(3)}


async def test_continues_after_a_stop(hass: HomeAssistant, setup) -> None:  # noqa: F811
    """Home Assistant stopped after the next one was added, before the old one was written."""
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "Müll", "⚙ " + json.dumps({"l": "", "d": day(0), "rr": weekly()}))
    real = app.update_item

    async def broken(*_a):
        raise OSError

    app.update_item = broken
    await done(hass, app, (await items(hass, ANNA))[0])
    app.update_item = real
    assert ANNA in app._repeat_lists and "rr" in meta((await both(hass))[1][0])
    await app.async_repeat()
    open_, old = await both(hass)
    assert len(open_) == 1 and "ro" in meta(old[0])


async def test_snoozed_and_early(hass: HomeAssistant, setup) -> None:  # noqa: F811
    app = setup["entry"].runtime_data
    # Snoozed by an hour: must not land on the usual time, whenever this runs
    usual = "20:15" if dt_util.now().hour == 7 else "08:15"
    await add(hass, ANNA, "Müll", "⚙ " + json.dumps({"l": "", "d": day(0), "r": f"{day(0)}T{usual}:00", "rr": weekly()}))
    item = (await items(hass, ANNA))[0]
    await app._snooze(ANNA, item["uid"], False)
    item = (await items(hass, ANNA))[0]
    assert meta(item)["rz"] == [0, usual] and meta(item)["r"][11:16] != usual
    await done(hass, app, item)
    assert meta((await both(hass))[0][0])["r"] == f"{day(7)}T{usual}:00", "at the usual time again"
    # Daily with a reminder two days before: that has passed for the next one, but comes back later
    await add(hass, ANNA, "Früh", "⚙ " + json.dumps({"l": "", "d": day(0), "r": f"{day(-2)}T08:15:00", "rr": {"u": "d", "n": 1}}))
    await done(hass, app, next(i for i in await items(hass, ANNA) if i["summary"] == "Früh"))
    m = meta(next(i for i in (await both(hass))[0] if i["summary"] == "Früh"))
    assert (m["d"], m["r"], m["rz"]) == (day(1), "", [-2, "08:15"])


async def test_due_date_changed_in_home_assistant(hass: HomeAssistant, setup) -> None:  # noqa: F811
    """The first task takes the rhythm along, a later one is only put off."""
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "Müll", "⚙ " + json.dumps({"l": "", "d": day(0), "rr": weekly()}))
    await app.async_check_reminders()
    move = lambda to: hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": "Müll", "due_date": to}, blocking=True)  # noqa: E731
    await move(day(1))
    await app.async_check_reminders()
    item = (await items(hass, ANNA))[0]
    assert meta(item)["rr"] == weekly(1)
    await done(hass, app, item)
    (item,), _ = await both(hass)
    assert meta(item)["d"] == day(8)
    await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": item["uid"], "due_date": day(9)}, blocking=True)
    await app.async_check_reminders()
    (item,), _ = await both(hass)
    assert (meta(item)["d"], meta(item)["rr"]) == (day(9), weekly(1))
    await done(hass, app, item)
    assert meta((await both(hass))[0][0])["d"] == day(15)


async def one(home) -> dict:
    """The only open task of the series in this household."""
    open_ = [i for i in (await home.tasks_all()) if i["status"] == "needs_action" and i["summary"] == "Rasen"]
    assert len(open_) == 1, open_
    return open_[0]


@pytest.fixture
async def series(shared):  # noqa: F811
    """Rasen repeats, in both households, with a reminder in the first."""
    for h in (shared.a, shared.b):
        async def tasks_all(h=h):
            return [i for i in await items(h.hass, SHARED) if i["summary"] != "⚙ Listen"]
        h.tasks_all = tasks_all
    await shared.a.update("Rasen", meta={"d": day(0), "rr": weekly(), "r": f"{day(0)}T08:00:00", "rp": "person.anna"})
    await settle(shared)
    m = meta(await one(shared.b))
    assert m["rr"] == weekly() and "r" not in m
    return shared


async def check_off(home, repeat=True) -> None:
    item = await one(home)
    m = {**meta(item), "s": "Erledigt", "x": "person.ben", "xt": dt_util.utcnow().isoformat()}
    await home.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": item["uid"], "status": "completed", "description": "⚙ " + json.dumps(m)}, blocking=True)
    if repeat:
        await turn(home)


async def turn(home) -> None:
    home.app._look_for_done([SHARED])
    await home.app.async_repeat()


async def agree(s) -> None:
    for _ in range(2):
        await settle(s)
        for h in (s.a, s.b):
            await turn(h)
    await settle(s)


@pytest.mark.parametrize("who", ["there", "here", "apart"])
async def test_other_household(series, who) -> None:
    """Checked off over there, here, or in both while they were not connected: one next task, the same in both."""
    a, b = series.a, series.b
    if who == "apart":
        series.service.off()
        await check_off(a)
        await check_off(b)
        series.service.off(False)
    else:
        await check_off(b if who == "there" else a)
    await agree(series)
    x, y = meta(await one(a)), meta(await one(b))
    assert x["g"] == y["g"] and x["d"] == y["d"] == day(7) and x["rr"] == y["rr"] == weekly()
    assert x["r"] == f"{day(7)}T08:00:00" and not y.get("r"), "the reminder stays in its household"
    assert len(await a.tasks_all()) == len(await b.tasks_all()) == 3
    # Unchecked in the other household than the one that checked it off
    home = a if who == "there" else b
    old = next(i for i in await home.tasks_all() if i["status"] == "completed" and i["summary"] == "Rasen")
    await home.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": old["uid"], "status": "needs_action", "description": "⚙ " + json.dumps({**meta(old), "s": "Offen"})}, blocking=True)
    await turn(home)
    await agree(series)
    x, y = meta(await one(a)), meta(await one(b))
    assert x["d"] == y["d"] == day(0) and x["rr"] == y["rr"] == weekly() and not next_id(x["g"]) in str(await a.tasks_all())


async def uncheck(home) -> None:
    old = [i for i in await home.tasks_all() if i["status"] == "completed" and i["summary"] == "Rasen"][-1]
    await home.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": old["uid"], "status": "needs_action", "description": "⚙ " + json.dumps({**meta(old), "s": "Offen"})}, blocking=True)
    await turn(home)


async def test_checked_off_again(series) -> None:
    """Checked off, unchecked and checked off again, here and there: there is a next one each time, and only one."""
    a, b = series.a, series.b
    for on, off in ((a, a), (b, a), (a, b), (b, b)):
        await check_off(on)
        await agree(series)
        x, y = meta(await one(a)), meta(await one(b))
        assert x["d"] == y["d"] == day(7) and x["g"] == y["g"]
        await uncheck(off)
        await agree(series)
        assert meta(await one(a))["d"] == meta(await one(b))["d"] == day(0)
    # The next one deleted on purpose stays away, also this time
    await check_off(a, repeat=False)
    await settle(series)
    await turn(a)
    await settle(series)
    following = await one(b)
    assert meta(following)["d"] == day(7)
    await b.hass.services.async_call("todo", "remove_item", {"entity_id": SHARED, "item": following["uid"]}, blocking=True)
    await agree(series)
    for h in (a, b):
        assert not [i for i in await h.tasks_all() if i["status"] == "needs_action" and i["summary"] == "Rasen"]


async def test_rhythm_ended_over_there(series) -> None:
    item = await one(series.b)
    m = {k: v for k, v in meta(item).items() if k not in ("rr", "rd")}
    await series.b.hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": item["uid"], "description": "⚙ " + json.dumps(m)}, blocking=True)
    await settle(series)
    assert "rr" not in meta(await one(series.a))
    await check_off(series.a)
    await agree(series)
    assert not [i for i in await series.a.tasks_all() if i["status"] == "needs_action" and i["summary"] == "Rasen"]


async def test_other_household_has_an_older_version(shared) -> None:  # noqa: F811
    """It ignores the rhythm, both still agree, and what it checks off gets a next one here."""
    a, b = shared.a, shared.b
    for h in (a, b):
        async def tasks_all(h=h):
            return [i for i in await items(h.hass, SHARED) if i["summary"] != "⚙ Listen"]
        h.tasks_all = tasks_all
    old_fields = {k: v for k, v in merge.FIELDS.items() if k not in merge.NEEDS}
    real_take, real_part = b.app._take, b.app._shared_part

    async def take(h, lid, m):
        await real_take(h, lid, {**m, "x": {g: {k: v for k, v in f.items() if k in old_fields} for g, f in (m.get("x") or {}).items()}})

    b.app._take = take
    b.app._shared_part = lambda i, g, r: {k: v for k, v in real_part(i, g, r).items() if k in old_fields}
    b.app._digest = lambda h, x: merge.digest(x["tasks"], {}, old_fields)
    b.app._repeat_list = lambda _eid: asyncio.sleep(0)
    next(iter(a.app.data["households"].values()))["can"] = ["shop", "trim"]
    with patch.object(households, "ABILITIES", ["shop", "trim"]):
        await a.update("Rasen", meta={"d": day(0), "rr": weekly()})
        await settle_old(shared, old_fields)
        assert "rr" not in meta(await one(b))
        await check_off(b, repeat=False)
        await settle_old(shared, old_fields)
        await turn(a)
        await settle_old(shared, old_fields)
        x, y = meta(await one(a)), meta(await one(b))
        assert x["d"] == y["d"] == day(7) and x["g"] == y["g"] and x["rr"] == weekly() and "rr" not in y
        ha, xa = next(iter(a.app.data["households"].values())), a.record()
        assert a.app._digest(ha, xa) == merge.digest(b.record()["tasks"], {}, old_fields)


async def settle_old(s, fields) -> None:
    calm = 0
    for h in (s.a, s.b):
        await h.app.async_sync_all()
    for _ in range(300):
        await asyncio.sleep(0.02)
        a, b = s.a.record(), s.b.record()
        quiet = not a["apply"] and not b["apply"] and not any(h["out"] for x in (s.a, s.b) for h in x.app.data["households"].values())
        calm = calm + 1 if quiet and merge.digest(a["tasks"], {}, fields) == merge.digest(b["tasks"], {}, fields) else 0
        if calm == 5:
            return
    raise AssertionError("no agreement")
