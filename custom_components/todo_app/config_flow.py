"""Config and options flow for To Do."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    EntitySelector,
    EntitySelectorConfig,
    LabelSelector,
    TextSelector,
)

from .const import (
    CONF_INBOX_PERSON,
    CONF_INBOX_SHOPPING,
    CONF_INBOX_TASKS,
    CONF_PERSON_LABEL,
    CONF_PUSH_PREFIX,
    DOMAIN,
)


def _schema(current: dict[str, Any], full: bool) -> vol.Schema:
    def opt(key: str) -> vol.Optional:
        return vol.Optional(key, description={"suggested_value": current.get(key)})

    fields: dict[Any, Any] = {
        opt(CONF_PERSON_LABEL): LabelSelector(),
        opt(CONF_PUSH_PREFIX): TextSelector(),
    }
    if full:
        fields |= {
            opt(CONF_INBOX_SHOPPING): LabelSelector(),
            opt(CONF_INBOX_TASKS): LabelSelector(),
            opt(CONF_INBOX_PERSON): EntitySelector(EntitySelectorConfig(domain="person")),
        }
    return vol.Schema(fields)


def _clean(user_input: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in user_input.items() if v not in (None, "", [])}


class ToDoConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up To Do (one instance)."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Who uses the app, and the prefix for push notifications."""
        if user_input is not None:
            return self.async_create_entry(title="HA To Do", data={}, options=_clean(user_input))
        return self.async_show_form(step_id="user", data_schema=_schema({}, full=False))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return ToDoOptionsFlow()


class ToDoOptionsFlow(OptionsFlow):
    """People, push prefix and inbox lists."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data=_clean(user_input))
        return self.async_show_form(step_id="init", data_schema=_schema(dict(self.config_entry.options), full=True))
