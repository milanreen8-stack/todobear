"""Sharing a list that is already in use (todo_app.share_list)."""

from __future__ import annotations

import json
from unittest.mock import patch

import pytest
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from .test_integration import add, install, items, meta, prepare

ANNA, BEN, SHARED = "todo.aufgaben_anna", "todo.aufgaben_ben", "todo.aufgaben_geteilt"


@pytest.fixture
async def anna(hass: HomeAssistant, tmp_path):
    """Anna with the lists Haus (first) and "Hof / Garten"; returns (app, share as Anna, pushes)."""
    pushes = await prepare(hass, tmp_path)
    app = (await install(hass)).runtime_data
    user = next(u for u in await hass.auth.async_get_users() if u.name == "Anna")
    await add(hass, ANNA, "⚙ Listen", json.dumps(["Haus", "Hof / Garten"]))
    await add(hass, SHARED, "⚙ Listen", json.dumps([{"n": "Urlaub", "p": ["person.anna", "person.ben"]}]))

    async def share(old, name=None, persons=("person.ben",)):
        res = await hass.services.async_call(
            "todo_app", "share_list", {"list": old, "persons": list(persons), **({"name": name} if name else {})},
            blocking=True, return_response=True, context=Context(user_id=user.id),
        )
        return res["moved"]

    return app, share, pushes


def names(lst):
    return json.loads(next(i for i in lst if i["summary"] == "⚙ Listen")["description"])


def tasks(lst):
    return [i for i in lst if i["summary"] != "⚙ Listen"]


async def test_moves_everything(hass: HomeAssistant, anna) -> None:
    app, share, pushes = anna
    fid = "a" * 32
    past = "2026-01-05T09:00:00"
    await add(hass, ANNA, "Zaun", "⚙ " + json.dumps({
        "l": "Hof / Garten", "day": "2026-12-23", "mo": {"d": "2026-12-23", "p": 2}, "r": past, "rn": 1, "no": "Farbe",
        "sub": [["Schleifen", 1]], "f": [{"i": fid, "n": "x.pdf", "s": 3, "t": "application/pdf"}], "eigen": 7}))
    await hass.services.async_call("todo", "add_item", {
        "entity_id": ANNA, "item": "Hecke", "due_date": "2027-03-01", "description": '⚙ {"l":"Hof / Garten","d":"2027-03-01","dn":"2027-03-01"}'}, blocking=True)
    await add(hass, ANNA, "Rasen", '⚙ {"l":"Hof / Garten","x":"person.anna","xt":"2026-05-01T10:00:00.000Z"}')
    await add(hass, ANNA, "Steuer", '⚙ {"l":"Haus"}')
    uid = {i["summary"]: i["uid"] for i in await items(hass, ANNA)}

    async def change(eid, name, **data):
        await hass.services.async_call("todo", "update_item", {"entity_id": eid, "item": name, **data}, blocking=True)

    await change(ANNA, "Rasen", status="completed")
    # Waiting for: inside the list, from another own list and from the shared list
    await change(ANNA, "Hecke", description="⚙ " + json.dumps({"l": "Hof / Garten", "d": "2027-03-01", "dn": "2027-03-01", "nach": [f"{ANNA}|{uid['Zaun']}", f"{ANNA}|{uid['Steuer']}"]}))
    await change(ANNA, "Steuer", description="⚙ " + json.dumps({"l": "Haus", "nach": [f"{ANNA}|{uid['Hecke']}"]}))
    await add(hass, SHARED, "Koffer", "⚙ " + json.dumps({"l": "Urlaub", "nach": [f"{ANNA}|{uid['Zaun']}"]}))

    assert await share("Hof / Garten", "Garten") == 3

    own, shared = await items(hass, ANNA), await items(hass, SHARED)
    assert names(own) == ["Haus"] and [i["summary"] for i in tasks(own)] == ["Steuer"]
    assert names(shared) == [{"n": "Urlaub", "p": ["person.anna", "person.ben"]}, {"n": "Garten", "p": ["person.anna", "person.ben"]}]
    assert [(i["summary"], i["status"]) for i in tasks(shared)] == [
        ("Koffer", "needs_action"), ("Zaun", "needs_action"), ("Hecke", "needs_action"), ("Rasen", "completed")]
    new = {i["summary"]: i for i in shared}
    zaun = meta(new["Zaun"])
    assert zaun == {"l": "Garten", "dy": {"anna": "2026-12-23"}, "mdo": {"anna": {"d": "2026-12-23", "p": 2}}, "r": past, "rn": 1,
                    "rp": "person.anna", "no": "Farbe", "sub": [["Schleifen", 1]], "eigen": 7,
                    "f": [{"i": fid, "n": "x.pdf", "s": 3, "t": "application/pdf"}]}
    assert new["Hecke"]["due"] == "2027-03-01"
    assert meta(new["Hecke"])["nach"] == [f"{SHARED}|{new['Zaun']['uid']}", f"{ANNA}|{uid['Steuer']}"]
    assert meta(tasks(own)[0])["nach"] == [f"{SHARED}|{new['Hecke']['uid']}"]
    assert meta(new["Koffer"])["nach"] == [f"{SHARED}|{new['Zaun']['uid']}"]
    assert meta(new["Rasen"])["xt"] == "2026-05-01T10:00:00.000Z"
    # The reminder that already went out does not come again
    await app.async_check_reminders()
    await hass.async_block_till_done()
    assert pushes == []


