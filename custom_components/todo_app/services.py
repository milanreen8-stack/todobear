"""Actions (services) of To Do. Ordinary services, so users without admin rights can call them from the cards.
The statistics page reads its numbers over a WebSocket command (todo_app/statistics), open to every user too, and the
phone app reports the color of its surface the same way (todo_app/app_color)."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv

from .const import DOMAIN, SHOPPING_FIELDS
from .manager import ToDoApp

STORE = vol.Schema({vol.Required("n"): cv.string, vol.Optional("w"): [cv.string], vol.Optional("a"): [cv.string]}, extra=vol.ALLOW_EXTRA)


def _app(hass: HomeAssistant) -> ToDoApp:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="not_loaded")
    return entries[0].runtime_data


@websocket_api.websocket_command({vol.Required("type"): "todo_app/statistics"})
@websocket_api.async_response
async def ws_statistics(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Numbers per person for the statistics page (no titles), for every signed-in user."""
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        connection.send_error(msg["id"], "not_loaded", "TodoBear is not set up")
        return
    connection.send_result(msg["id"], await entries[0].runtime_data.async_statistics())


@websocket_api.websocket_command({vol.Required("type"): "todo_app/app_color", vol.Required("color"): vol.Match(r"^#[0-9a-fA-F]{6}$")})
@callback
def ws_app_color(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The phone app reports its surface in dark mode; the manifest gives it to Android for the gesture bar."""
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        connection.send_error(msg["id"], "not_loaded", "TodoBear is not set up")
        return
    app = entries[0].runtime_data
    app.set_app_color(msg["color"])
    connection.send_result(msg["id"], {"color": app.app_color})


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_statistics)
    websocket_api.async_register_command(hass, ws_app_color)


def async_register(hass: HomeAssistant) -> None:
    """Register all actions once (in async_setup)."""

    async def update_shopping_item(call: ServiceCall) -> None:
        await _app(hass).async_set_field(call.data["item"], SHOPPING_FIELDS[call.data["field"]], call.data.get("value"), call.data.get("list"))

    async def set_stores(call: ServiceCall) -> None:
        _app(hass).set_stores(call.data["stores"], call.data.get("default"), call.data.get("emoji"), call.data.get("name"))

    async def archive_cart(call: ServiceCall) -> ServiceResponse:
        return {"archived": await _app(hass).async_archive()}

    async def hide_cart(call: ServiceCall) -> None:
        _app(hass).hide_cart()

    async def create_task(call: ServiceCall) -> ServiceResponse:
        added = await _app(hass).async_create_task(
            call.data["title"], call.data["key"], call.data.get("note", ""), call.data.get("due_today", False),
            call.data.get("target"), call.data.get("list", ""),
        )
        return {"added": added}

    async def complete_task(call: ServiceCall) -> ServiceResponse:
        return {"completed": await _app(hass).async_complete_task(call.data["key"], call.context.user_id)}

    async def share_list(call: ServiceCall) -> ServiceResponse:
        moved = await _app(hass).async_share_list(
            call.context.user_id, call.data["list"], call.data.get("name") or call.data["list"], call.data["persons"]
        )
        return {"moved": moved}

    async def unshare_list(call: ServiceCall) -> ServiceResponse:
        moved = await _app(hass).async_unshare_list(call.context.user_id, call.data["list"], call.data.get("name") or call.data["list"])
        return {"moved": moved}

    async def invite_household(call: ServiceCall) -> ServiceResponse:
        return await _app(hass).async_invite_household(call.context.user_id, call.data["list"], call.data["shared"], call.data["shopping"])

    async def cancel_invite(call: ServiceCall) -> None:
        await _app(hass).async_cancel_invite(call.data["invite"])

    async def open_invitation(call: ServiceCall) -> ServiceResponse:
        return await _app(hass).async_open_invitation(call.context.user_id, call.data["link"])

    async def offer_list(call: ServiceCall) -> None:
        if call.data["shopping"]:
            await _app(hass).async_offer_shopping(call.context.user_id, call.data["household"])
            return
        await _app(hass).async_offer_list(call.context.user_id, call.data["household"], call.data["list"], call.data["shared"])

    async def answer_offer(call: ServiceCall) -> ServiceResponse:
        d = call.data
        return {"list": await _app(hass).async_answer_offer(call.context.user_id, d["household"], d["offer"], d["accept"], d["persons"], d.get("name") or "")}

    async def leave_household_list(call: ServiceCall) -> None:
        if shopping := call.data.get("shopping"):
            await _app(hass).async_leave_shopping(call.context.user_id, shopping)
        else:
            await _app(hass).async_leave_list(call.context.user_id, call.data.get("list", ""))

    async def disconnect_household(call: ServiceCall) -> None:
        await _app(hass).async_disconnect_household(call.context.user_id, call.data["household"])

    async def fetch_inbox(call: ServiceCall) -> None:
        await _app(hass).async_fetch_inbox()

    async def shopping_started(call: ServiceCall) -> ServiceResponse:
        return {"announced": await _app(hass).async_shopping_started(call.context.user_id, call.data.get("store") or "")}

    hass.services.async_register(
        DOMAIN, "update_shopping_item", update_shopping_item,
        schema=vol.Schema({
            vol.Required("item"): cv.string,
            vol.Required("field"): vol.In(list(SHOPPING_FIELDS)),
            vol.Optional("value"): vol.Any(cv.string, int, None),
            vol.Optional("list"): vol.Any(cv.entity_id, None),
        }),
    )
    hass.services.async_register(
        DOMAIN, "set_stores", set_stores,
        schema=vol.Schema({
            vol.Required("stores"): vol.All(cv.ensure_list, [STORE]),
            vol.Optional("default"): vol.Any(cv.string, None),
            vol.Optional("emoji"): vol.Any(cv.string, None),
            vol.Optional("name"): vol.Any(cv.string, None),
        }),
    )
    hass.services.async_register(DOMAIN, "archive_cart", archive_cart, supports_response=SupportsResponse.OPTIONAL)
    hass.services.async_register(DOMAIN, "hide_cart", hide_cart)
    hass.services.async_register(
        DOMAIN, "create_task", create_task,
        schema=vol.Schema({
            vol.Required("title"): cv.string,
            vol.Required("key"): cv.string,
            vol.Optional("note", default=""): vol.Any(cv.string, None),
            vol.Optional("due_today", default=False): cv.boolean,
            vol.Optional("target"): vol.Any(cv.entity_id, vol.In([""]), None),
            vol.Optional("list", default=""): vol.Any(cv.string, None),
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "complete_task", complete_task, schema=vol.Schema({vol.Required("key"): cv.string}),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "share_list", share_list,
        schema=vol.Schema({
            vol.Required("list"): cv.string,
            vol.Optional("name"): vol.Any(cv.string, None),
            vol.Required("persons"): vol.All(cv.ensure_list, [cv.entity_id]),
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, "unshare_list", unshare_list,
        schema=vol.Schema({vol.Required("list"): cv.string, vol.Optional("name"): vol.Any(cv.string, None)}),
        supports_response=SupportsResponse.OPTIONAL,
    )
    a_list = {
        vol.Optional("list", default=""): cv.string,
        vol.Optional("shared", default=False): cv.boolean,
        vol.Optional("shopping", default=False): cv.boolean,
    }
    hass.services.async_register(
        DOMAIN, "invite_household", invite_household, schema=vol.Schema(a_list), supports_response=SupportsResponse.ONLY,
    )
    hass.services.async_register(DOMAIN, "cancel_invite", cancel_invite, schema=vol.Schema({vol.Required("invite"): cv.string}))
    hass.services.async_register(
        DOMAIN, "open_invitation", open_invitation, schema=vol.Schema({vol.Required("link"): cv.string}),
        supports_response=SupportsResponse.ONLY,
    )
    hass.services.async_register(DOMAIN, "offer_list", offer_list, schema=vol.Schema({vol.Required("household"): cv.string, **a_list}))
    hass.services.async_register(
        DOMAIN, "answer_offer", answer_offer,
        schema=vol.Schema({
            vol.Required("household"): cv.string,
            vol.Required("offer"): cv.string,
            vol.Required("accept"): cv.boolean,
            vol.Optional("persons", default=[]): vol.All(cv.ensure_list, [cv.entity_id]),
            vol.Optional("name"): vol.Any(cv.string, None),
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(DOMAIN, "leave_household_list", leave_household_list, schema=vol.Schema({
        vol.Exclusive("list", "which"): cv.string, vol.Exclusive("shopping", "which"): cv.string,
    }))
    hass.services.async_register(DOMAIN, "disconnect_household", disconnect_household, schema=vol.Schema({vol.Required("household"): cv.string}))
    hass.services.async_register(DOMAIN, "fetch_inbox", fetch_inbox)
    hass.services.async_register(
        DOMAIN, "shopping_started", shopping_started,
        schema=vol.Schema({vol.Optional("store"): vol.Any(cv.string, None)}),
        supports_response=SupportsResponse.OPTIONAL,
    )
