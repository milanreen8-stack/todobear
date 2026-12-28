"""The shopping list of one household, used by another one too (household_shopping.py). Two Home Assistants as in
test_households.py: a owns the list, b is the guest."""

from __future__ import annotations

import asyncio
from unittest.mock import patch

import pytest

from homeassistant.core import Context
from homeassistant.exceptions import ServiceValidationError

from custom_components.todo_app import household_shopping, households, merge

from .test_households import Home, look, soon, two  # noqa: F401
from .test_integration import add, items, meta

OWN, MIRROR = "todo.einkauf", "todo.einkauf_test_home"
STORES = [{"n": "Hofladen", "w": ["hof"], "a": ["Obst & Gemüse"]}, {"n": "Baumarkt", "w": ["bau"], "a": []}]


async def todo(home: Home, eid: str, service: str, **data) -> None:
    await home.hass.services.async_call("todo", service, {"entity_id": eid, **data}, blocking=True, context=Context(user_id=home.user))


async def names(home: Home, eid: str) -> dict:
    return {m["n"]: (i, m) for i in await items(home.hass, eid) if (m := meta(i))}


async def together(two, same=("n", "q", "l", "a", "u")) -> dict:  # noqa: F811
    """Until both lists show the same several times in a row. Returns the owner's."""
    calm = 0
    for _ in range(400):
        await look(two)
        await asyncio.sleep(0.02)
        a, b = await names(two.a, OWN), await names(two.b, two.mirror)
        flat = lambda d: sorted((*(str(m.get(k) or "") for k in same), i["status"]) for i, m in d.values())  # noqa: E731
        waiting = any(h["out"] for x in (two.a, two.b) for h in x.app.data["households"].values())
        calm = calm + 1 if flat(a) == flat(b) and not waiting else 0
        if calm == 4:
            return a
    raise AssertionError(f"no agreement: {flat(a)} {flat(b)}")


@pytest.fixture
async def shop(two):  # noqa: F811
    a, b = two.a, two.b
    await a.call("set_stores", stores=STORES, default="Hofladen", emoji="🥕")
    await add(a.hass, OWN, "Milch 2×")
    await add(a.hass, OWN, "Schrauben Baumarkt")
    await add(b.hass, OWN, "Geheim")
    await a.hass.async_block_till_done()
    await b.hass.async_block_till_done()
    link = (await a.call("invite_household", shopping=True))["link"]
    got = await b.call("open_invitation", link=link)
    two.offer = got["offers"][0]
    two.mirror = MIRROR
    called = (await b.call("answer_offer", household=got["household"], offer=two.offer["id"], accept=True))["list"]
    assert called == two.offer["name"]
    await soon(lambda: a.app._shop_lists("own"))
    await together(two)
    return two


def theirs(home: Home) -> dict:
    return home.hass.states.get("sensor.todobear_einkauf").attributes["households"][0]


async def test_guest_sees_the_list_and_its_stores(shop) -> None:
    a, b = shop.a, shop.b
    assert shop.offer["shop"] == 1 and shop.offer["count"] == 2 and shop.offer["name"] == "Einkauf test home"
    assert set(await names(b, MIRROR)) == {"Milch", "Schrauben"}
    await soon(lambda: [s["n"] for s in theirs(b)["shop_theirs"]["stores"]] == ["Hofladen", "Baumarkt"])
    t = theirs(b)["shop_theirs"]
    assert (t["list"], t["default"], t["emoji"], t["who"]) == (MIRROR, "Hofladen", "🥕", ["Anna", "Ben"])
    assert theirs(a)["shop"]["on"] and theirs(a)["lists"] == {} and theirs(b)["lists"] == {}
    # The guest's own list is neither changed nor shown over there
    assert set(await names(b, OWN)) == {"Geheim"} and "Geheim" not in str(await items(a.hass, OWN))
    # A change of the stores arrives without anything else happening
    await a.call("set_stores", stores=STORES[:1], default="Hofladen")
    await soon(lambda: [s["n"] for s in theirs(b)["shop_theirs"]["stores"]] == ["Hofladen"])


