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

    async def unshare(old, name=None):
        res = await hass.services.async_call(
            "todo_app", "unshare_list", {"list": old, **({"name": name} if name else {})},
            blocking=True, return_response=True, context=Context(user_id=user.id),
        )
        return res["moved"]

    share.back = unshare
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
    # The group stays, without a list
    assert names(own) == ["Haus", {"s": "Garten", "g": "Hof"}] and [i["summary"] for i in tasks(own)] == ["Steuer"]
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


async def test_tasks_without_list_stay_private(hass: HomeAssistant, anna) -> None:
    """Only the cards know where tasks without a list belong, and they file them before a list is shared."""
    _, share, _ = anna
    await add(hass, ANNA, "Getippt", "beim Baumarkt")
    await add(hass, ANNA, "Ohne Liste", '⚙ {"l":""}')
    assert await share("Haus") == 0 and await share("Hof / Garten", "Garten") == 0
    assert tasks(await items(hass, SHARED)) == [] and len(tasks(await items(hass, ANNA))) == 2


async def test_nothing_saved_yet(hass: HomeAssistant, anna) -> None:
    """Without the names of the lists there is only "Aufgaben", with all tasks; their description becomes the note."""
    _, share, _ = anna
    await hass.services.async_call("todo", "remove_item", {"entity_id": ANNA, "item": "⚙ Listen"}, blocking=True)
    await add(hass, ANNA, "Getippt", "beim Baumarkt")
    assert await share("Aufgaben", "Haus") == 1
    assert [(i["summary"], meta(i)) for i in tasks(await items(hass, SHARED))] == [("Getippt", {"no": "beim Baumarkt", "l": "Haus"})]
    await share.back("Haus")
    assert names(await items(hass, ANNA)) == ["Aufgaben", "Haus"]


async def test_empty_group_is_not_a_list(hass: HomeAssistant, anna) -> None:
    _, share, _ = anna
    await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": "⚙ Listen", "description": json.dumps(["Leer / ", "Haus"])}, blocking=True)
    with pytest.raises(ServiceValidationError):
        await share("Leer / ", "Leer")
    await share("Haus")
    assert names(await items(hass, ANNA)) == ["Leer / "]
    # Only groups left: no other list comes back with it
    await share.back("Haus", "Garten")
    assert names(await items(hass, ANNA)) == ["Leer / ", "Garten"]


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
    real = app._write_names

    async def meanwhile(*args):
        await real(*args)
        await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": "Zaun", "description": '⚙ {"l":"Hof / Garten","no":"neu"}'}, blocking=True)

    with patch.object(app, "_write_names", meanwhile):
        await share("Hof / Garten", "Garten")
    assert [(i["summary"], meta(i).get("no")) for i in tasks(await items(hass, ANNA))] == [("Zaun", "neu")]
    assert [i["summary"] for i in tasks(await items(hass, SHARED))] == ["Zaun", "Hecke"]


async def shared_lists(hass, lists) -> None:
    await hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": "⚙ Listen", "description": json.dumps(
        [{"n": n, "p": [f"person.{p}" for p in people]} for n, people in lists.items()], ensure_ascii=False)}, blocking=True)


async def test_push_when_a_list_is_shared(hass: HomeAssistant, anna) -> None:
    """Anna has a phone, Ben none. Lists that were there before stay silent."""
    app, _, pushes = anna
    app.data["shares"] = None
    await app.async_check_shares()
    assert pushes == [] and app.data["shares"] == {"Urlaub": ["person.anna", "person.ben"]}

    async def after(lists):
        pushes.clear()
        await shared_lists(hass, lists)
        await app.async_check_shares()
        await app.async_check_shares()
        await hass.async_block_till_done()
        return [(p.data["title"], p.data["message"], p.data["data"]["url"]) for p in pushes]

    old = {"Urlaub": ["anna", "ben"]}
    await add(hass, SHARED, "Zaun", '⚙ {"l":"Haus & Hof"}')
    assert await after({**old, "Haus & Hof": ["ben", "anna"]}) == [
        ("FÜ: Ben teilt „Haus & Hof“ mit dir", "1 offene Aufgabe", "/todo-app?liste=Haus%20%26%20Hof")]
    # Renamed, reordered, or changed by Anna herself: nothing new for her
    assert await after({"Hof": ["ben", "anna"], **old}) == []
    assert await after({"Hof": ["anna", "ben"], **old, "Garten": ["anna", "ben"]}) == []
    # Taken out: silent; added again: push
    assert await after({"Hof": ["ben"], **old}) == []
    assert await after({"Hof": ["ben", "anna"], **old}) == [("FÜ: Ben teilt „Hof“ mit dir", "Noch keine offenen Aufgaben", "/todo-app?liste=Hof")]
    # The names are missing for a moment: not everything is new afterwards
    await hass.services.async_call("todo", "remove_item", {"entity_id": SHARED, "item": "⚙ Listen"}, blocking=True)
    await app.async_check_shares()
    await add(hass, SHARED, "⚙ Listen", "[]")
    assert await after({"Hof": ["ben", "anna"], **old}) == []


async def test_push_after_sharing_an_existing_list(hass: HomeAssistant, anna) -> None:
    app, share, _ = anna
    await app.async_check_shares()
    await add(hass, ANNA, "Zaun", '⚙ {"l":"Hof / Garten"}')
    await add(hass, ANNA, "Hecke", '⚙ {"l":"Hof / Garten"}')
    await share("Hof / Garten", "Garten")
    sent = []

    async def push(pid, title, message, *args, **kwargs):
        sent.append((pid, title, message))

    with patch.object(app, "async_push", push):
        await app.async_check_shares()
    assert sent == [("person.ben", "Anna teilt „Garten“ mit dir", "2 offene Aufgaben")]


