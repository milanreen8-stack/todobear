"""Signing in to Alexa with a code (alexa.py). Amazon and the library of Alexa Devices are stand-ins."""

from __future__ import annotations

import asyncio
import sys
from types import ModuleType, SimpleNamespace
from typing import Any
from unittest.mock import patch

import pytest
from homeassistant.config_entries import ConfigEntryState, ConfigFlow, ConfigFlowResult
from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockModule, mock_config_flow, mock_integration, mock_platform
from yarl import URL

from custom_components.todo_app import alexa

from .test_onboarding import install, page, prepare  # noqa: F401

PAIR = {"public_code": "ABCDE", "private_code": "secret"}


class CannotAuthenticate(Exception):
    pass


class Amazon:
    """Answers like Amazon: the registration is refused until the code is confirmed."""

    def __init__(self) -> None:
        self.confirmed = self.down = self.broken = False
        self.asked = asyncio.Event()
        self.bodies: list[dict[str, Any]] = []
        self.hosts: set[str] = set()

    async def request(self, method: str, url: URL, input_data: Any = None, json_data: bool = False) -> tuple[None, Any]:
        self.hosts.add(url.host)
        if url.path == "/auth/create/codepair":
            answer = {} if self.down else PAIR

            async def json(content_type: Any) -> dict[str, str]:
                return answer
            return None, SimpleNamespace(json=json)
        if url.path == "/auth/register":
            self.bodies.append(input_data)
            self.asked.set()
            if not self.confirmed:
                raise CannotAuthenticate
        elif self.broken:
            raise CannotAuthenticate
        return None, None


@pytest.fixture
def amazon():
    """The parts of the library that alexa.py uses, with the order of its login."""
    server = Amazon()

    class Login:
        _serial = "SERIAL"

        def __init__(self, http: Any) -> None:
            self.http = http

        async def login_mode_interactive(self, otp: str) -> dict[str, Any]:
            data = await self._login_mode_interactive_oauth(otp)
            body = {"registration_data": {"device_serial": self._serial}, "auth_data": data}
            await self.http.session_request(method="POST", url=URL("https://api.amazon.com/auth/register"), input_data=body, json_data=True)
            await self.http.session_request(method="GET", url=URL("https://alexa.amazon.com/api/users/me"))
            return {"customer_info": {"user_id": "U1"}, "site": "https://www.amazon.de"}

        async def _login_mode_interactive_oauth(self, otp: str) -> dict[str, Any]:
            raise AssertionError("the sign-in pages are not used")

    class Api:
        def __init__(self, session: Any, account: str, password: str, *, save_data: Any) -> None:
            assert password == ""
            self._http_wrapper = SimpleNamespace(session_request=server.request)
            self.login = Login(self._http_wrapper)

    modules = {
        "aioamazondevices": {}, "aioamazondevices.api": {"AmazonEchoApi": Api}, "aioamazondevices.const": {},
        "aioamazondevices.const.http": {"AMAZON_DEVICE_TYPE": "TYPE"},
        "aioamazondevices.exceptions": {"CannotAuthenticate": CannotAuthenticate, "CannotConnect": ConnectionError},
        "aioamazondevices.structures": {"AmazonSaveDataConfig": SimpleNamespace},
    }
    fake = {}
    for name, content in modules.items():
        fake[name] = ModuleType(name)
        fake[name].__dict__.update(content)
    with patch.dict(sys.modules, fake), patch.object(alexa, "INTERVAL", 0.01), mock_config_flow("alexa_devices", Flow):
        yield server


class Flow(ConfigFlow):
    VERSION, MINOR_VERSION = alexa.ENTRY_VERSION, alexa.ENTRY_MINOR

    async def async_step_reauth(self, _data: Any) -> ConfigFlowResult:
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, _data: Any = None) -> ConfigFlowResult:
        return self.async_show_form(step_id="reauth_confirm")


async def ready(hass: HomeAssistant, tmp_path: Any) -> None:
    async def yes(*_: Any) -> bool:
        return True

    await prepare(hass, tmp_path)
    await install(hass, {"persons": ["person.anna"]})
    hass.config.country = "DE"
    mock_integration(hass, MockModule("alexa_devices", async_setup_entry=yes, async_unload_entry=yes))
    mock_platform(hass, "alexa_devices.config_flow", None)


async def until(admin: Any, state: str | None) -> dict[str, Any]:
    async with asyncio.timeout(10):
        while True:
            now = (await admin("setup"))["voice"]["alexa_devices"]
            if (now["code"] or {}).get("state") == state:
                return now
            await asyncio.sleep(0.01)


