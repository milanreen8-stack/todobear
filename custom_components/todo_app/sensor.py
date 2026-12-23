"""Sensors of TodoBear: the configuration the cards read, and the reminders that are due."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, PANEL_URL
from .manager import ToDoApp


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddEntitiesCallback) -> None:
    app: ToDoApp = entry.runtime_data
    add([ShoppingSensor(app), RemindersSensor(app)])


class _Base(SensorEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, app: ToDoApp, key: str) -> None:
        self.app = app
        self._attr_translation_key = key
        self._attr_unique_id = f"{app.entry.entry_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, app.entry.entry_id)}, name="TodoBear", entry_type=DeviceEntryType.SERVICE,
            configuration_url=f"homeassistant://{PANEL_URL}",
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self.app.async_add_listener(self._update))

    @callback
    def _update(self) -> None:
        self.async_write_ha_state()


class ShoppingSensor(_Base):
    """Open shopping items; attributes are the configuration the cards use (stores, people, lists)."""

    _attr_icon = "mdi:cart-outline"
    _unrecorded_attributes = frozenset({"stores", "shops", "default", "emoji", "persons", "colors", "no_push", "lists", "cart_hidden_until", "other", "inbox", "panel", "files", "rename", "share", "households", "invites", "household_shop"})

    def __init__(self, app: ToDoApp) -> None:
        super().__init__(app, "shopping")

    @property
    def native_value(self) -> int:
        eid = self.app.list_id("shopping")
        st = self.hass.states.get(eid) if eid else None
        return int(st.state) if st and str(st.state).isdigit() else 0

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return self.app.config_attributes()


class RemindersSensor(_Base):
    """Reminders that are due (time reached, task still open)."""

    _attr_icon = "mdi:bell-ring-outline"
    _unrecorded_attributes = frozenset({"items"})

    def __init__(self, app: ToDoApp) -> None:
        super().__init__(app, "reminders_due")

    @property
    def native_value(self) -> int:
        return len(self.app.due)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"items": self.app.due}
