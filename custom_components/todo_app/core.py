"""What every part of the app uses: options, storage, listeners, reading and writing to-do lists."""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import logging
import uuid
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    CONF_SETUP_OPEN,
    STORAGE_KEY,
    STORAGE_MINOR,
    STORAGE_VERSION,
)
from .parser import (
    clean,
    department_now,
    departments_now,
    write_meta,
)
from .shared import split_shared


_LOGGER = logging.getLogger(__name__)


def now_iso() -> str:
    """Now as the cards write it (JavaScript toISOString)."""
    return dt_util.utcnow().isoformat(timespec="milliseconds").replace("+00:00", "Z")


def local_day(value: Any) -> str:
    """Local date (YYYY-MM-DD) of a timestamp as the cards or Home Assistant write it, or ""."""
    t = dt_util.parse_datetime(str(value or ""))
    return dt_util.as_local(t).date().isoformat() if t else ""


def available(state: Any) -> bool:
    return state is not None and state.state not in (STATE_UNAVAILABLE, STATE_UNKNOWN)


def _drop_st(m: dict[str, Any]) -> dict[str, Any]:
    """Format 2: the field "st" of tasks (always 0, never read) is gone."""
    m.pop("st", None)
    return m


def _split_chilled(m: dict[str, Any]) -> dict[str, Any]:
    """Format 3: the department for the whole fridge is now "Milchprodukte" and "Frische Theke"."""
    if isinstance(m.get("a"), str):
        m["a"] = department_now(m["a"], str(m.get("n") or ""))
    return m


# Steps that bring a ⚙ block from format n - 1 to n. A step leaves blocks it does not concern unchanged.
ITEM_STEPS: dict[int, Callable[[dict[str, Any]], dict[str, Any]]] = {2: _drop_st, 3: _split_chilled}


class AppStore(Store[dict[str, Any]]):
    """The integration's own data. Each addition raises STORAGE_MINOR and brings older data up here (data-format.md)."""

    async def _async_migrate_func(self, old_major: int, old_minor: int, old_data: dict[str, Any]) -> dict[str, Any]:
        if old_major != STORAGE_VERSION:
            raise NotImplementedError
        data = dict(old_data)
        if old_minor < 2:
            # 1.2: number of the ⚙ format the lists are in; data of 0.13 and older has blocks of format 1
            data.setdefault("format", 1)
        if old_minor < 3:
            # 1.3: color of the app's surface in dark mode (manifest, gesture bar on Android); empty = not reported yet
            data.setdefault("app_color", "")
        if old_minor < 4:
            # 1.4: month ("YYYY-MM") whose bears the push on the 1st has already announced
            data.setdefault("bears_sent", "")
        if old_minor < 5:
            # 1.5: who shares which list, as last seen (push to people who are new to one); None = not looked yet
            data.setdefault("shares", None)
        if old_minor < 6:
            # 1.6: households this one shares lists with (households.py)
            data.setdefault("households", {})
            data.setdefault("invites", {})
        # 1.7: lists of a household can be shopping lists ("shop", household_shopping.py). Older data has none
        if old_minor < 8:
            # 1.8: profile color of each person
            data.setdefault("colors", {})
        if old_minor < 9:
            # 1.9: lists brought back from their copy, and when (safety.py); reminders shown on phones (tasks.py)
            data.setdefault("restored", {})
            data.setdefault("notified", {})
        if old_minor < 10:
            # 1.10: who has which task of the shared lists (assigning.py); None = not looked yet
            data.setdefault("assigned", None)
        if old_minor < 11:
            # 1.11: who has TodoBear as an app on Android, and at which address (push.py)
            data.setdefault("apps", {})
        if old_minor < 12:
            # 1.12: mailboxes the service does not know to be over yet (households.py)
            data.setdefault("ended", {})
        if old_minor < 13:
            # 1.13: the department for the whole fridge is now two (stores, own and shared corrections)
            data["stores"] = [{**s, "a": departments_now(s.get("a") or [])} for s in data.get("stores") or []]
            data["learned"] = {w: department_now(d, w) for w, d in (data.get("learned") or {}).items()}
            data["shared"] = split_shared(data.get("shared") or {}, self.hass.config.language)
        return data


class Rerun:
    """Run a job now; calls while it runs make it run once more afterwards (no waiting, no pile-up)."""

    def __init__(self, hass: HomeAssistant, job: Callable[[], Any]) -> None:
        self.hass, self.job = hass, job
        self.running = self.again = False

    @callback
    def kick(self) -> None:
        if self.running:
            self.again = True
            return
        self.running = True
        self.hass.async_create_background_task(self._loop(), "todo_app job")

    async def _loop(self) -> None:
        try:
            while True:
                self.again = False
                try:
                    await self.job()
                except Exception:  # noqa: BLE001
                    _LOGGER.exception("TodoBear job failed")
                if not self.again:
                    break
        finally:
            self.running = False


