"""Runtime of To Do: lists, shopping classification, archive, reminders, push and inbox lists.

All list contents stay in ordinary to-do entities (Local To-do by default). Items carry their details as a JSON block
in the description ("⚙ {...}"), which the cards read and write as well.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from datetime import date, datetime, timedelta
import json
import logging
import random
import re
import time
import uuid
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.config_entries import SOURCE_USER, ConfigEntry
from homeassistant.const import EVENT_STATE_CHANGED, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import device_registry as dr, entity_registry as er, issue_registry as ir
from homeassistant.helpers.event import async_call_later, async_track_time_change, async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util, slugify

from .const import (
    ACTION_ADD,
    ACTION_DONE,
    ACTION_LATER,
    ACTION_TOMORROW,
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
    PANEL_URL,
    STORAGE_KEY,
    STORAGE_MINOR,
    STORAGE_VERSION,
    ITEM_FORMAT,
    URL_BEARS,
)
from . import bears
from .files import MAX_FILE, MAX_TASK, TaskFiles
from .lexicon import lex
from .shared import async_exchange, dept_name, shareable
from .parser import (
    MARKER,
    default_store,
    display,
    merge_quantity,
    note_text,
    parse_item,
    parse_task,
    read_meta,
    same_item,
    shopping_from_task,
    stores_or_default,
    write_meta,
)

_LOGGER = logging.getLogger(__name__)
INBOX_LISTS = {CONF_INBOX_SHOPPING: CONF_INBOX_SHOPPING_LISTS, CONF_INBOX_TASKS: CONF_INBOX_TASKS_LISTS}

SOURCES = ("source:",)
INBOX_INTERVAL = timedelta(minutes=2)
# "… is out shopping": more than TRIP_ITEMS checked off by one person within TRIP_WINDOW, at most once per TRIP_QUIET
TRIP_ITEMS = 3
TRIP_WINDOW = timedelta(minutes=5)
TRIP_QUIET = timedelta(hours=2)
# A chosen inbox list that is unavailable this long gets a repair notice
INBOX_GRACE = timedelta(hours=1)
# Local To-do and most other to-do lists can store a due date (TodoListEntityFeature.SET_DUE_DATE_ON_ITEM)
FEATURE_DUE_DATE = 16


# Who checked off a task (⚙ x) when it was done by an automation rather than a person
DONE_BY_HA = "ha"
# My Day per person and day ([planned, done]) is kept this long; statistics are computed again after this many seconds
MYDAY_KEEP = timedelta(days=800)
STATS_CACHE = 60


def _now_iso() -> str:
    """Now as the cards write it (JavaScript toISOString)."""
    return dt_util.utcnow().isoformat(timespec="milliseconds").replace("+00:00", "Z")


def _sync_due(m: dict[str, Any], item: dict[str, Any]) -> tuple[bool, dict[str, Any]]:
    """Keep the to-do item's own due date in step with the app's (⚙ d); ⚙ dn is the date last in step.

    Returns (⚙ block changed, extra fields for update_item). A date set in Home Assistant's own view is taken over.
    An item without its own date gets the app's again: that is how a task moved to another list arrives, so a date
    cleared only in Home Assistant's own view comes back.
    """
    native = str(item.get("due") or "")[:10]
    mine = str(m.get("d") or "")[:10]
    last = m.get("dn")
    if last is not None and native and native != last:
        m["d"] = m["dn"] = native
        return True, {}
    if mine == native:
        if last != mine and (mine or last is not None):
            m["dn"] = mine
            return True, {}
        return False, {}
    if not mine and last is None:
        m["d"] = m["dn"] = native
        return True, {}
    m["dn"] = mine
    return True, {"due_date": mine or None}


def _local_day(value: Any) -> str:
    """Local date (YYYY-MM-DD) of a timestamp as the cards or Home Assistant write it, or ""."""
    t = dt_util.parse_datetime(str(value or ""))
    return dt_util.as_local(t).date().isoformat() if t else ""


def _available(state: Any) -> bool:
    return state is not None and state.state not in (STATE_UNAVAILABLE, STATE_UNKNOWN)


class _Store(Store[dict[str, Any]]):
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
        return data


def _drop_st(m: dict[str, Any]) -> dict[str, Any]:
    """Format 2: the field "st" of tasks (always 0, never read) is gone."""
    m.pop("st", None)
    return m


# Steps that bring a ⚙ block from format n - 1 to n. A step leaves blocks it does not concern unchanged.
ITEM_STEPS: dict[int, Callable[[dict[str, Any]], dict[str, Any]]] = {2: _drop_st}


class _Rerun:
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
                    _LOGGER.exception("To Do job failed")
                if not self.again:
                    break
        finally:
            self.running = False


class ToDoApp:
    """Lists, sorting, reminders, inbox and push for one config entry."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self._store = _Store(hass, STORAGE_VERSION, STORAGE_KEY, minor_version=STORAGE_MINOR)
        self.data: dict[str, Any] = {}
        self.due: list[dict[str, str]] = []
        self._shop_lock = asyncio.Lock()
        self._lists_lock = asyncio.Lock()
        self._ready = False
        self._sharing = False
        self._inbox_lock = asyncio.Lock()
        self._unsubs: list[Callable[[], None]] = []
        self._listeners: list[Callable[[], None]] = []
        self._watched: set[str] = set()
        self._classify = _Rerun(hass, self._shopping_changed)
        self._trips: dict[str, float] = {}
        self._unavailable_since: dict[str, float] = {}
        self._issues: dict[str, dict[str, str]] = {}
        self._inbox = _Rerun(hass, self.async_fetch_inbox)
        # Reminders already shown as a notification in Home Assistant (person → tasks), see _notify_in_ha
        self._told: dict[str, set[str]] = {}
        self._no_push: list[str] | None = None
        self._stats: tuple[float, dict[str, Any]] | None = None
        self.files = TaskFiles(self)

    # ------------------------------------------------------------------ basics

    @property
    def language(self) -> str:
        return self.hass.config.language or "en"

    @property
    def options(self) -> dict[str, Any]:
        return {**self.entry.data, **self.entry.options}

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

    # ------------------------------------------------------------------ lifecycle

    async def async_start(self) -> None:
        """Hook up timers and listeners; lists are checked once Home Assistant has started."""
        self._unsubs += [
            async_track_time_change(self.hass, self._minute, second=0),
            async_track_time_change(self.hass, self._night, hour=3, minute=30, second=0),
            async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=20),
            async_track_time_change(self.hass, self._bears_tick, hour=18, minute=0, second=10),
            # Shared learning once a day, at a minute of its own per installation so the service is not hit at once
            async_track_time_change(self.hass, self._share_tick, hour=4, minute=int(self.data["install_id"][:4], 16) % 60, second=0),
            async_track_time_interval(self.hass, self._inbox_tick, INBOX_INTERVAL),
            self.hass.bus.async_listen(EVENT_STATE_CHANGED, self._on_state, event_filter=self._state_filter),
            self.hass.bus.async_listen("mobile_app_notification_action", self._on_push_action),
            self.hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, self._on_registry),
        ]
        self._unsubs.append(async_at_started(self.hass, self._started))

    async def _started(self, _hass: HomeAssistant) -> None:
        await self.async_ensure_lists()
        self._ready = True
        self._watch()
        self._classify.kick()
        await self.async_check_reminders()
        self._check_issues()
        await self._myday_catch_up()
        await self._migrate_items()
        if not self.data["seeded"]:
            # Corrections learned before shared learning existed go out with the first exchange
            for word, department in self.data["learned"].items():
                if pair := shareable(word, department, self.language):
                    self.data["outbox"][pair[0]] = pair[1]
            self.data["seeded"] = True
            self._save()
        if dt_util.utcnow().timestamp() - float(self.data["shared_at"] or 0) > 20 * 3600:
            self._unsubs.append(async_call_later(self.hass, 120, self._share_tick))
        if (now := dt_util.now()).day == 1 and now.hour >= 18:
            # Started on the 1st after 18:00: the bears of the month follow once the phones are back
            self._unsubs.append(async_call_later(self.hass, 90, self._bears_tick))

    @callback
    def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        # Repair notices are checked again after the next start
        for iid in self._issues:
            ir.async_delete_issue(self.hass, DOMAIN, iid)
        self._issues.clear()
        for pid in self._told:
            persistent_notification.async_dismiss(self.hass, f"todo_app_due_{slugify(pid)}")
        self._told = {}

    @callback
    def _minute(self, _now: datetime) -> None:
        self.hass.async_create_task(self.async_check_reminders(), eager_start=True)
        self._check_issues()

    @callback
    def _night(self, _now: datetime) -> None:
        self.hass.async_create_task(self.async_archive(), eager_start=True)
        self.hass.async_create_task(self.files.clean_up(), eager_start=True)

    @callback
    def _midnight(self, _now: datetime) -> None:
        self.hass.async_create_task(self.async_record_myday(dt_util.now().date() - timedelta(days=1)), eager_start=True)

    @callback
    def _bears_tick(self, _now: Any) -> None:
        self.hass.async_create_task(self.async_bears_push(), eager_start=True)

    async def async_bears_push(self) -> None:
        """On the 1st from 18:00, once: the bears of the past month (busy, shopping, speedy) to everyone, with a
        picture of them. Needs two people; a month nobody earned a title in sends nothing."""
        now = dt_util.now()
        if now.day != 1 or now.hour < 18 or not self.options.get(CONF_BEARS_PUSH, True):
            return
        month = (now.date().replace(day=1) - timedelta(days=1)).strftime("%Y-%m")
        people = self.persons()
        if self.data["bears_sent"] == month or len(people) < 2:
            return
        self.data["bears_sent"] = month
        self._save()
        lang = "de" if self.language.split("-")[0] == "de" else "en"
        stats = await self.async_statistics()
        won = bears.titles(stats["persons"], month, lang)
        if not any(won.values()):
            return
        title, message = bears.message(won, {p["id"]: p["name"] for p in stats["persons"]}, month, lang)
        picture = "".join(
            f"{bears.PICTURE[key][0]}{random.randrange(bears.VARIANTS)}" for key in bears.TITLES if won[key]
        )
        for pid in people:
            await self.async_push(
                pid, title, message, "todo_app_bears", [], "active",
                url=f"/{PANEL_URL}?statistik=haushalt&monat={month}", image=f"{URL_BEARS}?b={picture}",
            )

    @callback
    def _inbox_tick(self, _now: datetime) -> None:
        self._inbox.kick()

    @callback
    def _state_filter(self, event_data: Any) -> bool:
        return event_data["entity_id"] in self._watched

    @callback
    def _on_state(self, event: Event) -> None:
        eid = event.data["entity_id"]
        if eid == self.list_id("shopping"):
            self._classify.kick()
            self._changed()
        else:
            new = event.data.get("new_state")
            if _available(new) and str(new.state).isdigit() and int(new.state) > 0:
                self._inbox.kick()

    @callback
    def _on_registry(self, event: Event) -> None:
        """New person, changed label, inbox list added: re-check lists and what is watched."""
        eid = event.data.get("entity_id", "")
        if old := event.data.get("old_entity_id"):
            self._list_renamed(old, eid)
        if self._ready and eid.startswith(("person.", "todo.")):
            self._watch()
            self.hass.async_create_task(self.async_ensure_lists(), eager_start=False)

    @callback
    def _list_renamed(self, old: str, new: str) -> None:
        """One of the app's lists got another entity ID in Home Assistant: keep using it."""
        lists = self.data["lists"]
        changed = False
        for group in (lists, lists["persons"]):
            for key, eid in group.items():
                if eid == old:
                    group[key] = new
                    changed = True
        if changed:
            self._save()
            self._watch()
            self._changed()

    @callback
    def _watch(self) -> None:
        shop = self.list_id("shopping")
        self._watched = {e for e in [shop, *self._inbox_sources(CONF_INBOX_SHOPPING), *self._inbox_sources(CONF_INBOX_TASKS)] if e}

    # ------------------------------------------------------------------ people and lists

    def persons(self) -> list[str]:
        """Person entities in scope: those with the configured label, else the chosen ones, else all."""
        label = self.options.get(CONF_PERSON_LABEL)
        chosen = self.options.get(CONF_PERSONS) or []
        reg = er.async_get(self.hass)
        out = []
        for st in self.hass.states.async_all("person"):
            if label:
                e = reg.async_get(st.entity_id)
                if not e or label not in e.labels:
                    continue
            elif chosen and st.entity_id not in chosen:
                continue
            out.append(st.entity_id)
        return sorted(out)

    def _name(self, pid: str) -> str:
        st = self.hass.states.get(pid)
        return (st.attributes.get("friendly_name") if st else None) or pid.split(".", 1)[1].replace("_", " ").title()

    def first_name(self, pid: str) -> str:
        return self._name(pid).split(" ")[0]

    def _person_words(self) -> dict[str, str]:
        """Lower-case full and first names → person id; full names first so they win."""
        full = {self._name(p).lower(): p for p in self.persons()}
        first = {self.first_name(p).lower(): p for p in self.persons()}
        return {**full, **{k: v for k, v in first.items() if k not in full}}

    def list_id(self, key: str) -> str | None:
        return self.data["lists"].get(key)

    def person_list(self, pid: str) -> str | None:
        return self.data["lists"]["persons"].get(pid)

    def task_lists(self) -> dict[str, str | None]:
        """Task list entity → owner (person id, None for the shared list)."""
        out: dict[str, str | None] = {}
        for pid in self.persons():
            if eid := self.person_list(pid):
                out[eid] = pid
        if shared := self.list_id("shared"):
            out[shared] = None
        return out

    async def async_ensure_lists(self) -> None:
        """Adopt or create the to-do lists the app needs (shopping, history, shared, one per person)."""
        async with self._lists_lock:
            await self._ensure_lists()

    async def _ensure_lists(self) -> None:
        lx = lex(self.language)
        reg = er.async_get(self.hass)
        lists, own = self.data["lists"], self.data["lists"]["persons"]
        changed = False
        for key, name in (("shopping", lx["list_shopping"]), ("history", lx["list_history"]), ("shared", lx["list_shared"])):
            if (cur := lists.get(key)) and reg.async_get(cur):
                continue
            if eid := await self._adopt_or_create(name):
                lists[key] = eid
                changed = True
        # In the order they got their lists: if two people ended up with the same one (same first name, up to 0.17),
        # the first keeps it and the other gets a list of their own
        scope = self.persons()
        for pid in [*(p for p in own if p in scope), *(p for p in scope if p not in own)]:
            taken = self._taken_lists(pid)
            if (cur := own.get(pid)) and reg.async_get(cur) and cur not in taken:
                continue
            for name in dict.fromkeys((self.first_name(pid), self._name(pid), f"{self._name(pid)} ({pid.split('.', 1)[1]})")):
                eid = await self._adopt_or_create(lx["list_person"].format(name=name), taken)
                if eid:
                    # A person who is gone leaves the list to the one taking it over (same name, new person entity)
                    for other in [p for p, e in own.items() if e == eid and p != pid and not self._person_exists(p)]:
                        del own[other]
                    own[pid] = eid
                    changed = True
                    break
        if changed:
            self._save()
            self._watch()
            self._changed()

    def _person_exists(self, pid: str) -> bool:
        return self.hass.states.get(pid) is not None or er.async_get(self.hass).async_get(pid) is not None

    def _taken_lists(self, pid: str) -> set[str]:
        """Lists pid must not get: the common ones, those of other people (also of people not in scope any more), and
        of people with the same list only those who got it earlier."""
        lists = self.data["lists"]
        taken = {e for k in ("shopping", "history", "shared") if (e := lists.get(k))}
        own = lists["persons"]
        before = True
        for other, eid in own.items():
            if other == pid:
                before = False
            elif self._person_exists(other) and (before or eid != own.get(pid)):
                taken.add(eid)
        return taken

    async def _adopt_or_create(self, name: str, taken: set[str] | frozenset[str] = frozenset()) -> str | None:
        """Entity ID of the to-do list with this name, created if there is none; None if it belongs to someone else."""
        eid = f"todo.{slugify(name)}"
        if eid in taken:
            return None
        if er.async_get(self.hass).async_get(eid) or self.hass.states.get(eid):
            return eid
        eid = self._local_list(name) or await self._create_list(name)
        return None if eid in taken else eid

    def _local_list(self, name: str) -> str | None:
        """Local To-do list created under this name, whatever its entity ID is by now."""
        reg = er.async_get(self.hass)
        for entry in self.hass.config_entries.async_entries("local_todo"):
            if slugify(str(entry.data.get("todo_list_name") or "")) == slugify(name):
                for e in er.async_entries_for_config_entry(reg, entry.entry_id):
                    if e.domain == "todo":
                        return e.entity_id
        return None

    async def _create_list(self, name: str) -> str | None:
        """Create a Local To-do list and return its entity id."""
        try:
            result = await self.hass.config_entries.flow.async_init(
                "local_todo", context={"source": SOURCE_USER}, data={"todo_list_name": name}
            )
        except Exception:  # noqa: BLE001 - creating a list must never break setup
            _LOGGER.exception("Could not create the to-do list %s", name)
            return None
        if result.get("type") != FlowResultType.CREATE_ENTRY:
            _LOGGER.warning("To-do list %s was not created: %s", name, result.get("reason"))
            return None
        entry_id = result["result"].entry_id
        reg = er.async_get(self.hass)
        for _ in range(60):
            ents = [e.entity_id for e in er.async_entries_for_config_entry(reg, entry_id) if e.domain == "todo"]
            if ents:
                _LOGGER.info("Created to-do list %s (%s)", name, ents[0])
                return ents[0]
            await asyncio.sleep(0.25)
        return None

    # ------------------------------------------------------------------ to-do helpers

    async def _items(self, eid: str, status: list[str] | None = None) -> list[dict[str, Any]]:
        if not _available(self.hass.states.get(eid)):
            return []
        data: dict[str, Any] = {"entity_id": eid}
        if status:
            data["status"] = status
        res = await self.hass.services.async_call("todo", "get_items", data, blocking=True, return_response=True)
        return list((res or {}).get(eid, {}).get("items", []))

    async def _todo(self, service: str, eid: str, **data: Any) -> None:
        await self.hass.services.async_call("todo", service, {"entity_id": eid, **data}, blocking=True)

    # For the attached files (files.py)

    async def list_items(self, eid: str) -> list[dict[str, Any]]:
        return await self._items(eid)

    async def update_item(self, eid: str, uid: str, meta: dict[str, Any]) -> None:
        await self._todo("update_item", eid, item=uid, description=write_meta(meta))

    def is_available(self, eid: str) -> bool:
        return _available(self.hass.states.get(eid))

    def all_task_lists(self) -> list[str]:
        """Every task list that exists, also of people who are not in scope any more."""
        reg = er.async_get(self.hass)
        lists = {self.list_id("shared"), *self.data["lists"]["persons"].values()}
        return [e for e in lists if e and (reg.async_get(e) or self.hass.states.get(e))]

    # ------------------------------------------------------------------ shopping

    def stores(self) -> list[dict[str, Any]]:
        return stores_or_default(self.data["stores"], self.language, self.hass.config.country)

    def standard(self) -> str:
        return default_store(self.stores(), self.data["default"])

    async def _shopping_changed(self) -> None:
        await self.async_classify()
        await self._check_trip()

    async def async_classify(self) -> None:
        """Parse new shopping items (no ⚙ block yet) into name, quantity, store, person, department.

        An item that is already open (same name, store, person) is not added twice: its quantity goes up instead.
        """
        eid = self.list_id("shopping")
        if not eid:
            return
        async with self._shop_lock:
            items = await self._items(eid, ["needs_action"])
            new = [i for i in items if i.get("summary") and i["summary"] != MARKER and read_meta(i.get("description")) is None]
            if not new:
                return
            sorted_in = [(i["uid"], m) for i in items if i["summary"] != MARKER and (m := read_meta(i.get("description")))]
            stores, std, persons, known = self.stores(), self.standard(), self._person_words(), self.known_words()
            for i in new:
                d = parse_item(i["summary"], self.language, stores, std, persons, known)
                desc = (i.get("description") or "").strip()
                src = next((desc[len(p):] for p in SOURCES if desc.startswith(p)), "")
                d["s"] = src if src in ("alexa", "google") else "app"
                if desc and not src:
                    # Note written in another app, or in a list from before TodoBear: the ⚙ block takes its place
                    d["no"] = desc
                try:
                    if twin := next(((uid, m) for uid, m in sorted_in if same_item(m, d)), None):
                        uid, m = twin
                        m["q"] = merge_quantity(m.get("q"), d["q"])
                        m["p"] = m.get("p") or d["p"]
                        m["u"] = max(int(m.get("u") or 0), int(d["u"] or 0))
                        if d.get("no") and d["no"] not in (m.get("no") or ""):
                            m["no"] = "\n".join(x for x in (m.get("no"), d["no"]) if x)
                        await self._todo("update_item", eid, item=uid, rename=display(m), description=write_meta(m))
                        await self._todo("remove_item", eid, item=i["uid"])
                        continue
                    await self._todo("update_item", eid, item=i["uid"], rename=display(d), description=write_meta(d))
                    sorted_in.append((i["uid"], d))
                except Exception:  # noqa: BLE001 - item may have been removed meanwhile
                    _LOGGER.debug("Could not classify %s", i.get("summary"), exc_info=True)

    # ------------------------------------------------------------------ "… is out shopping"

    async def _check_trip(self) -> None:
        """More than three items checked off by one person within 5 minutes: that person is out shopping."""
        eid = self.list_id("shopping")
        if not eid or not self.options.get(CONF_SHOPPING_PUSH, True):
            return
        since = dt_util.utcnow() - TRIP_WINDOW
        recent: dict[str, list[str]] = {}
        for i in await self._items(eid, ["completed"]):
            m = read_meta(i.get("description")) or {}
            t = dt_util.parse_datetime(str(m.get("xt") or "").replace("Z", "+00:00"))
            # xs: checked off together in the app (multi-select), that is tidying up the list, not shopping
            if m.get("x") and not m.get("xs") and t and t >= since:
                recent.setdefault(str(m["x"]), []).append(str(m.get("l") or ""))
        for pid, stores in recent.items():
            if len(stores) > TRIP_ITEMS:
                await self.async_trip(pid, max(set(stores), key=stores.count))

    async def async_shopping_started(self, user_id: str | None, store: str = "") -> bool:
        """Shopping mode switched on in the app."""
        pid = self.person_of_user(user_id)
        return bool(pid) and await self.async_trip(pid, store)

    async def async_trip(self, pid: str, store: str = "") -> bool:
        """Tell everyone else that pid is out shopping; they can add what is missing right in the notification."""
        if not self.options.get(CONF_SHOPPING_PUSH, True) or pid not in self.persons():
            return False
        now = dt_util.utcnow().timestamp()
        if now - self._trips.get(pid, 0) < TRIP_QUIET.total_seconds():
            return False
        self._trips[pid] = now
        lx = lex(self.language)
        eid = self.list_id("shopping")
        open_items = [m for i in await self._items(eid, ["needs_action"]) if (m := read_meta(i.get("description"))) and m.get("n")] if eid else []
        stores = [str(m.get("l") or "") for m in open_items]
        if not store and stores:
            store = max(set(stores), key=stores.count)
        n = sum(1 for m in open_items if not store or m.get("l") == store)
        count = lx["trip_none"] if n == 0 else lx["trip_one"] if n == 1 else lx["trip_items"].format(n=n)
        message = f"{' · '.join(x for x in (store, count) if x)}. {lx['trip_ask']}"
        message = message[:1].upper() + message[1:]
        action = {"action": ACTION_ADD, "title": lx["add"], "behavior": "textInput",
                  "textInputButtonTitle": lx["add"], "textInputPlaceholder": lx["add_hint"]}
        for other in self.persons():
            if other != pid:
                await self.async_push(other, "🛒 " + lx["trip"].format(name=self.first_name(pid)), message,
                                      "todo_app_trip", [action], level="active")
        return True

    async def async_set_field(self, uid: str, key: str, value: Any) -> None:
        """Change one field of a shopping item (key n/a/l/p/u/q); a department is learned for next time."""
        eid = self.list_id("shopping")
        if not eid or (key == "n" and not str(value or "").strip()):
            return
        async with self._shop_lock:
            item = next((i for i in await self._items(eid) if i.get("uid") == uid), None)
            meta = read_meta(item.get("description")) if item else None
            if meta is None:
                return
            if key == "u":
                try:
                    meta[key] = int(float(value or 0))
                except (TypeError, ValueError):
                    meta[key] = 0
            else:
                meta[key] = "" if value is None else str(value)
            await self._todo("update_item", eid, item=uid, rename=display(meta), description=write_meta(meta))
            if key == "a" and value and meta.get("n"):
                self.data["learned"][str(meta["n"]).lower().strip()] = str(value)
                if pair := shareable(meta["n"], str(value), self.language):
                    self.data["outbox"][pair[0]] = pair[1]
                self._save()

    def known_words(self) -> dict[str, str]:
        """Item name → department: shared words, overridden by what this installation learned itself."""
        shared = {w: n for w, d in self.data["shared"].items() if (n := dept_name(d, self.language))}
        return shared | self.data["learned"]

    @callback
    def _share_tick(self, _now: Any = None) -> None:
        self.hass.async_create_task(self.async_share(), eager_start=True)

    async def async_share(self) -> None:
        """Hand over own corrections and take in what all installations learned (cloud/worker.js)."""
        if self._sharing:
            return
        self._sharing = True
        try:
            outbox = dict(self.data["outbox"])
            handed, words = await async_exchange(self.hass, self.data["install_id"], outbox)
            for w, d in handed.items():
                if self.data["outbox"].get(w) == d:
                    del self.data["outbox"][w]
            if words is not None:
                self.data["shared"] = words
                self.data["shared_at"] = dt_util.utcnow().timestamp()
            self._save()
        finally:
            self._sharing = False

    @callback
    def set_stores(self, stores: list[dict[str, Any]], default: str | None, emoji: str | None) -> None:
        """Save the stores edited in the card; an empty list goes back to the defaults."""
        clean = []
        for s in stores or []:
            if isinstance(s, dict) and s.get("n"):
                clean.append({"n": str(s["n"]), "w": [str(w).lower() for w in s.get("w") or []], "a": [str(a) for a in s.get("a") or []]})
        self.data["stores"] = clean
        self.data["default"] = default or ""
        if emoji is not None:
            self.data["emoji"] = emoji
        self._save()
        self._changed()

    @property
    def app_color(self) -> str:
        """Surface of the app in dark mode as the app last reported it, or "" (manifest: color of the gesture bar)."""
        c = self.data.get("app_color")
        return c if isinstance(c, str) and re.fullmatch(r"#[0-9a-f]{6}", c) else ""

    @callback
    def set_app_color(self, color: str) -> None:
        """Remember the app's surface in dark mode; written only when it changes."""
        color = color.lower()
        if color != self.data.get("app_color"):
            self.data["app_color"] = color
            self._save()

    @callback
    def hide_cart(self) -> None:
        """Hide the items already in the cart until they are archived at night."""
        self.data["cart_hidden_until"] = dt_util.utcnow().timestamp()
        self._save()
        self._changed()

    async def async_archive(self) -> int:
        """Move checked-off shopping items into the history list (statistics) and clear them."""
        shop, hist = self.list_id("shopping"), self.list_id("history")
        if not shop or not hist or not _available(self.hass.states.get(hist)):
            return 0
        other = lex(self.language)["other"]
        async with self._shop_lock:
            done = [i for i in await self._items(shop, ["completed"]) if i.get("summary") != MARKER]
            if not done:
                return 0
            stamp = dt_util.now().strftime("%H:%M")
            for idx, i in enumerate(done, 1):
                m = read_meta(i.get("description"))
                if m is None:
                    m = {"no": (i.get("description") or "").strip()}
                t = dt_util.parse_datetime(str(m.get("xt") or ""))
                day = (dt_util.as_local(t) if t else dt_util.now()).strftime("%Y-%m-%d")
                name = m.get("n") or i["summary"]
                summary = f"{name} · {day} {stamp} #{idx}"
                meta = {"n": name, "q": m.get("q") or "", "a": m.get("a") or other, "l": m.get("l") or "",
                        "p": m.get("p") or "", "x": m.get("x") or "", "d": day}
                if m.get("no") and not str(m["no"]).startswith(SOURCES):
                    meta["no"] = m["no"]
                try:
                    await self._todo("add_item", hist, item=summary, description=write_meta(meta))
                    await self._todo("update_item", hist, item=summary, status="completed")
                except Exception:  # noqa: BLE001
                    _LOGGER.warning("Could not archive %s", summary, exc_info=True)
            await self._todo("remove_completed_items", shop)
            return len(done)

    # ------------------------------------------------------------------ tasks

    async def async_create_task(
        self, title: str, key: str, note: str = "", due_today: bool = False, target: str | None = None, list_name: str = ""
    ) -> int:
        """Add a task from an automation, once per key: to one person (or list), or to everyone in scope."""
        if target and target.startswith("person."):
            targets = [self.person_list(target)]
        elif target and target.startswith("todo."):
            targets = [target]
        else:
            targets = [self.person_list(p) for p in self.persons()]
        meta = {"l": list_name or "", "d": dt_util.now().date().isoformat() if due_today else "", "no": note or "",
                "c": dt_util.now().isoformat(), "q": "ha", "k": key, "s": "Offen", "sub": [], "tg": []}
        added = 0
        for eid in [t for t in targets if t]:
            if not _available(self.hass.states.get(eid)):
                continue
            if any((read_meta(i.get("description")) or {}).get("k") == key for i in await self._items(eid, ["needs_action"])):
                continue
            await self._todo("add_item", eid, item=title, description=write_meta(meta))
            added += 1
        return added

    async def async_complete_task(self, key: str, user_id: str | None = None) -> int:
        """Check off open tasks with this key in all task lists; done by the calling person, else by Home Assistant."""
        who = self.person_of_user(user_id) or DONE_BY_HA
        done = 0
        for eid in self.task_lists():
            for i in await self._items(eid, ["needs_action"]):
                if (read_meta(i.get("description")) or {}).get("k") == key:
                    await self._complete(eid, i, who)
                    done += 1
        return done

    def person_of_user(self, user_id: str | None) -> str:
        """Person entity of a Home Assistant user, or ""."""
        if user_id:
            for st in self.hass.states.async_all("person"):
                if st.attributes.get("user_id") == user_id:
                    return st.entity_id
        return ""

    async def _complete(self, eid: str, item: dict[str, Any], who: str) -> None:
        """Check off a task like the app does: status, and in the ⚙ block who and when."""
        data: dict[str, Any] = {"item": item["uid"], "status": "completed"}
        m = read_meta(item.get("description"))
        if m is not None:
            m.update(s="Erledigt", x=who, xt=_now_iso())
            data["description"] = write_meta(m)
        await self._todo("update_item", eid, **data)

    async def _complete_uid(self, eid: str, uid: str, who: str) -> None:
        item = next((i for i in await self._items(eid, ["needs_action"]) if i.get("uid") == uid), None)
        if item:
            await self._complete(eid, item, who)

    async def async_check_reminders(self) -> None:
        """Every minute: push due reminders (once) to the person who set them, else the list owner, and keep the
        to-do item's own due date in step with the app's (⚙ d)."""
        lx = lex(self.language)
        now_s = dt_util.now().strftime("%Y-%m-%dT%H:%M:%S")
        due: list[dict[str, str]] = []
        no_phone: dict[str, set[str]] = {}
        for eid, owner in self.task_lists().items():
            st = self.hass.states.get(eid)
            can_due = bool(int((st.attributes.get("supported_features") if st else 0) or 0) & FEATURE_DUE_DATE)
            try:
                items = await self._items(eid, ["needs_action"])
            except Exception:  # noqa: BLE001
                continue
            for i in items:
                m = read_meta(i.get("description"))
                if not m:
                    continue
                changed, extra = _sync_due(m, i) if can_due else (False, {})
                if m.get("r") and str(m["r"]) <= now_s:
                    due.append({"n": i.get("summary", ""), "list": eid})
                    for pid in self._reminder_targets(owner, m):
                        if not self.notify_services(pid):
                            no_phone.setdefault(pid, set()).add(i["uid"])
                    if not m.get("rn"):
                        await self._push_reminder(lx, eid, owner, i, m)
                        m["rn"] = 1
                        changed = True
                if changed:
                    try:
                        await self._todo("update_item", eid, item=i["uid"], description=write_meta(m), **extra)
                    except Exception:  # noqa: BLE001
                        _LOGGER.debug("Could not update %s", i.get("summary"), exc_info=True)
        self._notify_in_ha(no_phone)
        if due != self.due:
            self.due = due
            self._changed()

    def _reminder_targets(self, owner: str | None, m: dict[str, Any]) -> list[str]:
        """Who a reminder is for: the person who set it, else the owner of the list, else everyone."""
        target = m.get("rp") or owner or m.get("cp")
        return [target] if target else self.persons()

    @callback
    def _notify_in_ha(self, due: dict[str, set[str]]) -> None:
        """People without a phone for push: a notification in Home Assistant while a reminder is due. Everyone sees
        those, so it names the person but not the task."""
        lx = lex(self.language)
        for pid, uids in due.items():
            if uids - self._told.get(pid, set()):
                persistent_notification.async_create(
                    self.hass, f"{lx['due_text']}\n\n[{lx['due_open']}](/{PANEL_URL})",
                    title=lx["due_for"].format(name=self._name(pid)), notification_id=f"todo_app_due_{slugify(pid)}",
                )
        for pid in self._told.keys() - due.keys():
            persistent_notification.async_dismiss(self.hass, f"todo_app_due_{slugify(pid)}")
        self._told = due

    async def _push_reminder(self, lx: dict[str, Any], eid: str, owner: str | None, i: dict[str, Any], m: dict[str, Any]) -> None:
        steps = sum(1 for s in m.get("sub") or [] if isinstance(s, list) and len(s) > 1 and s[1] == 0)
        parts = [m.get("l") or lx["tasks"]]
        if steps:
            parts.append(f"{steps} {lx['step'] if steps == 1 else lx['steps']} {lx['open']}")
        if m.get("no"):
            parts.append(note_text(m["no"]))
        ref = f"{eid}|{i['uid']}"
        actions = [
            {"action": f"{ACTION_DONE}|{ref}", "title": lx["done"]},
            {"action": f"{ACTION_LATER}|{ref}", "title": lx["later"]},
            {"action": f"{ACTION_TOMORROW}|{ref}", "title": lx["tomorrow"]},
        ]
        for pid in self._reminder_targets(owner, m):
            await self.async_push(pid, f"⏰ {i.get('summary', '')}", " · ".join(parts), f"todo_app_{i['uid']}", actions)

    async def _snooze(self, eid: str, uid: str, tomorrow: bool) -> None:
        """Remind again in an hour, or tomorrow at the reminder's time."""
        item = next((i for i in await self._items(eid, ["needs_action"]) if i.get("uid") == uid), None)
        m = read_meta(item.get("description")) if item else None
        if not m:
            return
        now = dt_util.now()
        if tomorrow:
            old = dt_util.parse_datetime(str(m.get("r") or ""))
            new = (now + timedelta(days=1)).replace(hour=old.hour if old else now.hour, minute=old.minute if old else now.minute)
        else:
            new = now + timedelta(hours=1)
        m["r"], m["rn"] = new.strftime("%Y-%m-%dT%H:%M:00"), 0
        await self._todo("update_item", eid, item=uid, description=write_meta(m))

    @callback
    def _on_push_action(self, event: Event) -> None:
        parts = str(event.data.get("action", "")).split("|")
        if parts[0] == ACTION_ADD:
            text, shop = str(event.data.get("reply_text") or "").strip(), self.list_id("shopping")
            if text and shop:
                self.hass.async_create_task(self._todo("add_item", shop, item=text), eager_start=True)
            return
        if len(parts) != 3 or parts[1] not in self.task_lists():
            return
        if parts[0] == ACTION_DONE:
            # The Companion app sends the event as the phone's user: that person checked it off
            who = self.person_of_user(event.context.user_id)
            self.hass.async_create_task(self._complete_uid(parts[1], parts[2], who), eager_start=True)
        elif parts[0] in (ACTION_LATER, ACTION_TOMORROW):
            self.hass.async_create_task(self._snooze(parts[1], parts[2], parts[0] == ACTION_TOMORROW), eager_start=True)

    # ------------------------------------------------------------------ push

    def notify_services(self, pid: str) -> list[str]:
        """notify.mobile_app_* services of the phones tracked by this person."""
        st = self.hass.states.get(pid)
        trackers = (st.attributes.get("device_trackers") if st else None) or []
        ents, devs = er.async_get(self.hass), dr.async_get(self.hass)
        have = self.hass.services.async_services_for_domain("notify")
        out: list[str] = []
        for t in trackers:
            e = ents.async_get(t)
            if not e or e.platform != "mobile_app" or not e.device_id:
                continue
            dev = devs.async_get(e.device_id)
            for name in (dev.name, dev.name_by_user) if dev else ():
                svc = f"mobile_app_{slugify(name)}" if name else ""
                if svc in have and svc not in out:
                    out.append(svc)
                    break
        return out

    async def async_push(
        self, pid: str, title: str, message: str, tag: str, actions: list[dict[str, str]], level: str = "time-sensitive",
        url: str = f"/{PANEL_URL}", image: str | None = None,
    ) -> None:
        prefix = (self.options.get(CONF_PUSH_PREFIX) or "").strip()
        full = f"{prefix}: {title}" if prefix else title
        data = {
            "tag": tag, "group": "todo_app", "url": url, "clickAction": url,
            "actions": actions, "priority": "high", "ttl": 0, "channel": "To Do",
            "push": {"interruption-level": level},
        }
        if image:
            # Relative to Home Assistant: the Companion app (Android and iOS) loads it from there
            data["image"] = image
        for svc in self.notify_services(pid):
            try:
                await self.hass.services.async_call("notify", svc, {"title": full, "message": message, "data": data}, blocking=True)
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Push via notify.%s failed", svc, exc_info=True)

    # ------------------------------------------------------------------ repair notices

    @callback
    def _check_issues(self) -> None:
        """Repair notices for what fails silently: a person without a phone for push, an inbox list gone for an hour."""
        wanted: dict[str, tuple[str, dict[str, str]]] = {}
        no_push = [pid for pid in self.persons() if not self.notify_services(pid)]
        if no_push != self._no_push:
            self._no_push = no_push
            self._changed()
        for pid in no_push:
            wanted[f"no_push_{pid}"] = ("no_push_device", {"person": self._name(pid)})
        now = dt_util.utcnow().timestamp()
        watched = self.inbox_watch()
        for src in list(self._unavailable_since):
            if src not in watched:
                del self._unavailable_since[src]
        for src in watched:
            st = self.hass.states.get(src)
            if _available(st):
                self._unavailable_since.pop(src, None)
            elif now - self._unavailable_since.setdefault(src, now) >= INBOX_GRACE.total_seconds():
                name = (st.attributes.get("friendly_name") if st else None) or src
                wanted[f"inbox_{src}"] = ("inbox_unavailable", {"list": name})
        for iid in [i for i in self._issues if i not in wanted]:
            ir.async_delete_issue(self.hass, DOMAIN, iid)
            del self._issues[iid]
        for iid, (key, placeholders) in wanted.items():
            if self._issues.get(iid) != placeholders:
                ir.async_create_issue(
                    self.hass, DOMAIN, iid, is_fixable=False, severity=ir.IssueSeverity.WARNING,
                    translation_key=key, translation_placeholders=placeholders,
                )
                self._issues[iid] = placeholders

    def inbox_watch(self) -> set[str]:
        """Inbox lists to keep an eye on: the chosen ones (even if removed meanwhile) and those with the label."""
        chosen = {e for option in INBOX_LISTS.values() for e in self.options.get(option) or []}
        return chosen | set(self._inbox_sources(CONF_INBOX_SHOPPING)) | set(self._inbox_sources(CONF_INBOX_TASKS))

    def issues(self) -> list[str]:
        return sorted(self._issues)

    # ------------------------------------------------------------------ inbox lists (Alexa, Google Tasks, …)

    def _inbox_sources(self, option: str) -> list[str]:
        """Inbox lists: those chosen in the setup plus those carrying the label, never the app's own lists."""
        label = self.options.get(option)
        chosen = set(self.options.get(INBOX_LISTS[option]) or [])
        if not (label or chosen):
            return []
        reg = er.async_get(self.hass)
        own = {self.list_id("shopping"), self.list_id("history"), self.list_id("shared"), *self.data["lists"]["persons"].values()}
        return sorted(
            e.entity_id for e in reg.entities.values()
            if e.domain == "todo" and (e.entity_id in chosen or (label and label in e.labels)) and e.entity_id not in own
        )

    async def async_fetch_inbox(self) -> None:
        """Empty the inbox lists: shopping words go to the shopping list, tasks to the right person."""
        shop_src, task_src = self._inbox_sources(CONF_INBOX_SHOPPING), self._inbox_sources(CONF_INBOX_TASKS)
        if not (shop_src or task_src):
            return
        async with self._inbox_lock:
            reg = er.async_get(self.hass)
            google = [e for e in shop_src + task_src if (r := reg.async_get(e)) and r.platform == "google_tasks"]
            if google:
                await self.hass.services.async_call(
                    "homeassistant", "update_entity", {"entity_id": google}, blocking=True
                )
                await asyncio.sleep(3)
            shop = self.list_id("shopping")
            for src in shop_src:
                for i in await self._open_inbox(src):
                    if shop:
                        await self._todo("add_item", shop, item=i["summary"], description=f"source:{self._origin(src, google)}")
                    await self._remove(src, i["uid"])
            if task_src:
                await self._task_inbox(task_src, google)

    async def _open_inbox(self, src: str) -> list[dict[str, Any]]:
        st = self.hass.states.get(src)
        if not _available(st) or not str(st.state).isdigit() or int(st.state) == 0:
            return []
        return [i for i in await self._items(src, ["needs_action"]) if (i.get("summary") or "").strip()]

    def _origin(self, src: str, google: list[str]) -> str:
        """Where an inbox item came from (⚙ s / q); "app" for Home Assistant's own shopping list (Assist)."""
        if src in google:
            return "google"
        e = er.async_get(self.hass).async_get(src)
        return "app" if e and e.platform == "shopping_list" else "alexa"

    async def _remove(self, src: str, uid: str) -> None:
        try:
            await self._todo("remove_item", src, item=uid)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Could not remove %s from %s", uid, src, exc_info=True)

    async def _task_inbox(self, sources: list[str], google: list[str]) -> None:
        shop, shared = self.list_id("shopping"), self.list_id("shared")
        first_shared = ""
        if shared:
            mk = [i for i in await self._items(shared) if i.get("summary") == MARKER]
            try:
                lists = json.loads(mk[0].get("description") or "[]") if mk else []
                first_shared = lists[0].get("n", "") if lists and isinstance(lists[0], dict) else ""
            except ValueError:
                first_shared = ""
        persons = self.persons()
        fallback = self.options.get(CONF_INBOX_PERSON) or (persons[0] if persons else "")
        # Full names first: with two people of the same first name, "Anna Jones: …" reaches the right one
        names = [(self._name(p), p) for p in persons if " " in self._name(p)] + [(self.first_name(p), p) for p in persons]
        today = dt_util.now().date()
        for src in sources:
            origin = self._origin(src, google)
            for i in await self._open_inbox(src):
                text = i["summary"]
                buy = shopping_from_task(text, self.language)
                if buy and shop:
                    await self._todo("add_item", shop, item=buy, description=f"source:{origin}")
                    await self._remove(src, i["uid"])
                    continue
                d = parse_task(text, self.language, names, today)
                to_shared = d["target"] == "shared" and bool(first_shared)
                person = d["target"] if d["target"].startswith("person.") else fallback
                eid = shared if to_shared else self.person_list(person)
                due = d["d"] or (str(i.get("due"))[:10] if str(i.get("due") or "")[:4].isdigit() and int(str(i.get("due"))[:4]) > 2000 else "")
                meta = {"l": first_shared if to_shared else "", "tg": [], "d": due, "r": "", "rn": 0, "s": "Offen",
                        "sub": [], "no": i.get("description") or "", "c": dt_util.now().isoformat(),
                        "cp": person, "q": origin}
                if d["n"] and eid and _available(self.hass.states.get(eid)):
                    await self._todo("add_item", eid, item=d["n"], description=write_meta(meta))
                    await self._remove(src, i["uid"])

    # ------------------------------------------------------------------ statistics

    async def _migrate_items(self) -> None:
        """Bring the ⚙ blocks in all lists up to ITEM_FORMAT, one step after the other. Runs once; if a list is not
        there (yet) or a write fails, it tries again at the next start (every step can run twice)."""
        have = int(self.data.get("format") or 1)
        if have >= ITEM_FORMAT:
            return
        lists = [eid for eid in dict.fromkeys((self.list_id("shopping"), self.list_id("history"), self.list_id("shared"),
                                               *self.data["lists"]["persons"].values())) if eid]
        if not all(_available(self.hass.states.get(eid)) for eid in lists):
            return
        try:
            for step in range(have + 1, ITEM_FORMAT + 1):
                changed = 0
                for eid in lists:
                    for item in await self._items(eid):
                        m = read_meta(item.get("description"))
                        if m is None:
                            continue
                        new = ITEM_STEPS[step](dict(m))
                        if new != m:
                            await self._todo("update_item", eid, item=item["uid"], description=write_meta(new))
                            changed += 1
                self.data["format"] = step
                self._save()
                _LOGGER.info("Lists brought to data format %s (%s items changed)", step, changed)
        except Exception:  # noqa: BLE001 - next start continues where this one stopped
            _LOGGER.warning("Could not bring the lists to data format %s, trying again at the next start", ITEM_FORMAT, exc_info=True)

    async def _myday_catch_up(self) -> None:
        """Counting My Day starts with the first start of this version; a day missed while Home Assistant was off is
        recorded afterwards as well as it still can be (tasks planned again since then are missing)."""
        yesterday = dt_util.now().date() - timedelta(days=1)
        if not self.data["myday_since"]:
            self.data["myday_since"] = (yesterday + timedelta(days=1)).isoformat()
            self.data["myday_at"] = yesterday.isoformat()
            self._save()
        elif self.data["myday_at"] < yesterday.isoformat():
            await self.async_record_myday(yesterday)

    async def async_record_myday(self, day: date) -> None:
        """End of a day: per person, how many tasks were in My Day and how many of them got done that day. Each task
        left open counts one more day left over (⚙ mv)."""
        iso = day.isoformat()
        if self.data["myday_at"] >= iso:
            return
        shared = self.list_id("shared")
        lists: dict[str, list[dict[str, Any]]] = {}
        for eid in {shared, *(self.person_list(p) for p in self.persons())}:
            if eid:
                try:
                    lists[eid] = await self._items(eid)
                except Exception:  # noqa: BLE001
                    lists[eid] = []
        left: dict[tuple[str, str], tuple[dict[str, Any], int]] = {}
        for pid in self.persons():
            slug = pid.split(".", 1)[1]
            planned = done = 0
            for eid in (self.person_list(pid), shared):
                for i in lists.get(eid or "", []):
                    m = read_meta(i.get("description"))
                    if not m or (m.get("day") if eid != shared else (m.get("dy") or {}).get(slug)) != iso:
                        continue
                    planned += 1
                    if i.get("status") == "completed":
                        done += int(_local_day(m.get("xt") or i.get("completed")) == iso)
                    else:
                        key = (eid, i["uid"])
                        left[key] = (i, left.get(key, (i, 0))[1] + 1)
            if planned:
                self.data["myday"].setdefault(pid, {})[iso] = [planned, done]
        for (eid, uid), (i, times) in left.items():
            m = read_meta(i.get("description")) or {}
            m["mv"] = int(m.get("mv") or 0) + times
            try:
                await self._todo("update_item", eid, item=uid, description=write_meta(m))
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Could not count %s as left over", i.get("summary"), exc_info=True)
        cut = (day - MYDAY_KEEP).isoformat()
        for days in self.data["myday"].values():
            for k in [k for k in days if k < cut]:
                del days[k]
        self.data["myday_at"] = iso
        self._stats = None
        self._save()

    async def async_statistics(self) -> dict[str, Any]:
        """Numbers per person for the household comparison of the statistics page. Only dates and counts, no titles:
        done tasks as [day, hour, hours from creation to done or None, in the shared list 0/1, due day or ""], days of
        new tasks and of checked-off shopping items, and My Day per day ([planned, done])."""
        if self._stats and time.monotonic() - self._stats[0] < STATS_CACHE:
            return self._stats[1]
        people = self.persons()
        out: dict[str, dict[str, Any]] = {
            p: {"id": p, "name": self.first_name(p), "done": [], "new": [], "shop": [], "myday": dict(self.data["myday"].get(p, {}))}
            for p in people
        }

        def who(value: Any, owner: str | None) -> str | None:
            return value if value in out else owner

        for eid, owner in self.task_lists().items():
            try:
                items = await self._items(eid)
            except Exception:  # noqa: BLE001
                continue
            for i in items:
                if i.get("summary") == MARKER:
                    continue
                m = read_meta(i.get("description")) or {}
                if (p := who(m.get("cp"), owner)) and (day := _local_day(m.get("c"))):
                    out[p]["new"].append(day)
                if i.get("status") != "completed":
                    continue
                p = who(m.get("x"), owner)
                stamp = dt_util.parse_datetime(str(m.get("xt") or i.get("completed") or ""))
                if not p or not stamp:
                    continue
                stamp = dt_util.as_local(stamp)
                begun = dt_util.parse_datetime(str(m.get("c") or ""))
                hours = round(max(0.0, (stamp - begun).total_seconds()) / 3600, 2) if begun else None
                out[p]["done"].append([stamp.date().isoformat(), stamp.hour, hours, int(owner is None), str(m.get("d") or "")[:10]])
        for key, done in (("history", None), ("shopping", ["completed"])):
            eid = self.list_id(key)
            if not eid:
                continue
            try:
                items = await self._items(eid, done)
            except Exception:  # noqa: BLE001
                continue
            for i in items:
                m = read_meta(i.get("description")) or {}
                day = str(m.get("d") or "")[:10] if key == "history" else _local_day(m.get("xt") or i.get("completed"))
                if m.get("x") in out and day:
                    out[m["x"]]["shop"].append(day)
        result = {"since": self.data["myday_since"], "today": dt_util.now().date().isoformat(), "persons": [out[p] for p in people]}
        self._stats = (time.monotonic(), result)
        return result

    # ------------------------------------------------------------------ for the cards

    def config_attributes(self) -> dict[str, Any]:
        lx = lex(self.language)
        persons = self.persons()
        return {
            "stores": self.stores(),
            "shops": {s["n"]: s.get("a") or [] for s in self.stores()},
            "default": self.standard(),
            "emoji": self.data["emoji"],
            "persons": persons,
            # People no push can reach (no phone with the Companion app): the cards say so at the reminder
            "no_push": [p for p in persons if not self.notify_services(p)],
            "lists": {
                "shopping": self.list_id("shopping"),
                "history": self.list_id("history"),
                "shared": self.list_id("shared"),
                "persons": {p: self.person_list(p) for p in persons if self.person_list(p)},
            },
            "cart_hidden_until": self.data["cart_hidden_until"],
            "other": lx["other"],
            "inbox": any(self.options.get(k) for k in (*INBOX_LISTS, *INBOX_LISTS.values())),
            "panel": f"/{PANEL_URL}",
            # Attached files: largest file and most per task in bytes. The cards offer them only if this is here.
            "files": {"file": MAX_FILE, "task": MAX_TASK},
        }
