"""Tasks of a shared list given to one person: who hears about it, reminders, series and the other household."""

from __future__ import annotations

import json

from homeassistant.core import HomeAssistant

from custom_components.todo_app import merge

from .test_households import SHARED, settle, shared, two  # noqa: F401 - fixtures
from .test_integration import add, items, meta, setup  # noqa: F401 - fixture

LIST = {"l": "Urlaub", "s": "Offen"}


async def change(hass: HomeAssistant, app, title: str, drop: tuple = (), status: str = "needs_action", **fields) -> None:
    item = next(i for i in await items(hass, SHARED) if i["summary"] == title)
    m = {k: v for k, v in {**meta(item), **fields}.items() if k not in drop}
    await hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": item["uid"], "status": status, "description": "⚙ " + json.dumps(m)}, blocking=True)
    await app.async_check_assigned()


async def test_push(hass: HomeAssistant, setup) -> None:  # noqa: F811
    """Anna has a phone, Ben none."""
    app, pushes = setup["entry"].runtime_data, setup["pushes"]
    await add(hass, SHARED, "Koffer", "⚙ " + json.dumps({**LIST, "p": "person.anna", "pv": "person.ben"}))
    app.data["assigned"] = None  # as after the update: what is there stays silent
    await app.async_check_assigned()
    assert pushes == [] and [v for v in app.data["assigned"].values()] == [["person.anna", 0]]

    await add(hass, SHARED, "Tickets", "⚙ " + json.dumps(LIST))
    await app.async_check_assigned()
    await change(hass, app, "Tickets", p="person.anna", pv="person.ben")
    await app.async_check_assigned()
    assert [(p.data["title"], p.data["message"]) for p in pushes] == [("FÜ: Ben hat dir eine Aufgabe gegeben", "Tickets · Urlaub")]
    tag = pushes[0].data["data"]["tag"]
    assert pushes[0].data["data"]["actions"][0]["title"] == "Erledigt"
    # Someone else's now, back again, done: the notification goes each time
    await change(hass, app, "Tickets", p="person.ben", pv="person.anna")
    assert (pushes[-1].data["message"], pushes[-1].data["data"]["tag"]) == ("clear_notification", tag) and len(pushes) == 2
    await change(hass, app, "Tickets", p="person.anna", pv="h.Opa")
    assert pushes[-1].data["title"] == "FÜ: Opa hat dir eine Aufgabe gegeben"
    await change(hass, app, "Tickets", status="completed")
    assert pushes[-1].data["message"] == "clear_notification" and len(pushes) == 4
    # Taken by Anna herself, and the next one of a series
    await change(hass, app, "Tickets", p="person.anna", pv="person.anna")
    await add(hass, SHARED, "Müll", "⚙ " + json.dumps({**LIST, "p": "person.anna", "pv": "person.ben", "rv": "x"}))
    await app.async_check_assigned()
    assert len(pushes) == 4


async def test_reminder_and_series(hass: HomeAssistant, setup) -> None:  # noqa: F811
    app, pushes = setup["entry"].runtime_data, setup["pushes"]
    app.data["assigned"] = {}
    due = {**LIST, "r": "2020-01-01T08:00", "rn": 0}
    await add(hass, SHARED, "Ben", "⚙ " + json.dumps({**due, "rp": "person.anna", "p": "person.ben"}))
    await add(hass, SHARED, "Anna", "⚙ " + json.dumps({**due, "rp": "person.ben", "p": "person.anna"}))
    await app.async_check_reminders()
    assert [p.data["title"] for p in pushes] == ["FÜ: ⏰ Anna"]
    await add(hass, SHARED, "Müll", "⚙ " + json.dumps({**LIST, "d": "2027-01-04", "rr": {"u": "w", "n": 1, "w": [1]}, "p": "person.ben", "pv": "person.anna"}))
    await change(hass, app, "Müll", status="completed", s="Erledigt")
    app._look_for_done([SHARED])
    await app.async_repeat()
    following = next(i for i in await items(hass, SHARED) if i["summary"] == "Müll" and i["status"] == "needs_action")
    assert (meta(following)["p"], meta(following)["pv"]) == ("person.ben", "person.anna")


async def test_between_households(shared) -> None:  # noqa: F811
    a, b = shared.a, shared.b
    b.app.data["assigned"] = {}

    async def people(title: str) -> list:
        return [(m.get("p", ""), m.get("pv", "")) for h in (a, b) for m in [meta((await h.tasks())[title])]]

    # Both households have an Anna. This one gives it to the one over there
    await a.update("Hecke", meta={"p": "h.Anna", "pv": "person.anna"})
    await settle(shared)
    assert await people("Hecke") == [("h.Anna", "person.anna"), ("person.anna", "h.Anna")]
    b.pushes.clear()
    await b.app.async_check_assigned()
    assert b.titles() == ["FÜ: Anna hat dir eine Aufgabe gegeben"]
    # Over there it goes on to someone here, then to nobody
    await b.update("Hecke", meta={"p": "h.Ben", "pv": "person.anna"})
    await settle(shared)
    assert await people("Hecke") == [("person.ben", "h.Anna"), ("h.Ben", "person.anna")]
    await a.update("Hecke", meta={"p": "", "pv": ""})
    await settle(shared)
    assert await people("Hecke") == [("", "")] * 2
    # Someone nobody here is called: both agree that nobody has it
    await a.update("Rasen", meta={"p": "h.Opa", "pv": "person.anna"})
    await settle(shared)
    await settle(shared)
    assert await people("Rasen") == [("", "")] * 2
    assert next(iter(a.app.data["households"].values()))["can"] == ["shop", "trim", "repeat", "assign", "prio", "pick"]
    assert a.app.households_attribute()[0]["assign"] == 1


def test_values() -> None:
    ok = merge.FIELDS["for"]
    assert ok([]) and ok(["Ben", "a", "", ""]) and ok(["Ben", "b", "Anna", "a"])
    assert not any(ok(v) for v in (None, ["", "a", "", ""], ["Ben", "c", "", ""], ["Ben", "a"], ["Ben", "a", 1, "a"], "Ben"))
