"""Actions (services) of TodoBear. Ordinary services, so users without admin rights can call them from the cards.
The pages of the setup use WebSocket commands too (todo_app/setup and below), as only they know who is an admin.
The statistics page reads its numbers over a WebSocket command (todo_app/statistics), open to every user too, and the
phone app reports the color of its surface the same way (todo_app/app_color)."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol

from homeassistant.auth.permissions.const import POLICY_CONTROL
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError, Unauthorized, UnknownUser
from homeassistant.helpers import config_validation as cv

from .const import COLORS, DOMAIN, SHOPPING_FIELDS
from .manager import ToDoApp

STORE = vol.Schema({vol.Required("n"): cv.string, vol.Optional("w"): [cv.string], vol.Optional("a"): [cv.string]}, extra=vol.ALLOW_EXTRA)


def _app(hass: HomeAssistant) -> ToDoApp:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="not_loaded")
    return entries[0].runtime_data


async def _may_change(call: ServiceCall, hass: HomeAssistant, *lists: str | None) -> None:
    """The same check Home Assistant makes for its own to-do actions: an account that may not change these lists there may
    not do it here either. TodoBear writes to them in its own name, so nobody else would ask. Automations have no user.

    Not a check for a person: a wall display has an account without one and shows the shopping list, and a script
    started by one person may create a task for another."""
    if not call.context.user_id:
        return
    user = await hass.auth.async_get_user(call.context.user_id)
    if user is None:
        raise UnknownUser(context=call.context)
    for eid in lists:
        if eid and not user.permissions.check_entity(eid, POLICY_CONTROL):
            raise Unauthorized(context=call.context, entity_id=eid, permission=POLICY_CONTROL)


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


def _setup_command(schema: dict[Any, Any], admin: bool) -> Callable[[Callable[..., Awaitable[Any]]], Any]:
    """WebSocket command of the setup pages (onboarding.py); errors reach the page with their translation key."""

    def wrap(run: Callable[..., Awaitable[Any]]) -> Any:
        @websocket_api.async_response
        async def command(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
            # A ServiceValidationError is answered by Home Assistant itself, with its translation key
            connection.send_result(msg["id"], await run(_app(hass), connection.user, msg))

        return websocket_api.websocket_command(schema)(websocket_api.require_admin(command) if admin else command)

    return wrap


@_setup_command({vol.Required("type"): "todo_app/setup"}, admin=False)
async def ws_setup(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """Who am I, is the setup still open; for admins also people, push and voice lists."""
    return await app.async_setup_state(user)


@_setup_command({
    vol.Required("type"): "todo_app/setup_save",
    vol.Optional("persons"): [cv.entity_id],
    vol.Optional("shopping_push"): bool,
    vol.Optional("bears_push"): bool,
    vol.Optional("inbox_shopping_lists"): [cv.entity_id],
    vol.Optional("inbox_tasks_lists"): [cv.entity_id],
    vol.Optional("inbox_person"): cv.entity_id,
}, admin=True)
async def ws_setup_save(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """Save what the message names, the rest stays."""
    await app.async_save_setup({k: v for k, v in msg.items() if k not in ("id", "type")})
    return await app.async_setup_state(user)


@_setup_command({
    vol.Required("type"): "todo_app/set_person", vol.Required("person"): cv.entity_id, vol.Required("on"): bool,
    vol.Optional("delete", default=False): bool,
}, admin=True)
async def ws_set_person(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """Someone takes part or not any more; delete also removes their own tasks."""
    await app.async_set_person(msg["person"], msg["on"], msg["delete"])
    return await app.async_setup_state(user)


@_setup_command({
    vol.Required("type"): "todo_app/join", vol.Optional("person"): cv.entity_id, vol.Optional("name", default=""): cv.string,
}, admin=False)
async def ws_join(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """The calling user takes part."""
    return {"person": await app.async_join(user, msg.get("person"), msg["name"])}


@_setup_command({vol.Required("type"): "todo_app/set_color", vol.Required("color"): vol.In(COLORS)}, admin=False)
async def ws_set_color(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """The calling user chooses their profile color."""
    app.set_color(user.id, msg["color"])
    return await app.async_setup_state(user)


@_setup_command({
    vol.Required("type"): "todo_app/app_opened",
    vol.Required("url"): vol.All(cv.string, vol.Length(max=300), vol.Match(r"^https://[A-Za-z0-9.-]+(:\d{1,5})?\Z")),
}, admin=False)
async def ws_app_opened(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """The installed app on Android says at which address it runs, so that notifications open it (push.py)."""
    app.set_app(user.id, msg["url"])
    return {}


@_setup_command({vol.Required("type"): "todo_app/alexa_code", vol.Optional("account"): vol.All(cv.string, vol.Length(min=1))}, admin=True)
async def ws_alexa_code(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """Sign in to Alexa with a code (alexa.py), without an account: stop waiting for it. The page reads the rest from todo_app/setup."""
    if account := msg.get("account"):
        await app.alexa_code.async_start(account)
    else:
        app.alexa_code.cancel()
    return await app.async_setup_state(user)


@_setup_command({vol.Required("type"): "todo_app/log", vol.Required("entity_id"): cv.entity_id, vol.Required("item"): cv.string}, admin=False)
async def ws_log(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """What happened to a task (history.py), for people who see it."""
    return {"log": await app.async_log(user, msg["entity_id"], msg["item"])}


@_setup_command({
    vol.Required("type"): "todo_app/changed_at", vol.Required("entity_id"): cv.entity_id, vol.Required("item"): cv.string, vol.Required("at"): cv.datetime,
}, admin=False)
async def ws_changed_at(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """The next change of this item by this user was made at this time, without a connection."""
    app.async_changed_at(user.id, msg["entity_id"], msg["item"], msg["at"])
    return {}


@_setup_command({vol.Required("type"): "todo_app/search_files", vol.Required("query"): vol.All(cv.string, vol.Length(max=200))}, admin=False)
async def ws_search_files(app: ToDoApp, user: Any, msg: dict[str, Any]) -> dict[str, Any]:
    """Text in attached PDFs, at the tasks this person may see (files.py)."""
    return {"hits": await app.files.search(user, msg["query"])}


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    for command in (ws_setup, ws_setup_save, ws_set_person, ws_join, ws_set_color, ws_app_opened, ws_alexa_code, ws_log, ws_changed_at, ws_search_files):
        websocket_api.async_register_command(hass, command)
    websocket_api.async_register_command(hass, ws_statistics)
    websocket_api.async_register_command(hass, ws_app_color)


def async_register(hass: HomeAssistant) -> None:
    """Register all actions once (in async_setup)."""

    async def for_shopping(call: ServiceCall) -> ToDoApp:
        app = _app(hass)
        await _may_change(call, hass, app.list_id("shopping"))
        return app

    async def for_sharing(call: ServiceCall) -> ToDoApp:
        app = _app(hass)
        await _may_change(call, hass, app.list_id("shared"))
        return app

    async def update_shopping_item(call: ServiceCall) -> None:
        app = _app(hass)
        await _may_change(call, hass, call.data.get("list") or app.list_id("shopping"))
        await app.async_set_field(call.data["item"], SHOPPING_FIELDS[call.data["field"]], call.data.get("value"), call.data.get("list"))

    async def set_stores(call: ServiceCall) -> None:
        (await for_shopping(call)).set_stores(call.data["stores"], call.data.get("default"), call.data.get("emoji"), call.data.get("name"))

    async def archive_cart(call: ServiceCall) -> ServiceResponse:
        return {"archived": await (await for_shopping(call)).async_archive()}

    async def hide_cart(call: ServiceCall) -> None:
        (await for_shopping(call)).hide_cart()

    async def create_task(call: ServiceCall) -> ServiceResponse:
        app = _app(hass)
        await _may_change(call, hass, *app.task_targets(call.data.get("target")))
        added = await app.async_create_task(
            call.data["title"], call.data["key"], call.data.get("note", ""), call.data.get("due_today", False),
            call.data.get("target"), call.data.get("list", ""),
        )
        return {"added": added}

    async def complete_task(call: ServiceCall) -> ServiceResponse:
        app = _app(hass)
        await _may_change(call, hass, *app.task_lists())
        return {"completed": await app.async_complete_task(call.data["key"], call.context.user_id)}

    async def share_list(call: ServiceCall) -> ServiceResponse:
        moved = await (await for_sharing(call)).async_share_list(
            call.context.user_id, call.data["list"], call.data.get("name") or call.data["list"], call.data["persons"], call.data.get("group")
        )
        return {"moved": moved}

    async def unshare_list(call: ServiceCall) -> ServiceResponse:
        moved = await (await for_sharing(call)).async_unshare_list(call.context.user_id, call.data["list"], call.data.get("name") or call.data["list"])
        return {"moved": moved}

    async def invite_household(call: ServiceCall) -> ServiceResponse:
        return await (await for_sharing(call)).async_invite_household(call.context.user_id, call.data["list"], call.data["shared"], call.data["shopping"])

    async def cancel_invite(call: ServiceCall) -> None:
        await (await for_sharing(call)).async_withdraw_invite(call.context.user_id, call.data["invite"])

    async def open_invitation(call: ServiceCall) -> ServiceResponse:
        return await (await for_sharing(call)).async_open_invitation(call.context.user_id, call.data["link"])

    async def offer_list(call: ServiceCall) -> None:
        if call.data["shopping"]:
            await (await for_sharing(call)).async_offer_shopping(call.context.user_id, call.data["household"])
            return
        await (await for_sharing(call)).async_offer_list(call.context.user_id, call.data["household"], call.data["list"], call.data["shared"], call.data["people"])

    async def answer_offer(call: ServiceCall) -> ServiceResponse:
        d = call.data
        return {"list": await (await for_sharing(call)).async_answer_offer(call.context.user_id, d["household"], d["offer"], d["accept"], d["persons"], d.get("name") or "")}

    async def leave_household_list(call: ServiceCall) -> None:
        if shopping := call.data.get("shopping"):
            await (await for_sharing(call)).async_leave_shopping(call.context.user_id, shopping)
        else:
            await (await for_sharing(call)).async_leave_list(call.context.user_id, call.data.get("list", ""))

    async def disconnect_household(call: ServiceCall) -> None:
        await (await for_sharing(call)).async_disconnect_household(call.context.user_id, call.data["household"])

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
            vol.Optional("group"): vol.Any(cv.string, None),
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
    hass.services.async_register(DOMAIN, "offer_list", offer_list, schema=vol.Schema({
        vol.Required("household"): cv.string, **a_list, vol.Optional("people", default=[]): vol.All(cv.ensure_list, [cv.string]),
    }))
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
