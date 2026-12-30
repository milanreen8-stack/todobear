"""Runtime of TodoBear: puts the parts together and hooks them up to Home Assistant (start, timers, events).

The parts: core.py, lists.py, push.py, history.py, shopping.py, tasks.py, moving.py, households.py, recurring.py, assigning.py, inbox.py, notices.py, onboarding.py, statistics.py and safety.py. Each builds
only on the ones it names as its base.

All list contents stay in ordinary to-do entities (Local To-do by default). Items carry their details as a JSON block
in the description ("⚙ {...}"), which the cards read and write as well.
"""

from __future__ import annotations

from datetime import datetime, timedelta
import re
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_CALL_SERVICE, EVENT_STATE_CHANGED
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import entity_registry as er, issue_registry as ir
from homeassistant.helpers.event import async_call_later, async_track_time_change, async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util, slugify

from .alexa import ISSUE as ALEXA_ISSUE, AlexaCode
from .assigning import Assigning
from .const import (
    DOMAIN,
    PANEL_URL,
)
from .files import MAX_FILE, MAX_TASK, TaskFiles
from .household_shopping import HouseholdShopping
from .lexicon import lex
from .shared import shareable
from .core import Rerun, available
from .inbox import INBOX_LISTS
from .onboarding import Onboarding
from .recurring import Recurring
from .safety import Safety
from .statistics import Statistics

INBOX_INTERVAL = timedelta(minutes=2)


class ToDoApp(HouseholdShopping, Recurring, Assigning, Onboarding, Statistics, Safety):
    """Lists, sorting, reminders, inbox and push for one config entry."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        super().__init__(hass, entry)
        self._classify = Rerun(hass, self._shopping_changed)
        self._inbox = Rerun(hass, self.async_fetch_inbox)
        self.files = TaskFiles(self)
        self.alexa_code = AlexaCode(hass, entry)
        self._introduced: list[str] = []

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
            self.hass.bus.async_listen(EVENT_CALL_SERVICE, self._on_typed, event_filter=self._typed_filter),
            self.hass.bus.async_listen("mobile_app_notification_action", self._on_push_action),
            self.hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, self._on_registry),
        ]
        # Before anyone writes to a list that came up empty
        await self.async_check_files()
        self._unsubs.append(async_at_started(self.hass, self._started))

    async def _started(self, _hass: HomeAssistant) -> None:
        await self.async_ensure_lists()
        await self.async_check_files()
        self._ready = True
        self._watch()
        self._classify.kick()
        await self.async_check_reminders()
        self._check_issues()
        await self._myday_catch_up()
        await self._migrate_items()
        await self.async_check_shares()
        await self.async_check_assigned()
        self._introduced = self.persons()
        await self.async_drop_marks()
        await self.async_start_history()
        self.async_start_households()
        self.async_start_recurring()
        self.async_start_assigning()
        self.files.index_soon()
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
        self.async_stop_households()
        # Repair notices are checked again after the next start
        for iid in self._issues:
            ir.async_delete_issue(self.hass, DOMAIN, iid)
        self._issues.clear()
        ir.async_delete_issue(self.hass, DOMAIN, ALEXA_ISSUE)
        for pid in self._told:
            persistent_notification.async_dismiss(self.hass, f"todo_app_due_{slugify(pid)}")
        self._told = {}

    @callback
    def _minute(self, _now: datetime) -> None:
        self.hass.async_create_task(self.async_check_files(), eager_start=True)
        self.hass.async_create_task(self.async_check_reminders(), eager_start=True)
        self.hass.async_create_task(self.async_check_shares(), eager_start=True)
        self.hass.async_create_task(self.async_check_assigned(), eager_start=True)
        if self.data["households"]:
            # Changes are noticed at once (households.py), this is for what came another way
            self.hass.async_create_task(self.async_sync_all(), eager_start=True)
        self._check_issues()
        if self._ready and self.data["myday_since"] and self.data["myday_at"] < (dt_util.now().date() - timedelta(days=1)).isoformat():
            # A list was missing at midnight
            self.hass.async_create_task(self._myday_catch_up(), eager_start=True)

    @callback
    def _night(self, _now: datetime) -> None:
        self.hass.async_create_task(self.async_archive(), eager_start=True)
        self.hass.async_create_task(self.files.clean_up(), eager_start=True)
        self.files.index_soon()
        self.hass.async_create_task(self.async_tidy_copies(), eager_start=True)
        self.hass.async_create_task(self.async_drop_marks(), eager_start=True)
        self.hass.async_create_task(self.async_tidy_log(), eager_start=True)
        self.hass.async_create_task(self.async_end_orphans(), eager_start=True)

    @callback
    def _midnight(self, _now: datetime) -> None:
        self.hass.async_create_task(self.async_record_myday(dt_util.now().date() - timedelta(days=1)), eager_start=True)

    @callback
    def _inbox_tick(self, _now: datetime) -> None:
        self._inbox.kick()

    @callback
    def _state_filter(self, event_data: Any) -> bool:
        return event_data["entity_id"] in self._watched

    @callback
    def _on_state(self, event: Event) -> None:
        eid = event.data["entity_id"]
        if eid == self.list_id("shopping") or eid in self.mirrors():
            self._classify.kick()
            self._changed()
        else:
            new = event.data.get("new_state")
            if available(new) and str(new.state).isdigit() and int(new.state) > 0:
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
    def set_color(self, user_id: str, color: str) -> None:
        """Someone chooses the profile color of their own; connected households learn it too."""
        person = self._person(user_id)
        if self.colors()[person] == color:
            return
        self.data["colors"][person] = color
        for h in self.data["households"].values():
            self._say_who(h)
        self._save()
        self._changed()

    def config_attributes(self) -> dict[str, Any]:
        lx = lex(self.language)
        persons = self.persons()
        return {
            "stores": self.stores(),
            "shops": {s["n"]: s.get("a") or [] for s in self.stores()},
            "default": self.standard(),
            "emoji": self.data["emoji"],
            "persons": persons,
            # Profile colors. The cards let people choose one only if this is here.
            "colors": self.colors(),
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
            # set_stores takes a name for the shopping list. The cards let people change it only if this is here.
            "rename": self.can_rename(),
            # There is share_list (from 2 on also unshare_list). The cards offer what is there.
            "share": 3,
            # Lists shared with other households. The cards offer it only if these are here.
            "households": self.households_attribute(),
            "invites": self.invites_attribute(),
            # Repeating tasks (recurring.py). The cards offer them only if this is here.
            "repeat": 1,
            # Tasks of a shared list can be given to someone (assigning.py). The cards offer it only if this is here.
            "assign": 1,
            # There is a log of each task (history.py). The cards offer it only if this is here.
            "log": 1,
            # The shopping list can be shared with a household too
            "household_shop": 1,
            # There are the commands of the setup in the app (services.py). "open": nobody has said yet who takes part.
            "setup": "open" if self.setup_open else "done",
        }