async def test_new_and_again(hass: HomeAssistant, tmp_path, page, amazon) -> None:  # noqa: F811
    """The code is shown, nothing is stored before it is confirmed; later the same account keeps its entry."""
    await ready(hass, tmp_path)
    admin = await page()
    state = await admin("alexa_code", account="anna@example.com")
    assert state["voice"]["alexa_devices"]["code"] == {"state": "waiting", "code": "ABCDE", "url": "https://www.amazon.de/code"}
    await asyncio.wait_for(amazon.asked.wait(), 10)
    assert not hass.config_entries.async_entries("alexa_devices")
    amazon.confirmed = True
    assert (await until(admin, None))["set_up"]
    [entry] = hass.config_entries.async_entries("alexa_devices")
    assert entry.state is ConfigEntryState.LOADED and entry.unique_id == "U1" and entry.title == "anna@example.com"
    assert dict(entry.data) == {"username": "anna@example.com", "password": "", "login_data": {"customer_info": {"user_id": "U1"}, "site": "https://www.amazon.de"}}
    assert amazon.bodies[-1] == {"registration_data": {"device_serial": "SERIAL"}, "auth_data": {"code_pair": PAIR, "use_global_authentication": "true"}}
    assert amazon.hosts == {"api.amazon.de", "alexa.amazon.com"}

    # Expired: the dialog Home Assistant opened closes, a password stored by the other way stays
    hass.config_entries.async_update_entry(entry, data={**entry.data, "password": "x", "login_data": {}})
    entry.async_start_reauth(hass)
    await hass.async_block_till_done()
    assert (await admin("setup"))["voice"]["alexa_devices"]["renew"]
    await admin("alexa_code", account="anna@example.com")
    assert (await until(admin, None))["renew"] is None
    assert hass.config_entries.async_entries("alexa_devices") == [entry]
    assert entry.data["password"] == "x" and entry.data["login_data"]["site"] == "https://www.amazon.de"

    # Renewed with another account by mistake: no second entry
    hass.config_entries.async_update_entry(entry, unique_id="U2")
    await admin("alexa_code", account="anna@example.com")
    await until(admin, "other_account")
    assert hass.config_entries.async_entries("alexa_devices") == [entry]


async def test_what_can_go_wrong(hass: HomeAssistant, tmp_path, page, amazon, hass_read_only_access_token) -> None:  # noqa: F811
    await ready(hass, tmp_path)
    admin = await page()
    assert await (await page(hass_read_only_access_token))("alexa_code", account="a@b.de") == "unauthorized"
    amazon.down = True
    assert (await admin("alexa_code", account="a@b.de"))["voice"]["alexa_devices"]["code"] == {"state": "no_code"}
    amazon.down = False
    with patch.object(alexa, "DURATION", 0.05):
        await admin("alexa_code", account="a@b.de")
        await until(admin, "expired")
    # Confirmed, but Amazon refuses what comes after it: no endless repeating
    amazon.confirmed = amazon.broken = True
    amazon.bodies.clear()
    await admin("alexa_code", account="a@b.de")
    await until(admin, "failed")
    assert len(amazon.bodies) == 1
    # Stopped: Amazon is not asked any more
    amazon.confirmed = False
    await admin("alexa_code", account="a@b.de")
    assert (await admin("alexa_code"))["voice"]["alexa_devices"]["code"] is None
    await asyncio.sleep(0.05)
    asked = len(amazon.bodies)
    await asyncio.sleep(0.1)
    assert len(amazon.bodies) == asked and not hass.config_entries.async_entries("alexa_devices")


@pytest.mark.parametrize("gone", ["pages", "http", "path"])
async def test_library_changed(hass: HomeAssistant, tmp_path, page, amazon, gone) -> None:  # noqa: F811
    """The library is not built as expected: no attempt with an empty password, a repair notice, and it goes once it works."""
    await ready(hass, tmp_path)
    admin = await page()
    api = sys.modules["aioamazondevices.api"].AmazonEchoApi
    pages = []

    def changed(*args: Any, **kwargs: Any) -> Any:
        it = api(*args, **kwargs)
        kind = type(it.login)
        if gone == "http":
            del it._http_wrapper
        elif gone == "pages":
            class Renamed:
                _serial = "SERIAL"

                async def login_mode_interactive(self, otp: str) -> None:
                    pages.append(otp)
                    raise CannotAuthenticate
            it.login = Renamed()
        else:
            class Moved(kind):
                async def login_mode_interactive(self, otp: str) -> None:
                    await self._login_mode_interactive_oauth(otp)
                    pages.append(otp)
                    raise CannotAuthenticate
            it.login = Moved(it._http_wrapper)
        return it

    issue = lambda: ir.async_get(hass).async_get_issue("todo_app", "alexa_library")  # noqa: E731
    with patch.object(sys.modules["aioamazondevices.api"], "AmazonEchoApi", changed):
        await admin("alexa_code", account="a@b.de")
        await until(admin, "library")
    assert len(pages) == (gone == "path") and not amazon.bodies
    assert issue().translation_placeholders == {"library": "aioamazondevices"}
    amazon.confirmed = True
    await admin("alexa_code", account="a@b.de")
    await until(admin, None)
    assert issue() is None


@pytest.mark.parametrize(("country", "language", "site"), [("DE", "en", "amazon.de"), ("US", "de", "amazon.com"), (None, "de", "amazon.de"), (None, "en", "amazon.com")])
async def test_site(hass: HomeAssistant, country, language, site) -> None:
    hass.config.country, hass.config.language = country, language
    assert alexa.site_of(hass) == site
