"""To Do: tasks and shopping for Home Assistant, with a phone app.

Serves the cards and the phone app and loads the cards on every frontend page. Keeps the to-do lists it needs
(shopping, history, shared, one per person), sorts new shopping items, archives the cart at night, sends reminders
and takes over inbox lists (Alexa, Google Tasks).
"""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import services
from .const import CARDS_FILE, DOMAIN, URL_APP, URL_FRONTEND
from .manager import ToDoApp

HERE = Path(__file__).parent
PLATFORMS = [Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type ToDoConfigEntry = ConfigEntry[ToDoApp]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the actions once."""
    services.async_register(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ToDoConfigEntry) -> bool:
    """Start the app, serve the cards and the phone app, load the cards in the frontend."""
    data = hass.data.setdefault(DOMAIN, {})
    # Static paths cannot be removed again: register them once per Home Assistant run (reloads skip this)
    if not data.get("paths"):
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(URL_FRONTEND, str(HERE / "frontend"), cache_headers=False),
                StaticPathConfig(URL_APP, str(HERE / "app"), cache_headers=False),
            ]
        )
        data["paths"] = True

    app = ToDoApp(hass, entry)
    await app.async_load()
    entry.runtime_data = app
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await app.async_start()
    entry.async_on_unload(entry.add_update_listener(_options_changed))

    integration = await async_get_integration(hass, DOMAIN)
    url = f"{URL_FRONTEND}/{CARDS_FILE}?v={integration.version}"
    add_extra_js_url(hass, url)
    data["cards_url"] = url
    return True


async def _options_changed(hass: HomeAssistant, entry: ToDoConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ToDoConfigEntry) -> bool:
    """Stop the app and stop loading the cards in the frontend."""
    entry.runtime_data.async_stop()
    url = hass.data.get(DOMAIN, {}).pop("cards_url", None)
    if url:
        remove_extra_js_url(hass, url)
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
