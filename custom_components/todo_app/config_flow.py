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
    CONF_PERSONS,
    CONF_PUSH_PREFIX,
    DOMAIN,
)

PEOPLE = (CONF_PERSONS, CONF_PERSON_LABEL, CONF_PUSH_PREFIX)
INBOX = (CONF_INBOX_SHOPPING, CONF_INBOX_TASKS, CONF_INBOX_PERSON)


def _fields(keys: tuple[str, ...], current: dict[str, Any]) -> vol.Schema:
    selectors = {
        CONF_PERSONS: EntitySelector(EntitySelectorConfig(domain="person", multiple=True)),
        CONF_PERSON_LABEL: LabelSelector(),
        CONF_PUSH_PREFIX: TextSelector(),
        CONF_INBOX_SHOPPING: LabelSelector(),
        CONF_INBOX_TASKS: LabelSelector(),
        CONF_INBOX_PERSON: EntitySelector(EntitySelectorConfig(domain="person")),
    }
    return vol.Schema({vol.Optional(k, description={"suggested_value": current.get(k)}): selectors[k] for k in keys})


def _clean(user_input: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in user_input.items() if v not in (None, "", [])}


def _no_people(data: dict[str, Any]) -> dict[str, str]:
    return {} if data.get(CONF_PERSONS) or data.get(CONF_PERSON_LABEL) else {"base": "no_people"}


class ToDoConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up TodoBear (one instance): who uses it, then the inbox lists."""

    VERSION = 1

    def __init__(self) -> None:
        self._options: dict[str, Any] = {}

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Who uses the app: chosen people (default: everyone with a phone) or a label, and the push prefix."""
        errors: dict[str, str] = {}
        if user_input is not None:
            self._options = _clean(user_input)
            errors = _no_people(self._options)
            if not errors:
                return await self.async_step_inbox()
        suggested = self._options or {
            CONF_PERSONS: sorted(s.entity_id for s in self.hass.states.async_all("person") if s.attributes.get("device_trackers"))
        }
        return self.async_show_form(step_id="user", data_schema=_fields(PEOPLE, suggested), errors=errors)

    async def async_step_inbox(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Lists to empty into the app (Alexa, Google Tasks) and who gets tasks that name nobody."""
        if user_input is not None:
            return self.async_create_entry(title="TodoBear", data={}, options=self._options | _clean(user_input))
        return self.async_show_form(step_id="inbox", data_schema=_fields(INBOX, self._options))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return ToDoOptionsFlow()


class ToDoOptionsFlow(OptionsFlow):
    """People, push prefix and inbox lists."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        current = dict(self.config_entry.options)
        if user_input is not None:
            data = _clean(user_input)
            errors = _no_people(data)
            if not errors:
                return self.async_create_entry(data=data)
            current = data
        return self.async_show_form(step_id="init", data_schema=_fields(PEOPLE + INBOX, current), errors=errors)
