"""To Do: tasks and shopping for Home Assistant, with a phone app.

Stage 2 (skeleton): serves the cards and the phone app and loads the cards on every frontend page, so no dashboard
resource has to be added by hand. Lists, people and push follow in the next stage.
"""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.loader import async_get_integration

from .const import CARDS_FILE, DOMAIN, URL_APP, URL_FRONTEND

HERE = Path(__file__).parent


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Serve the cards and the phone app, load the cards in the frontend."""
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

    integration = await async_get_integration(hass, DOMAIN)
    url = f"{URL_FRONTEND}/{CARDS_FILE}?v={integration.version}"
    add_extra_js_url(hass, url)
    data["cards_url"] = url
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Stop loading the cards in the frontend."""
    url = hass.data.get(DOMAIN, {}).pop("cards_url", None)
    if url:
        remove_extra_js_url(hass, url)
    return True
