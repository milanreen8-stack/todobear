"""Signing in to Alexa with a short code that the person confirms on Amazon's own page.

The dialog of Alexa Devices asks for the password, fills in Amazon's sign-in pages and fails for some accounts although everything is right. Here
Amazon does the asking itself: TodoBear shows five characters, the person enters them at amazon.…/code, and Home Assistant
never sees a password. The result becomes an ordinary entry of Alexa Devices, which that integration then uses as always.

The way is described in https://github.com/chemelli74/aioamazondevices/issues/1405. Its library can't do this by itself yet, so
CodeLogin steps in at two private places of it. The version comes with Home Assistant and is a new one almost every month,
so not the version is checked but whether these places are there. If not, nothing goes to Amazon, the page says so
(frontend-src/aufgaben/alexa.js), and so does a repair notice with the version. Accounts connected with a password keep working, and are renewed with a code too.
"""

from __future__ import annotations

import asyncio
import logging
from pathlib import Path
from types import MappingProxyType
from typing import Any

from yarl import URL

from homeassistant.config_entries import SOURCE_REAUTH, SOURCE_USER, ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import aiohttp_client, issue_registry as ir
from homeassistant.helpers.storage import STORAGE_DIR
from homeassistant.requirements import async_get_integration_with_requirements

from .const import ALEXA, DOMAIN

_LOGGER = logging.getLogger(__name__)

# How long a code is valid and how often Amazon is asked whether it was confirmed, in seconds
DURATION, INTERVAL = 600, 5
# Layout of the entries of Alexa Devices written here, the integration brings them up to date itself
ENTRY_VERSION, ENTRY_MINOR = 1, 4
SITES = {
    "DE": "amazon.de", "AT": "amazon.de", "CH": "amazon.de", "GB": "amazon.co.uk", "IE": "amazon.co.uk", "FR": "amazon.fr",
    "IT": "amazon.it", "ES": "amazon.es", "NL": "amazon.nl", "BE": "amazon.com.be", "PL": "amazon.pl", "SE": "amazon.se",
    "CA": "amazon.ca", "AU": "amazon.com.au", "BR": "amazon.com.br", "MX": "amazon.com.mx", "IN": "amazon.in", "JP": "amazon.co.jp",
}


def site_of(hass: HomeAssistant) -> str:
    """The Amazon site of this household: by country, without one by language."""
    if country := hass.config.country:
        return SITES.get(country, "amazon.com")
    return "amazon.de" if hass.config.language.startswith("de") else "amazon.com"


# Repair notice: the library is not built the way CodeLogin needs it
ISSUE = "alexa_library"


class LibraryChanged(Exception):
    """The library no longer has the places where CodeLogin steps in."""


class OtherAccount(Exception):
    """Renewing, but the code was confirmed with another Amazon account."""


class CodeLogin:
    """One attempt: get a code, wait until it is confirmed, finish the way the library does."""

    def __init__(self, api: Any, site: str) -> None:
        # Replacing something that is not there would not fail: the library would go on to Amazon's sign-in pages, with an
        # empty password, again and again
        self._login = getattr(api, "login", None)
        self._http = getattr(api, "_http_wrapper", None)
        for part, name in ((self._http, "session_request"), (self._login, "login_mode_interactive"), (self._login, "_login_mode_interactive_oauth")):
            if not callable(getattr(part, name, None)):
                raise LibraryChanged(name)
        if not hasattr(self._login, "_serial"):
            raise LibraryChanged("_serial")
        self._request = self._http.session_request
        self._host = f"api.{site}"
        self._pair: dict[str, str] = {}
        self._asked = self._registered = False
        self.url = f"https://www.{site}/code"

    async def start(self) -> str:
        from aioamazondevices.const.http import AMAZON_DEVICE_TYPE

        _, resp = await self._request(
            method="POST",
            url=URL.build(scheme="https", host=self._host, path="/auth/create/codepair"),
            input_data={
                "code_data": {"device_serial": self._login._serial, "device_type": AMAZON_DEVICE_TYPE, "domain": "Device"},  # noqa: SLF001
                "code_properties": {"code_duration": str(DURATION), "code_length": "5"},
            },
            json_data=True,
        )
        # Not read through the library, it would write the secret half to its debug log
        answer = await resp.json(content_type=None)
        self._pair = {k: answer[k] for k in ("public_code", "private_code")}
        self._http.session_request = self._with_code
        self._login._login_mode_interactive_oauth = self._no_pages  # noqa: SLF001
        return self._pair["public_code"]

    async def _no_pages(self, _otp: str) -> dict[str, Any]:
        """Takes the place of Amazon's sign-in pages; _with_code replaces what they would have given."""
        return {"authorization_code": "", "code_verifier": b""}

    async def _with_code(self, method: str, url: URL, input_data: Any = None, *args: Any, **kwargs: Any) -> Any:
        """Every request of the library goes through unchanged, only the registration carries the code."""
        if url.path != "/auth/register":
            return await self._request(method, url, input_data, *args, **kwargs)
        self._asked = True
        body = {**input_data, "auth_data": {"code_pair": self._pair, "use_global_authentication": "true"}}
        log = logging.getLogger("aioamazondevices")
        before = log.level
        log.setLevel(max(before, logging.INFO))  # its debug log would show the secret half
        try:
            answer = await self._request(method, url.with_host(self._host), body, *args, **kwargs)
        finally:
            log.setLevel(before)
        self._registered = True
        return answer

    async def finish(self) -> dict[str, Any]:
        """Amazon refuses the registration until the code is confirmed. TimeoutError if that never happens."""
        from aioamazondevices.exceptions import CannotAuthenticate, CannotConnect

        async with asyncio.timeout(DURATION):
            while True:
                try:
                    return await self._login.login_mode_interactive("")
                except (CannotAuthenticate, CannotConnect) as err:
                    if self._registered:
                        raise
                    if not self._asked:
                        raise LibraryChanged("/auth/register") from err
                await asyncio.sleep(INTERVAL)


