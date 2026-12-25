"""TodoBear: tasks and shopping for Home Assistant, with a phone app.

Serves the cards and the phone app and loads the cards on every frontend page. Keeps the to-do lists it needs
(shopping, history, shared, one per person), sorts new shopping items, archives the cart at night, sends reminders
and takes over inbox lists (Alexa, Google Tasks).
"""

from __future__ import annotations

from pathlib import Path

from homeassistant.components import panel_custom
from homeassistant.components.frontend import add_extra_js_url, async_remove_panel, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType

from . import services
from .const import DOMAIN, LOG_KEY, PANEL_URL, URL_APP, URL_CARDS, URL_FRONTEND
from .files import FileView, ThumbView, UploadView
from .manager import ToDoApp
from .safety import remove_copies
from .views import BearsImageView, CardsView, ExportView, ManifestView

HERE = Path(__file__).parent
PLATFORMS = [Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type ToDoConfigEntry = ConfigEntry[ToDoApp]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the actions and the statistics command once."""
    services.async_register(hass)
    services.async_register_websocket(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ToDoConfigEntry) -> bool:
    """Start the app, serve the cards and the phone app, load the cards in the frontend."""
    data = hass.data.setdefault(DOMAIN, {})
    # Static paths and views cannot be removed again: register them once per Home Assistant run (reloads skip this)
    if not data.get("paths"):
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(URL_FRONTEND, str(HERE / "frontend"), cache_headers=False),
                StaticPathConfig(URL_APP, str(HERE / "app"), cache_headers=False),
            ]
        )
        hass.http.register_view(CardsView())
        hass.http.register_view(ManifestView())
        hass.http.register_view(BearsImageView())
        hass.http.register_view(ExportView())
        for view in (UploadView, FileView, ThumbView):
            hass.http.register_view(view())
        data["paths"] = True

    app = ToDoApp(hass, entry)
    await app.async_load()
    entry.runtime_data = app
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    await app.async_start()
    entry.async_on_unload(entry.add_update_listener(_options_changed))

    # The loader, not the cards themselves: new cards then need a reload, not a restart (views.CardsView)
    url = URL_CARDS
    add_extra_js_url(hass, url)
    data["cards_url"] = url
    # Own page in the sidebar; the phone and Windows apps show it in kiosk mode inside their shell (app/index.html)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name="todo-app-panel",
        module_url=url,
        sidebar_title="TodoBear",
        sidebar_icon="mdi:checkbox-marked-circle-outline",
        require_admin=False,
    )
    return True


async def _options_changed(hass: HomeAssistant, entry: ToDoConfigEntry) -> None:
    await entry.runtime_data.async_options_changed()


async def async_unload_entry(hass: HomeAssistant, entry: ToDoConfigEntry) -> bool:
    """Stop the app and stop loading the cards in the frontend."""
    entry.runtime_data.async_stop()
    await entry.runtime_data.async_save_log()
    async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
    url = hass.data.get(DOMAIN, {}).pop("cards_url", None)
    if url:
        remove_extra_js_url(hass, url)
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: ToDoConfigEntry) -> None:
    """The lists stay, their copies and the log of the tasks go."""
    await Store(hass, 1, LOG_KEY).async_remove()
    await hass.async_add_executor_job(remove_copies, Path(hass.config.path(".storage")))