async def test_owner_sorts_in_what_the_guest_types(shop) -> None:
    a, b = shop.a, shop.b
    a.app.data["learned"]["zitronen"] = "Baumarktgarten"
    with patch.object(household_shopping, "QUIET", 0.3):
        await todo(b, MIRROR, "add_item", item="3 Zitronen für Ben")
        await todo(b, MIRROR, "add_item", item="Milch")
        await todo(b, MIRROR, "add_item", item="Dübel bau")
        there = await together(shop)
        await soon(lambda: any("Neu von" in t for t in a.titles()))
    assert set(there) == {"Milch", "Schrauben", "Zitronen", "Dübel"}
    assert there["Milch"][1]["q"] == "3×"  # it was there: more of it
    z = there["Zitronen"][1]
    assert (z["q"], z["a"], z["p"], z["cp"], z["l"]) == ("3×", "Baumarktgarten", "person.ben", "h.Anna", "Hofladen")
    assert there["Dübel"][1]["l"] == "Baumarkt" and "raw" not in z
    back = (await names(b, MIRROR))["Zitronen"][1]
    assert (back["a"], back["p"], back["cp"]) == ("Baumarktgarten", "h.Ben", "person.anna")
    # One push to everyone there, however much it was; the guest hears nothing
    told = [p.data for p in a.pushes if "Neu von" in p.data["title"]]
    assert told and len({t["title"] for t in told}) == 1 and "Neu von Anna" in told[0]["title"] and "Zitronen 3×" in told[0]["message"]
    assert not any("Neu von" in t for t in b.titles())


async def test_changes_both_ways(shop) -> None:
    a, b = shop.a, shop.b
    item, m = (await names(b, MIRROR))["Milch"]
    await b.call("update_shopping_item", item=item["uid"], field="quantity", value="5×", list=MIRROR)
    await b.call("update_shopping_item", item=item["uid"], field="department", value="Milchprodukte", list=MIRROR)
    item, m = (await names(a, OWN))["Schrauben"]
    await todo(a, OWN, "remove_item", item=item["uid"])
    there = await together(shop)
    assert set(there) == {"Milch"} and (there["Milch"][1]["q"], there["Milch"][1]["a"]) == ("5×", "Milchprodukte")
    # Learning is for the household the list belongs to, by its own people
    assert "milch" not in b.app.data["learned"] and "milch" not in a.app.data["learned"]
    item, m = (await names(b, MIRROR))["Milch"]
    await todo(b, MIRROR, "update_item", item=item["uid"], status="completed", description=household_shopping.write_meta({**m, "x": "person.anna", "xt": "2026-12-23T10:00:00Z"}))
    there = await together(shop)
    assert there["Milch"][0]["status"] == "completed" and there["Milch"][1]["x"] == "h.Anna"
    # At night it goes into the history of the owner, and from both lists
    assert await a.app.async_archive() == 1
    assert await together(shop) == {} and await names(b, "todo.einkauf_historie") == {}


async def test_update_shopping_item_only_for_shopping_lists(shop) -> None:
    b = shop.b
    await add(b.hass, "todo.aufgaben_anna", "Rasen", '⚙ {"l":"Haus"}')
    item = next(i for i in await items(b.hass, "todo.aufgaben_anna") if i["summary"] == "Rasen")
    await b.call("update_shopping_item", item=item["uid"], field="name", value="Weg", list="todo.aufgaben_anna")
    assert any(i["summary"] == "Rasen" for i in await items(b.hass, "todo.aufgaben_anna"))


async def test_offline_both_sides(shop) -> None:
    a, b = shop.a, shop.b
    shop.service.off()
    await todo(b, MIRROR, "add_item", item="Brot")
    await todo(a, OWN, "add_item", item="Brot")
    await todo(a, OWN, "add_item", item="Käse")
    for x in (a, b):
        await x.hass.async_block_till_done()
        await x.app.async_sync_all()
    assert set(await names(b, MIRROR)) == {"Milch", "Schrauben", "Brot"}
    shop.service.off(False)
    there = await together(shop)
    assert set(there) == {"Milch", "Schrauben", "Brot", "Käse"} and there["Brot"][1]["q"] == "2×"


async def test_unavailable_list_is_not_deleted(shop) -> None:
    a, b = shop.a, shop.b
    state = b.hass.states.get(MIRROR)
    b.hass.states.async_set(MIRROR, "unavailable", state.attributes)
    await b.app.async_sync_all()
    b.hass.states.async_set(MIRROR, state.state, state.attributes)
    assert set(await together(shop)) == {"Milch", "Schrauben"}