async def test_first_list_takes_tasks_without_list(hass: HomeAssistant, anna) -> None:
    """Tasks typed in another app belong to the first list; their description becomes the note."""
    _, share, _ = anna
    await add(hass, ANNA, "Getippt", "beim Baumarkt")
    await add(hass, ANNA, "Ohne Liste", '⚙ {"l":""}')
    assert await share("Haus") == 2
    assert [(i["summary"], meta(i)) for i in tasks(await items(hass, SHARED))] == [
        ("Getippt", {"no": "beim Baumarkt", "l": "Haus"}), ("Ohne Liste", {"l": "Haus"})]
    assert names(await items(hass, ANNA)) == ["Hof / Garten"]


async def test_empty_list_and_new_shared_names(hass: HomeAssistant, anna) -> None:
    _, share, _ = anna
    await hass.services.async_call("todo", "remove_item", {"entity_id": SHARED, "item": "⚙ Listen"}, blocking=True)
    assert await share("Hof / Garten", "Garten") == 0
    marker = (await items(hass, SHARED))[0]
    assert marker["status"] == "completed" and names([marker]) == [{"n": "Garten", "p": ["person.anna", "person.ben"]}]


async def test_refused(hass: HomeAssistant, anna) -> None:
    _, share, _ = anna
    await add(hass, ANNA, "Zaun", '⚙ {"l":"Hof / Garten"}')
    before = await items(hass, ANNA), await items(hass, SHARED)
    for args in (("Hof / Garten", "Urlaub"), ("Gibtsnicht",), ("Haus", None, ["person.gast"]), ("Haus", None, ["person.anna"])):
        with pytest.raises(ServiceValidationError):
            await share(*args)
    # Nobody known to TodoBear calls it
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call("todo_app", "share_list", {"list": "Haus", "persons": ["person.ben"]}, blocking=True)
    assert (await items(hass, ANNA), await items(hass, SHARED)) == before


async def test_failure_leaves_the_list_as_it_was(hass: HomeAssistant, anna) -> None:
    app, share, _ = anna
    for n in ("Zaun", "Hecke", "Rasen"):
        await add(hass, ANNA, n, '⚙ {"l":"Hof / Garten"}')
    before = await items(hass, ANNA), await items(hass, SHARED)
    real, calls = app._copy, []

    async def copy(*args):
        calls.append(1)
        if len(calls) == 3:
            raise HomeAssistantError("disk full")
        return await real(*args)

    with patch.object(app, "_copy", copy), pytest.raises(HomeAssistantError):
        await share("Hof / Garten", "Garten")
    assert (await items(hass, ANNA), await items(hass, SHARED)) == before


async def test_change_during_the_move_is_kept(hass: HomeAssistant, anna) -> None:
    app, share, _ = anna
    await add(hass, ANNA, "Zaun", '⚙ {"l":"Hof / Garten"}')
    await add(hass, ANNA, "Hecke", '⚙ {"l":"Hof / Garten"}')
    real = app._add_shared_name

    async def meanwhile(*args):
        await real(*args)
        await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": "Zaun", "description": '⚙ {"l":"Hof / Garten","no":"neu"}'}, blocking=True)

    with patch.object(app, "_add_shared_name", meanwhile):
        await share("Hof / Garten", "Garten")
    assert [(i["summary"], meta(i).get("no")) for i in tasks(await items(hass, ANNA))] == [("Zaun", "neu")]
    assert [i["summary"] for i in tasks(await items(hass, SHARED))] == ["Zaun", "Hecke"]
