"""Config and options flow for TodoBear: people, voice assistants (Alexa, Google), then a word on the apps."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import section
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.network import NoURLAvailableError, get_url
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    LabelSelector,
    TextSelector,
)

from .const import (
    CONF_INBOX_PERSON,
    CONF_INBOX_SHOPPING,
    CONF_INBOX_SHOPPING_LISTS,
    CONF_INBOX_TASKS,
    CONF_INBOX_TASKS_LISTS,
    CONF_PERSON_LABEL,
    CONF_PERSONS,
    CONF_PUSH_PREFIX,
    CONF_SHOPPING_PUSH,
    CONF_BEARS_PUSH,
    DOMAIN,
    HA_SHOPPING,
    VOICE_PLATFORMS,
)

PEOPLE = (CONF_PERSONS, CONF_PERSON_LABEL, CONF_PUSH_PREFIX, CONF_SHOPPING_PUSH, CONF_BEARS_PUSH)
VOICE = (CONF_INBOX_SHOPPING_LISTS, CONF_INBOX_TASKS_LISTS, CONF_INBOX_PERSON)
LABELS = (CONF_INBOX_SHOPPING, CONF_INBOX_TASKS)
SECTION = "labels"

def _list_selector(platforms: tuple[str, ...]) -> EntitySelector:
    return EntitySelector(EntitySelectorConfig(filter=[{"domain": "todo", "integration": p} for p in platforms], multiple=True))


SHOPPING_PLATFORMS = (*VOICE_PLATFORMS, HA_SHOPPING)
SELECTORS: dict[str, Any] = {
    CONF_PERSONS: EntitySelector(EntitySelectorConfig(domain="person", multiple=True)),
    CONF_PERSON_LABEL: LabelSelector(),
    CONF_PUSH_PREFIX: TextSelector(),
    CONF_SHOPPING_PUSH: BooleanSelector(),
    CONF_BEARS_PUSH: BooleanSelector(),
    CONF_INBOX_SHOPPING_LISTS: _list_selector(SHOPPING_PLATFORMS),
    CONF_INBOX_TASKS_LISTS: _list_selector(VOICE_PLATFORMS),
    CONF_INBOX_PERSON: EntitySelector(EntitySelectorConfig(domain="person")),
    CONF_INBOX_SHOPPING: LabelSelector(),
    CONF_INBOX_TASKS: LabelSelector(),
}

TEXT = {
    "de": {
        "found": "✓ {name}: {n} Liste(n) gefunden",
        "empty": "{name} ist eingerichtet, zeigt aber keine Listen. Alexa-Listen gibt es ab Home Assistant 2026.7.",
        "add": "[{name} einrichten](/_my_redirect/config_flow_start?domain={domain})",
        "gemini": " (auch für Gemini-Aufgaben)",
        "assist": "✓ Assist: Einkaufsliste von Home Assistant gefunden",
        "assist_none": "✓ Assist: nichts einzurichten",
    },
    "en": {
        "found": "✓ {name}: {n} list(s) found",
        "empty": "{name} is set up but shows no lists. Alexa lists need Home Assistant 2026.7 or later.",
        "add": "[Set up {name}](/_my_redirect/config_flow_start?domain={domain})",
        "gemini": " (also for Gemini tasks)",
        "assist": "✓ Assist: shopping list of Home Assistant found",
        "assist_none": "✓ Assist: nothing to set up",
    },
}
NAMES = {"alexa_devices": "Alexa Devices", "google_tasks": "Google Tasks"}
# Links go into the texts as placeholders (translations must not contain URLs)
LINKS = {
    "console": "https://console.cloud.google.com/apis/library/tasks.googleapis.com",
    "redirect": "https://my.home-assistant.io/redirect/oauth",
}


def _app_url(hass: HomeAssistant) -> str:
    """Address of the phone app, the external one if there is one (for the iPhone, which opens it in Safari)."""
    try:
        return f"{get_url(hass, prefer_external=True)}/todo_app/app/index.html"
    except NoURLAvailableError:
        return "/todo_app/app/index.html"


# Switches that are on unless switched off
ON = (CONF_SHOPPING_PUSH, CONF_BEARS_PUSH)


def _fields(keys: tuple[str, ...], current: dict[str, Any]) -> dict[Any, Any]:
    return {
        vol.Optional(k, default=current.get(k, True)) if k in ON else vol.Optional(k, description={"suggested_value": current.get(k)}): SELECTORS[k]
        for k in keys
    }


def _labels_section(current: dict[str, Any]) -> dict[Any, Any]:
    return {vol.Optional(SECTION): section(vol.Schema(_fields(LABELS, current)), {"collapsed": not any(current.get(k) for k in LABELS)})}


def _clean(user_input: dict[str, Any]) -> dict[str, Any]:
    flat = {k: v for k, v in user_input.items() if k != SECTION} | dict(user_input.get(SECTION) or {})
    return {k: v for k, v in flat.items() if v not in (None, "", [])}


def _no_people(data: dict[str, Any]) -> dict[str, str]:
    return {} if data.get(CONF_PERSONS) or data.get(CONF_PERSON_LABEL) else {"base": "no_people"}


def _voice_lists(hass: HomeAssistant) -> dict[str, list[er.RegistryEntry]]:
    found: dict[str, list[er.RegistryEntry]] = {p: [] for p in SHOPPING_PLATFORMS}
    for e in er.async_get(hass).entities.values():
        if e.domain == "todo" and e.platform in found and not e.disabled_by:
            found[e.platform].append(e)
    return found


def _voice_defaults(hass: HomeAssistant, current: dict[str, Any], people: list[str], new: bool = False) -> dict[str, Any]:
    """Alexa's shopping list for shopping and its to-do list for tasks; Google lists are left to the user. When setting
    up also Home Assistant's own shopping list; later not, it may be in use on purpose."""
    found = _voice_lists(hass)
    alexa = found["alexa_devices"]
    defaults = {
        CONF_INBOX_SHOPPING_LISTS: [e.entity_id for e in alexa if e.translation_key == "shop"]
        + [e.entity_id for e in found[HA_SHOPPING] if new],
        CONF_INBOX_TASKS_LISTS: [e.entity_id for e in alexa if e.translation_key == "todo"],
        CONF_INBOX_PERSON: people[0] if people else None,
    }
    return {k: current[k] if k in current else defaults.get(k) for k in (*VOICE, *LABELS)}