class Core:
    """What every part of the app uses: options, storage, listeners, reading and writing to-do lists."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self._store = AppStore(hass, STORAGE_VERSION, STORAGE_KEY, minor_version=STORAGE_MINOR)
        self.data: dict[str, Any] = {}
        self.due: list[dict[str, str]] = []
        self._shop_lock = asyncio.Lock()
        self._lists_lock = asyncio.Lock()
        self._reminder_lock = asyncio.Lock()
        self._ready = False
        self._held: set[str] = set()  # lists whose file was lost and that are not back yet (safety.py)
        self._sharing = False
        self._inbox_lock = asyncio.Lock()
        self._handed: set[tuple[str, str, str]] = set()  # inbox items already here, but not yet deleted there
        self._unsubs: list[Callable[[], None]] = []
        self._listeners: list[Callable[[], None]] = []
        self._watched: set[str] = set()
        self._trips: dict[str, float] = {}
        self._unavailable_since: dict[str, float] = {}
        self._issues: dict[str, dict[str, str]] = {}
        # Reminders already shown as a notification in Home Assistant (person → tasks), see _notify_in_ha
        self._told: dict[str, set[str]] = {}
        # Reminders sent, but not noted in the list yet: (list, item, time)
        self._reminded: set[tuple[str, str, str]] = set()
        self._still_due: dict[str, set[str]] = {}  # list → tasks with a due reminder, at the last look
        self._no_push: list[str] | None = None
        self._writes: dict[str, Any] = {}  # own calls running right now: context → for whom (history.py)
        self._stats: tuple[float, dict[str, Any]] | None = None

    @property
    def language(self) -> str:
        return self.hass.config.language or "en"

    @property
    def options(self) -> dict[str, Any]:
        return {**self.entry.data, **self.entry.options}

    @property
    def setup_open(self) -> bool:
        """Fresh installation, nobody has said yet who takes part."""
        return bool(self.options.get(CONF_SETUP_OPEN))

    async def async_load(self) -> None:
        data = await self._store.async_load()
        self.data = {
            "stores": [],
            "default": "",
            "emoji": "",
            "learned": {},
            "lists": {"persons": {}},
            "cart_hidden_until": None,
            "install_id": uuid.uuid4().hex,
            "outbox": {},
            "shared": {},
            "shared_at": 0,
            "seeded": False,
            "myday": {},
            "myday_since": "",
            "myday_at": "",
            "format": 1,
            "app_color": "",
            "bears_sent": "",
            "shares": None,
            "households": {},
            "invites": {},
            "colors": {},
            "restored": {},
            "notified": {},
            "assigned": None,
            "apps": {},
            "ended": {},
            **(data or {}),
        }
        self.data["lists"].setdefault("persons", {})
        if not data or "install_id" not in data:
            self._save()

    @callback
    def _save(self) -> None:
        self._store.async_delay_save(lambda: self.data, 1)

    @callback
    def async_add_listener(self, update: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(update)
        return lambda: self._listeners.remove(update)

    @callback
    def _changed(self) -> None:
        for update in list(self._listeners):
            update()

    def list_id(self, key: str) -> str | None:
        return self.data["lists"].get(key)

    def person_list(self, pid: str) -> str | None:
        return self.data["lists"]["persons"].get(pid)

    def kept_lists(self) -> set[str]:
        """The lists that are copied (safety.py)."""
        lists = self.data["lists"]
        return {e for e in (*(lists.get(k) for k in ("shopping", "history", "shared")), *lists["persons"].values()) if e}

    async def _items(self, eid: str, status: list[str] | None = None) -> list[dict[str, Any]]:
        if not available(self.hass.states.get(eid)):
            return []
        data: dict[str, Any] = {"entity_id": eid}
        if status:
            data["status"] = status
        res = await self.hass.services.async_call("todo", "get_items", data, blocking=True, return_response=True)
        return list((res or {}).get(eid, {}).get("items", []))

    async def _todo(self, service: str, eid: str, *, who: Any = "ha", **data: Any) -> None:
        """Change a to-do list. "who" is for the log of the task (history.py): on whose behalf, None for what is no change
        to people."""
        data = {k: clean(v) if isinstance(v, str) else v for k, v in data.items()}
        context = Context()
        self._writes[context.id] = who
        try:
            await self.hass.services.async_call("todo", service, {"entity_id": eid, **data}, blocking=True, context=context)
        finally:
            del self._writes[context.id]

    async def list_items(self, eid: str) -> list[dict[str, Any]]:
        return await self._items(eid)

    async def update_item(self, eid: str, uid: str, meta: dict[str, Any], who: Any = "ha") -> None:
        await self._todo("update_item", eid, who=who, item=uid, description=write_meta(meta))

    def is_available(self, eid: str) -> bool:
        return available(self.hass.states.get(eid))

    def is_whole(self, eid: str) -> bool:
        """The list can be read and nothing is missing on it."""
        return self.is_available(eid) and eid not in self._held

    async def is_lost(self, eid: str) -> bool:
        """An empty list: not emptied by anyone, but its file is damaged (safety.py)."""
        return False