async def test_ending_by_the_owner(shop) -> None:
    a, b = shop.a, shop.b
    await a.call("leave_household_list", shopping=theirs(a)["shop"]["id"])
    await soon(lambda: not b.hass.states.get(MIRROR))
    await soon(lambda: any(p.data["message"].startswith("Einkaufsliste von ") for p in b.pushes))
    assert set(await names(a, OWN)) == {"Milch", "Schrauben"} and set(await names(b, OWN)) == {"Geheim"}
    assert "shop" not in theirs(a) and "shop_theirs" not in theirs(b)


async def test_ending_by_deleting_the_mirror(shop) -> None:
    a, b = shop.a, shop.b
    entry = next(e for e in b.hass.config_entries.async_entries("local_todo") if e.data["todo_list_name"] == "Einkauf test home")
    await b.hass.config_entries.async_remove(entry.entry_id)
    await b.app.async_sync_all()
    await soon(lambda: not a.app._shop_lists("own"))
    assert set(await names(a, OWN)) == {"Milch", "Schrauben"}


async def test_never_takes_a_list_that_is_there(two) -> None:  # noqa: F811
    a, b = two.a, two.b
    await b.app._create_list("Einkauf test home")
    await add(b.hass, MIRROR, "Privat")
    got = await b.call("open_invitation", link=(await a.call("invite_household", shopping=True))["link"])
    called = (await b.call("answer_offer", household=got["household"], offer=got["offers"][0]["id"], accept=True))["list"]
    two.mirror = f"{MIRROR}_2"
    assert called == "Einkauf test home 2"
    await soon(lambda: a.app._shop_lists("own"))
    await together(two)
    assert "Privat" not in str(await items(a.hass, OWN))


async def test_both_directions_and_only_once(shop) -> None:
    a, b = shop.a, shop.b
    hid = theirs(a)["id"]
    with pytest.raises(ServiceValidationError):
        await a.call("offer_list", household=hid, shopping=True)
    await b.call("offer_list", household=hid, shopping=True)
    await soon(lambda: theirs(a)["offers"])
    await a.call("answer_offer", household=hid, offer=theirs(a)["offers"][0]["id"], accept=True)
    await soon(lambda: b.app._shop_lists("own"))
    eid = theirs(a)["shop_theirs"]["list"]
    for _ in range(200):
        await look(shop)
        await asyncio.sleep(0.02)
        if set(await names(a, eid)) == {"Geheim"}:
            break
    assert set(await names(a, eid)) == {"Geheim"} and set(await together(shop)) == {"Milch", "Schrauben"}


async def test_link_again(shop) -> None:
    """The shopping list is there already: a second link does not bring it a second time."""
    a, b = shop.a, shop.b
    got = await b.call("open_invitation", link=(await a.call("invite_household", shopping=True))["link"])
    assert got["offers"] == [] and got["household"] == theirs(b)["id"]
    assert all(len(h.app.data["households"]) == 1 and not h.app.data["invites"] for h in (a, b))
    assert len(b.app.mirrors()) == 1 and set(await together(shop)) == {"Milch", "Schrauben"}


async def test_other_side_is_updated_later(two) -> None:  # noqa: F811
    """An older version does not say what it can do: the offer waits here until it is updated."""
    a, b = two.a, two.b
    with patch.object(households, "ABILITIES", []):
        got = await b.call("open_invitation", link=(await a.call("invite_household", shopping=True))["link"])
        # Both run in this process: what the older one says is empty, and so is what the newer one says
        assert got["offers"] == []
        await soon(lambda: a.app.data["households"])
        await asyncio.sleep(0.1)
    x = next(iter(next(iter(a.app.data["households"].values()))["lists"].values()))
    assert x["unsent"] and theirs(b)["offers"] == [] and not theirs(a)["shop"]["on"] and not theirs(a)["can_shop"]
    two.service.off()
    two.service.off(False)
    await soon(lambda: theirs(b)["offers"])
    assert theirs(b)["offers"][0]["shop"] == 1 and theirs(a)["can_shop"]


def test_foreign_stores_are_checked() -> None:
    conf = household_shopping._conf({"stores": [{"n": "A", "w": "x", "a": ["B", 3]}, {"n": 5}, "no"], "default": 7, "emoji": "🥕"})
    assert conf == {"stores": [{"n": "A", "w": [], "a": ["B"]}], "default": "", "emoji": "🥕", "other": ""}
    assert merge.merge({}, {"done": [[1, "x"], [1, "a"]], "urgent": [True, [1, "a"]], "name": ["⚙", [1, "a"]]}, 5, merge.SHOP) == ([], [])