async def test_there_and_back(hass: HomeAssistant, anna) -> None:
    """Not shared any more: everything comes back, reminders and My Day are the person's own again."""
    _, share, _ = anna
    block = {"l": "Hof / Garten", "day": "2026-12-23", "mo": {"d": "2026-12-23", "p": 2}, "r": "2027-01-05T09:00:00", "rn": 0, "no": "Farbe"}
    await add(hass, ANNA, "Zaun", "⚙ " + json.dumps(block))
    await add(hass, ANNA, "Rasen", '⚙ {"l":"Hof / Garten","xt":"2026-05-01T10:00:00.000Z"}')
    await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": "Rasen", "status": "completed"}, blocking=True)
    zaun = next(i for i in await items(hass, ANNA) if i["summary"] == "Zaun")["uid"]
    await add(hass, BEN, "Pinsel", "⚙ " + json.dumps({"nach": [f"{ANNA}|{zaun}"]}))
    await share("Hof / Garten", "Garten")
    # Ben plans it for his day, too
    shared = next(i for i in await items(hass, SHARED) if i["summary"] == "Zaun")
    m = meta(shared)
    m["dy"]["ben"] = "2026-12-24"
    await hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": shared["uid"], "description": "⚙ " + json.dumps(m)}, blocking=True)

    assert await share.back("Garten", "Hof") == 2
    own, rest = await items(hass, ANNA), await items(hass, SHARED)
    assert names(rest) == [{"n": "Urlaub", "p": ["person.anna", "person.ben"]}] and tasks(rest) == []
    assert names(own) == ["Haus", "Hof / ", "Hof"]
    assert [(i["summary"], i["status"]) for i in tasks(own)] == [("Zaun", "needs_action"), ("Rasen", "completed")]
    assert meta(tasks(own)[0]) == {**block, "l": "Hof"}
    assert meta((await items(hass, BEN))[0])["nach"] == [f"{ANNA}|{tasks(own)[0]['uid']}"]


async def test_unshare_refused_or_changed_meanwhile(hass: HomeAssistant, anna) -> None:
    app, share, _ = anna
    await add(hass, SHARED, "Koffer", '⚙ {"l":"Urlaub"}')
    await add(hass, SHARED, "Pass", '⚙ {"l":"Urlaub"}')
    await shared_lists(hass, {"Urlaub": ["anna", "ben"], "Bens": ["ben"]})
    before = await items(hass, ANNA), await items(hass, SHARED)
    for args in (("Bens",), ("Gibtsnicht",), ("Urlaub", "Haus")):
        with pytest.raises(ServiceValidationError):
            await share.back(*args)
    assert (await items(hass, ANNA), await items(hass, SHARED)) == before
    real = app._write_names

    async def meanwhile(eid, *args):
        await real(eid, *args)
        if eid == ANNA:
            await hass.services.async_call("todo", "update_item", {"entity_id": SHARED, "item": "Pass", "description": '⚙ {"l":"Urlaub","no":"neu"}'}, blocking=True)

    with patch.object(app, "_write_names", meanwhile):
        await share.back("Urlaub")
    # The changed task stays, and so does the name, so everyone still sees it
    rest = await items(hass, SHARED)
    assert [meta(i).get("no") for i in tasks(rest)] == ["neu"] and [e["n"] for e in names(rest)] == ["Urlaub", "Bens"]


async def test_shared_list_in_a_group(hass: HomeAssistant, anna) -> None:
    """Anna keeps a shared list in one of her groups: it follows when the list is shared, renamed by Ben, or gone."""
    app, share, _ = anna
    await app.async_check_shares()

    async def mine():
        return names(await items(hass, ANNA))

    await share("Hof / Garten", "Garten")
    assert await mine() == ["Haus", {"s": "Garten", "g": "Hof"}]
    await app.async_check_shares()
    old = {"Urlaub": ["anna", "ben"]}
    await shared_lists(hass, {**old, "Beete": ["ben", "anna"]})
    await app.async_check_shares()
    assert await mine() == ["Haus", {"s": "Beete", "g": "Hof"}]
    # Ben takes Anna out, or deletes it. The empty group stays
    await shared_lists(hass, {**old, "Beete": ["ben"]})
    await app.async_check_shares()
    assert await mine() == ["Haus", "Hof / "]
    # Another group while sharing, or none
    user = next(u for u in await hass.auth.async_get_users() if u.name == "Anna")

    async def to(group, lst, name):
        await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": "⚙ Listen", "description": json.dumps(["Haus", "Hof / ", "Amt / Pass", {"s": "Urlaub", "g": "Amt"}])}, blocking=True)
        await hass.services.async_call("todo_app", "share_list", {"list": lst, "name": name, "persons": ["person.ben"], "group": group}, blocking=True, context=Context(user_id=user.id))
        return await mine()

    assert await to("Hof", "Amt / Pass", "Pass") == ["Haus", {"s": "Pass", "g": "Hof"}, {"s": "Urlaub", "g": "Amt"}]
    assert await to("", "Amt / Pass", "Ausweis") == ["Haus", "Hof / ", {"s": "Urlaub", "g": "Amt"}]
    # Her own again, in the same group: the card names it
    await share.back("Urlaub", "Amt / Urlaub")
    assert await mine() == ["Haus", "Hof / ", "Amt / Urlaub"]
