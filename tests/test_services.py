"""Who may call the actions of TodoBear: whoever may change the lists in Home Assistant itself."""

from __future__ import annotations

import pytest

from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import Unauthorized, UnknownUser

from .test_integration import add, install, items, meta, prepare

BEN = "todo.aufgaben_ben"
SHOP = "todo.einkauf"


async def calls(hass: HomeAssistant) -> list[tuple[str, dict]]:
    [item] = await items(hass, SHOP)
    return [
        ("update_shopping_item", {"item": item["uid"], "field": "quantity", "value": "2×"}),
        ("set_stores", {"stores": [{"n": "Markt"}]}),
        ("hide_cart", {}),
        ("archive_cart", {}),
        ("create_task", {"title": "Filter", "key": "filter", "target": "person.ben"}),
        ("create_task", {"title": "Filter", "key": "filter"}),
        ("complete_task", {"key": "filter"}),
    ]


async def ready(hass: HomeAssistant, tmp_path):
    await prepare(hass, tmp_path)
    app = (await install(hass)).runtime_data
    await add(hass, SHOP, "Milch", '⚙ {"n":"Milch","q":"","a":"Milchprodukte"}')
    return app


async def test_read_only(hass: HomeAssistant, tmp_path) -> None:
    """An account that may only read cannot write by way of TodoBear either."""
    app = await ready(hass, tmp_path)
    before = (await items(hass, SHOP), app.stores(), app.data["cart_hidden_until"])
    user = await hass.auth.async_create_user("Gast", group_ids=["system-read-only"])
    others = [
        ("share_list", {"list": "Haus", "persons": ["person.ben"]}), ("unshare_list", {"list": "Haus"}),
        ("invite_household", {"list": "Haus"}), ("cancel_invite", {"invite": "x"}), ("open_invitation", {"link": "x"}),
        ("offer_list", {"household": "x", "list": "Haus"}), ("offer_list", {"household": "x", "shopping": True}),
        ("answer_offer", {"household": "x", "offer": "x", "accept": True}), ("leave_household_list", {"list": "Haus"}),
        ("leave_household_list", {"shopping": "x"}), ("disconnect_household", {"household": "x"}),
    ]
    for who, error in ((user.id, Unauthorized), ("deleted", UnknownUser)):
        for name, data in [*await calls(hass), *others]:
            answer = hass.services.supports_response("todo_app", name).value == "only"
            with pytest.raises(error):
                await hass.services.async_call("todo_app", name, data, blocking=True, context=Context(user_id=who), return_response=answer)
    assert before == (await items(hass, SHOP), app.stores(), app.data["cart_hidden_until"]) and not await items(hass, BEN)


@pytest.mark.parametrize("who", ["Anna", "Wandtablet", None])
async def test_everyone_else(hass: HomeAssistant, tmp_path, who) -> None:
    """People, a wall display whose account belongs to nobody, and automations (no user), also for the list of another person."""
    app = await ready(hass, tmp_path)
    users = {u.name: u.id for u in await hass.auth.async_get_users()}
    if who and who not in users:
        users[who] = (await hass.auth.async_create_user(who, group_ids=["system-users"])).id
    for name, data in await calls(hass):
        await hass.services.async_call("todo_app", name, data, blocking=True, context=Context(user_id=users.get(who)))
    [task] = await items(hass, BEN)
    assert task["summary"] == "Filter" and task["status"] == "completed"
    assert meta((await items(hass, SHOP))[0])["q"] == "2×" and app.stores()[0]["n"] == "Markt" and app.data["cart_hidden_until"]
