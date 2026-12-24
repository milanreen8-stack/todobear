"""Diagnostics download: how TodoBear is set up and what it sees, without any item texts or names."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

from .const import (
    CONF_INBOX_PERSON,
    CONF_INBOX_SHOPPING,
    CONF_INBOX_SHOPPING_LISTS,
    CONF_INBOX_TASKS,
    CONF_INBOX_TASKS_LISTS,
    CONF_PERSON_LABEL,
    CONF_PERSONS,
    CONF_PUSH_PREFIX,
)

# Entity ids of lists too: they are made of names ("todo.tasks_anna")
REDACT = {
    CONF_PERSONS, CONF_PERSON_LABEL, CONF_INBOX_PERSON, CONF_PUSH_PREFIX,
    CONF_INBOX_SHOPPING, CONF_INBOX_SHOPPING_LISTS, CONF_INBOX_TASKS, CONF_INBOX_TASKS_LISTS,
}


def _list(hass: HomeAssistant, eid: str | None) -> dict[str, Any] | None:
    if not eid:
        return None
    st = hass.states.get(eid)
    ent = er.async_get(hass).async_get(eid)
    return {
        "platform": ent.platform if ent else None,
        "state": st.state if st else None,
        "features": st.attributes.get("supported_features") if st else None,
    }


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    app = entry.runtime_data
    data = app.data
    lists = {k: _list(hass, v) for k, v in data["lists"].items() if k != "persons"}
    persons = [
        {"own_list": _list(hass, app.person_list(pid)), "push_devices": len(app.notify_services(pid))}
        for pid in app.persons()
    ]
    issues: dict[str, int] = {}
    for iid in app.issues():
        kind = next((k for start, k in (("no_push_", "no_push_device"), ("restored_", "list_restored")) if iid.startswith(start)), "inbox_unavailable")
        issues[kind] = issues.get(kind, 0) + 1
    shared_at = float(data.get("shared_at") or 0)
    return {
        "options": async_redact_data(dict(entry.options), REDACT),
        "language": app.language,
        "country": hass.config.country,
        "lists": lists,
        "persons": persons,
        "inbox": [_list(hass, eid) for eid in sorted(app.inbox_watch())],
        "stores": len(app.stores()),
        "own_stores": len(data["stores"]),
        "learned": len(data["learned"]),
        "shared_words": len(data["shared"]),
        "outbox": len(data["outbox"]),
        "shared_at": datetime.fromtimestamp(shared_at, UTC).isoformat() if shared_at else None,
        "reminders_due": len(app.due),
        "data_format": data.get("format"),
        "myday_since": data.get("myday_since") or None,
        "myday_days": sum(len(days) for days in data.get("myday", {}).values()),
        "households": [
            {"role": h["role"], "state": a["state"], "there": a["on"], "waiting": a["waiting"], "offers": len(h["offers"]),
             "lists": [{"state": x["state"], "tasks": len(x["tasks"]), "deleted": len(x["gone"]), "to_write": len(x["apply"])} for x in h["lists"].values()]}
            for h, a in zip(data["households"].values(), app.households_attribute(), strict=True)
        ],
        "invites": len(data["invites"]),
        "issues": issues,
    }
