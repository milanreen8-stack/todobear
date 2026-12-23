"""Talking to the service between two households (cloud/sync): invitations and the mailbox."""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import json
import logging
from typing import Any

import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import SYNC_URL
from .pairing import token_hash
from .shared import HEADERS

_LOGGER = logging.getLogger(__name__)

TIMEOUT = aiohttp.ClientTimeout(total=20)
# Largest message the service takes, in characters after sealing
MAX_MESSAGE = 256 * 1024


class Refused(Exception):
    """The service answered no: "reason" is its error (not_found, forbidden, ended, busy, limit …)."""

    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


async def _post(hass: HomeAssistant, path: str, body: dict[str, Any]) -> dict[str, Any]:
    async with async_get_clientsession(hass).post(f"{SYNC_URL}{path}", json=body, timeout=TIMEOUT, headers=HEADERS) as res:
        try:
            data = await res.json(content_type=None)
        except ValueError:
            data = None
        if res.status != 200 or not isinstance(data, dict):
            raise Refused(str(data.get("error")) if isinstance(data, dict) else f"http_{res.status}")
        return data


async def async_invite(hass: HomeAssistant, token: str, link_token: str) -> dict[str, Any]:
    """New mailbox: {box, until}."""
    return await _post(hass, "/v1/invite", {"a": token_hash(token), "b": token_hash(link_token)})


class Mailbox:
    """An open connection to a mailbox."""

    def __init__(self, ws: aiohttp.ClientWebSocketResponse) -> None:
        self._ws = ws

    async def say(self, **message: Any) -> None:
        await self._ws.send_str(json.dumps(message))

    async def hear(self) -> dict[str, Any] | None:
        """Next message of the service, None once the connection is closed."""
        while True:
            msg = await self._ws.receive()
            if msg.type is not aiohttp.WSMsgType.TEXT:
                return None
            try:
                data = json.loads(msg.data)
            except ValueError:
                continue
            if isinstance(data, dict):
                return data


@asynccontextmanager
async def async_open(hass: HomeAssistant, box: str, token: str) -> AsyncIterator[Mailbox]:
    try:
        async with asyncio.timeout(20):
            # Pings keep routers from dropping the idle connection and notice when it is dead
            ws = await async_get_clientsession(hass).ws_connect(
                f"{SYNC_URL}/v1/box/{box}", headers={**HEADERS, "Authorization": f"Bearer {token}"}, heartbeat=55, max_msg_size=2 * MAX_MESSAGE)
    except aiohttp.WSServerHandshakeError as err:
        raise Refused({403: "forbidden", 404: "not_found", 410: "ended", 429: "limit"}.get(err.status, f"http_{err.status}")) from err
    try:
        yield Mailbox(ws)
    finally:
        await ws.close()