class AlexaCode:
    """The attempt of this household. state goes to the settings page: None, or {"state": waiting | expired | other_account | failed | no_code | library}."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self._entry = entry
        self._task: asyncio.Task[None] | None = None
        self.state: dict[str, str] | None = None
        self._library = ""

    def _changed(self, err: LibraryChanged) -> None:
        _LOGGER.error("Signing in to Alexa does not work with %s: %s is missing", self._library, err)
        self.state = {"state": "library"}
        ir.async_create_issue(
            self.hass, DOMAIN, ISSUE, is_fixable=False, severity=ir.IssueSeverity.WARNING,
            translation_key=ISSUE, translation_placeholders={"library": self._library},
        )

    def cancel(self) -> None:
        if self._task:
            self._task.cancel()
        self._task = self.state = None

    async def async_start(self, account: str) -> None:
        """Ask Amazon for a code and wait for it in the background, also while the page is closed."""
        self.cancel()
        try:
            # Installs the library in exactly the version Alexa Devices wants
            integration = await async_get_integration_with_requirements(self.hass, ALEXA)
            self._library = ", ".join(integration.requirements) or "aioamazondevices"
            from aioamazondevices.api import AmazonEchoApi
            from aioamazondevices.structures import AmazonSaveDataConfig

            attempt = CodeLogin(AmazonEchoApi(
                aiohttp_client.async_create_clientsession(self.hass), account, "",
                save_data=AmazonSaveDataConfig(path=Path(self.hass.config.path(STORAGE_DIR, ALEXA))),
            ), site_of(self.hass))
            code = await attempt.start()
        except LibraryChanged as err:
            self._changed(err)
            return
        except Exception:
            _LOGGER.exception("Amazon sent no code for signing in to Alexa")
            self.state = {"state": "no_code"}
            return
        self.cancel()  # a second start may have come in between
        self.state = {"state": "waiting", "code": code, "url": attempt.url}
        self._task = self._entry.async_create_background_task(self.hass, self._wait(attempt, account), "todo_app alexa code")

    async def _wait(self, attempt: CodeLogin, account: str) -> None:
        try:
            await self._write(await attempt.finish(), account)
        except TimeoutError:
            self.state = {"state": "expired"}
        except OtherAccount:
            self.state = {"state": "other_account"}
        except LibraryChanged as err:
            self._changed(err)
        except Exception:
            _LOGGER.exception("Signing in to Alexa with a code failed")
            self.state = {"state": "failed"}
        else:
            self.state = None
            ir.async_delete_issue(self.hass, DOMAIN, ISSUE)

    async def _write(self, login: dict[str, Any], account: str) -> None:
        """What the dialog of Alexa Devices stores, without a password. The same account keeps its entry."""
        entries = self.hass.config_entries
        user = login["customer_info"]["user_id"]
        data = {"username": account, "password": "", "login_data": login}
        if entry := entries.async_entry_for_domain_unique_id(ALEXA, user):
            entries.async_update_entry(entry, data={**entry.data, "login_data": login})
            for flow in entries.flow.async_progress_by_handler(ALEXA, match_context={"entry_id": entry.entry_id, "source": SOURCE_REAUTH}):
                entries.flow.async_abort(flow["flow_id"])
            await entries.async_reload(entry.entry_id)
            return
        if any(e.title == account for e in entries.async_entries(ALEXA)):
            raise OtherAccount
        await entries.async_add(ConfigEntry(
            data=data, discovery_keys=MappingProxyType({}), domain=ALEXA, version=ENTRY_VERSION, minor_version=ENTRY_MINOR,
            options={}, source=SOURCE_USER, subentries_data=(), title=account, unique_id=user,
        ))