def _voice_status(hass: HomeAssistant) -> dict[str, str]:
    """One line per voice integration: lists found, set up without lists, or a link to set it up."""
    t = TEXT["de" if (hass.config.language or "").lower().startswith("de") else "en"]
    found = _voice_lists(hass)
    set_up = {e.domain for e in hass.config_entries.async_entries()}
    lines = {}
    for platform, key in (("alexa_devices", "alexa"), ("google_tasks", "google")):
        name = NAMES[platform]
        if found[platform]:
            line = t["found"].format(name=name, n=len(found[platform]))
        elif platform in set_up:
            line = t["empty"].format(name=name)
        else:
            line = t["add"].format(name=name, domain=platform)
        lines[key] = line + (t["gemini"] if platform == "google_tasks" else "")
    lines["assist"] = t["assist" if found[HA_SHOPPING] else "assist_none"]
    return lines | LINKS


class ToDoConfigFlow(ConfigFlow, domain=DOMAIN):
    """Set up TodoBear (one instance)."""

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
                return await self.async_step_voice()
        suggested = self._options or {
            CONF_PERSONS: sorted(s.entity_id for s in self.hass.states.async_all("person") if s.attributes.get("device_trackers"))
        }
        return self.async_show_form(step_id="user", data_schema=vol.Schema(_fields(PEOPLE, suggested)), errors=errors)

    async def async_step_voice(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Alexa and Google lists to empty into the app; Alexa's are preselected."""
        if user_input is not None:
            return self.async_create_entry(
                title="TodoBear", data={}, options=self._options | _clean(user_input), description="apps",
                description_placeholders={"app": _app_url(self.hass)},
            )
        current = _voice_defaults(self.hass, {}, self._options.get(CONF_PERSONS) or [], new=True)
        return self.async_show_form(
            step_id="voice",
            data_schema=vol.Schema(_fields(VOICE, current) | _labels_section(current)),
            description_placeholders=_voice_status(self.hass),
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return ToDoOptionsFlow()


class ToDoOptionsFlow(OptionsFlow):
    """Configure: people and push, voice assistants, how to set up Alexa and Google Tasks, apps."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(step_id="init", menu_options=["people", "voice", "assistants", "apps"])

    def _save(self, keys: tuple[str, ...], data: dict[str, Any]) -> ConfigFlowResult:
        kept = {k: v for k, v in self.config_entry.options.items() if k not in keys}
        return self.async_create_entry(data=kept | data)

    async def async_step_people(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        current = dict(self.config_entry.options)
        if user_input is not None:
            data = _clean(user_input)
            errors = _no_people(data)
            if not errors:
                return self._save(PEOPLE, data)
            current = data
        return self.async_show_form(step_id="people", data_schema=vol.Schema(_fields(PEOPLE, current)), errors=errors)

    async def async_step_voice(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self._save((*VOICE, *LABELS), _clean(user_input))
        opts = dict(self.config_entry.options)
        current = _voice_defaults(self.hass, opts, opts.get(CONF_PERSONS) or [])
        return self.async_show_form(
            step_id="voice",
            data_schema=vol.Schema(_fields(VOICE, current) | _labels_section(current)),
            description_placeholders=_voice_status(self.hass),
        )

    async def async_step_assistants(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Instructions for Alexa and Google Tasks, with what was found and links to set them up."""
        return self.async_abort(reason="assistants", description_placeholders=_voice_status(self.hass))

    async def async_step_apps(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_abort(reason="apps", description_placeholders={"app": _app_url(self.hass)})
