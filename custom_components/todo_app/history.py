"""The log of each task: what changed, when and by whom.

Every change of a to-do list goes through an action of Home Assistant (add_item, update_item, remove_item), whoever makes
it: the cards, Home Assistant's own view, an automation, or this integration. The event of that call names the user and
holds the new values, so comparing them with the task as last known gives the entries. What the integration writes says for
whom (Core._todo, "who").

The log is a file of its own (.storage/todo_app.log), not part of the tasks: every phone loads the lists all the time, the
log only when someone opens it. It belongs to the uid of a task. A task that moves to another list gets a new uid there;
it is known by its creation time (⚙ c), and takes its log along.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timedelta
import json
import logging
import time
from typing import Any

from homeassistant.components.todo import DOMAIN as TODO_DOMAIN
from homeassistant.const import EVENT_CALL_SERVICE
from homeassistant.core import Event, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN, LOG_KEY
from .core import now_iso
from .parser import MARKER, clean, read_meta
from .push import Push

_LOGGER = logging.getLogger(__name__)

SETTLE = 2  # seconds after a change until the list is read again
GIVE_UP = 20  # seconds until a change that did not arrive in the list is taken back
MAX_ENTRIES = 100  # per task
MAX_TEXT = 120
TOGETHER = timedelta(minutes=5)  # the same person changing the same thing again: one entry
KEEP_DELETED = timedelta(days=30)
LATE = timedelta(minutes=1)  # sent later than it was made: made without a connection

DONE_BY_HA = "ha"
VOICE = ("alexa", "google")
NO_LIST = "Ohne Liste"  # what the cards call the place for tasks without a list; never among the names of the lists

# Field between households (merge.py) → what the log calls it
FIELD_ACTIONS = {
    "title": ("title",), "done": ("done", "open"), "due": ("due",), "steps": ("step_add", "step_del", "step_done", "step_open", "step_name"),
    "note": ("note",), "wait": ("wait",), "repeat": ("repeat",), "prio": ("prio",), "for": ("for",),
}
# Entries with [before, after], and those that list names
PAIRS = {"title", "due", "remind", "repeat", "prio", "for"}
NAMES = {"step_add", "step_del", "step_done", "step_open", "file_add", "file_del"}

Task = dict[str, Any]  # title, done, due (the item's own), m (⚙ block)
# Who made a change: one for all, or per action with the time; None: not worth an entry
Who = str | dict[str, tuple[str, str]] | None


def _short(text: Any) -> str:
    text = " ".join(str(text or "").split())
    return text if len(text) <= MAX_TEXT else f"{text[: MAX_TEXT - 1].rstrip()}…"


def _block(description: Any) -> dict[str, Any]:
    """⚙ block; the description of an item typed elsewhere is a note."""
    m = read_meta(description)
    return m if m is not None else {"no": str(description)} if description else {}


def _task(item: dict[str, Any]) -> Task:
    return {"title": item.get("summary") or "", "done": item.get("status") == "completed", "due": str(item.get("due") or "")[:10], "m": _block(item.get("description"))}


def _steps(m: dict[str, Any]) -> list[tuple[str, bool]]:
    subs = m.get("sub")
    return [(str(s[0]), bool(s[1])) for s in subs if isinstance(s, list) and len(s) > 1] if isinstance(subs, list) else []


def _files(m: dict[str, Any]) -> dict[str, str]:
    files = m.get("f")
    return {str(f.get("i")): str(f.get("n") or "") for f in files if isinstance(f, dict)} if isinstance(files, list) else {}


def _obj(v: Any) -> dict[str, Any]:
    return v if isinstance(v, dict) else {}


def _missing(some: list[str], others: list[str]) -> list[str]:
    """What is in the first but not in the second; the same text can be there twice."""
    left, out = list(others), []
    for s in some:
        if s in left:
            left.remove(s)
        else:
            out.append(s)
    return out


def _step_changes(old: list[tuple[str, bool]], new: list[tuple[str, bool]]) -> list[tuple[str, Any]]:
    was, now = [t for t, _ in old], [t for t, _ in new]
    gone, added = _missing(was, now), _missing(now, was)
    if len(gone) == len(added) == 1 and was.index(gone[0]) == now.index(added[0]):
        return [("step_name", [_short(gone[0]), _short(added[0])])]
    before = dict(old)
    out = [
        ("step_add", added), ("step_del", gone),
        ("step_done", [t for t, d in new if d and before.get(t) is False]),
        ("step_open", [t for t, d in new if not d and before.get(t) is True]),
    ]
    return [(a, [_short(t) for t in names]) for a, names in out if names]


def changes(old: Task, new: Task) -> list[tuple[str, Any]]:
    """What is different: [(action, value)]. Order, format and what the integration notes for itself do not count."""
    a, b = old["m"], new["m"]
    out: list[tuple[str, Any]] = []
    if old["title"] != new["title"]:
        out.append(("title", [_short(old["title"]), _short(new["title"])]))
    out += _step_changes(_steps(a), _steps(b))
    due = [str(m.get("d") or "")[:10] for m in (a, b)]
    if due[0] != due[1]:
        out.append(("due", due))
    remind = [str(m.get("r") or "")[:16] for m in (a, b)]
    # A reminder that only goes along with the date is no change of its own
    if remind[0] != remind[1] and not (due[0] != due[1] and all(remind) and remind[0][11:] == remind[1][11:]):
        out.append(("remind", remind))
    # Once the next one is there, the rhythm of a completed task is kept in "ro"
    repeat = [_obj(m.get("rr")) or _obj(m.get("ro")) or None for m in (a, b)]
    if repeat[0] != repeat[1]:
        out.append(("repeat", repeat))
    prio = [m.get("pr") or 0 for m in (a, b)]
    if prio[0] != prio[1]:
        out.append(("prio", prio))
    who = [str(m.get("p") or "") for m in (a, b)]
    if who[0] != who[1]:
        out.append(("for", who))
    if (a.get("no") or "") != (b.get("no") or ""):
        out.append(("note", None))
    if (a.get("nach") or []) != (b.get("nach") or []):
        out.append(("wait", None))
    files = [_files(a), _files(b)]
    for action, x, y in (("file_add", files[1], files[0]), ("file_del", files[0], files[1])):
        if names := [_short(n) for i, n in x.items() if i not in y]:
            out.append((action, names))
    if old["done"] != new["done"]:
        out.append(("done" if new["done"] else "open", None))
    return out


class History(Push):
    """The log of each task."""

    def __init__(self, *args: Any) -> None:
        super().__init__(*args)
        self._log_store: Store[dict[str, Any]] = Store(self.hass, 1, LOG_KEY)
        self._log: dict[str, dict[str, Any]] = {}  # uid → {"e": entries, oldest first, "x": when it was found deleted}
        self._seen: dict[str, dict[str, Task]] = {}  # list → uid → the task as last known
        self._list_names: dict[str, list[str]] = {}  # list → names in it, the first one first
        self._adds: list[dict[str, Any]] = []  # added, but not found in the list yet
        self._unsure: dict[str, dict[str, Any]] = {}  # uid → changes the list has not confirmed yet
        self._markers: dict[str, str] = {}  # list → uid of the item with its names
        self._gone: dict[str, tuple[str, Task, float]] = {}  # uid → list, task and when it was found missing
        self._made_at: dict[tuple[str, str, str], tuple[str, float]] = {}
        self._log_timer: Callable[[], None] | None = None

    async def async_load(self) -> None:
        await super().async_load()
        self._log = (await self._log_store.async_load() or {}).get("tasks", {})

    @callback
    def _save_log(self) -> None:
        self._log_store.async_delay_save(lambda: {"tasks": self._log}, 5)

    async def async_save_log(self) -> None:
        await self._log_store.async_save({"tasks": self._log})

    async def async_start_history(self) -> None:
        self._unsubs += [self.hass.bus.async_listen(EVENT_CALL_SERVICE, self._on_change, event_filter=self._change_filter), self._stop_history]
        for eid in self.task_lists():
            await self._read_again(eid)

    @callback
    def _stop_history(self) -> None:
        if self._log_timer:
            self._log_timer()
            self._log_timer = None

    # Noticing changes

    @callback
    def _change_filter(self, data: Any) -> bool:
        if data["domain"] != TODO_DOMAIN or data["service"] not in ("add_item", "update_item", "remove_item"):
            return False
        eid = data["service_data"].get("entity_id")
        return not self.task_lists().keys().isdisjoint(eid if isinstance(eid, list) else [eid])

    @callback
    def _on_change(self, event: Event) -> None:
        """Runs before Home Assistant changes the list."""
        data, service = event.data["service_data"], event.data["service"]
        user = event.context.user_id
        who: Who = self._writes.get(event.context.id, DONE_BY_HA)
        if user and event.context.id not in self._writes:
            who = self.person_of_user(user) or f"u.{user}"
        eids = data.get("entity_id")
        for eid in eids if isinstance(eids, list) else [eids]:
            if eid not in self.task_lists():
                continue
            item = data.get("item")
            if service == "add_item":
                when = self._time_made(user, eid, item)
                self._adds.append({"eid": eid, "item": data, "who": who, "at": when, "since": time.monotonic(), "updates": []})
            elif service == "update_item":
                self._update(eid, str(item), data, who, self._time_made(user, eid, item))
        self._read_soon()

    def _time_made(self, user: str | None, eid: str, item: Any) -> str:
        """When it was changed: now, or as the card said before (async_changed_at)."""
        at, until = self._made_at.pop((user or "", eid, str(item)), ("", 0))
        return at if until > time.monotonic() else now_iso()

    @callback
    def async_changed_at(self, user_id: str, eid: str, item: str, at: datetime) -> None:
        """The card is about to send a change that was made without a connection, at this time."""
        now = time.monotonic()
        self._made_at = {k: v for k, v in self._made_at.items() if v[1] > now}
        self._made_at[(user_id, eid, item)] = (self._past(at), now + 30)

    @staticmethod
    def _past(at: datetime) -> str:
        """Timestamp, not in the future whatever the clock over there says."""
        at = min(at if at.tzinfo else dt_util.as_utc(at), dt_util.utcnow())
        return dt_util.as_utc(at).isoformat(timespec="milliseconds").replace("+00:00", "Z")

    def log_time(self, value: Any) -> str:
        """The same for a time that came as text; now if it is none."""
        t = dt_util.parse_datetime(str(value or ""))
        return self._past(t) if t else now_iso()

    @callback
    def _update(self, eid: str, ref: str, data: dict[str, Any], who: Who, at: str) -> None:
        seen = self._seen.get(eid)
        if seen is None:
            return
        uid = ref if ref in seen else next((u for u, t in seen.items() if t["title"] == ref), None)
        if uid is None:
            if ref == MARKER or ref == self._markers.get(eid):
                self._read_names(eid, data.get("description"))
            else:
                for new in self._adds:
                    if new["eid"] == eid:
                        new["updates"].append((ref, data, who, at))
            return
        old = seen[uid]
        new = self._changed_task(old, data)
        found = changes(old, new)
        if old["m"].get("l") != new["m"].get("l") and (move := self._moved(eid, eid, old, new)):
            found.append(("move", move))
        seen[uid] = new
        entries = self._note(uid, found, who, at) + self._note_myday(eid, uid, old, new, who, at)
        if found or entries:
            self._unsure.setdefault(uid, {"eid": eid, "before": old, "entries": [], "since": time.monotonic()})["entries"] += entries

    @staticmethod
    def _changed_task(old: Task, data: dict[str, Any]) -> Task:
        new = {**old, "m": dict(old["m"])}
        if data.get("rename"):
            new["title"] = clean(str(data["rename"]))
        if data.get("status"):
            new["done"] = data["status"] == "completed"
        if "description" in data:
            new["m"] = _block(data["description"])
        for key in ("due_date", "due_datetime"):
            if key in data:
                new["due"] = str(data[key] or "")[:10]
                # Set in Home Assistant's own view: the ⚙ block follows within a minute (tasks._sync_due)
                if new["due"] != old["due"] and str(new["m"].get("d") or "") == str(old["m"].get("d") or ""):
                    new["m"]["d"] = new["due"]
        return new

    # Entries

    @callback
    def _note(self, uid: str, found: list[tuple[str, Any]], who: Who, at: str, only: str = "") -> list[dict[str, Any]]:
        """Add entries; returns them."""
        out = []
        for action, value in found:
            by, when = who.get(action, ("", "")) if isinstance(who, dict) else (who, at)
            if who is None or (isinstance(who, dict) and not by):
                continue
            entry: dict[str, Any] = {"t": when, "w": by, "a": action}
            if value is not None:
                entry["v"] = value
            if only:
                entry["o"] = only
            if not str(by).startswith("h.") and (sent := now_iso()) and dt_util.parse_datetime(sent) - dt_util.parse_datetime(when) > LATE:
                entry["s"] = sent
            if (added := self._add_entry(self._log.setdefault(uid, {"e": []})["e"], entry)) is not None:
                out.append(added)
        if out:
            self._save_log()
        return out

    @staticmethod
    def _add_entry(entries: list[dict[str, Any]], entry: dict[str, Any]) -> dict[str, Any] | None:
        """Add it, or extend the last one if the same person just did the same."""
        last = entries[-1] if entries else None
        a = entry["a"]
        if (
            last and a in (*PAIRS, *NAMES, "note", "wait") and all(last.get(k) == entry.get(k) for k in ("a", "w", "o")) and bool(last.get("s")) == bool(entry.get("s"))
            and abs(dt_util.parse_datetime(entry["t"]) - dt_util.parse_datetime(last["t"])) <= TOGETHER
        ):
            joined = {**last, **entry}
            if a in PAIRS:
                joined["v"] = [last["v"][0], entry["v"][1]]
            elif a in NAMES:
                joined["v"] = [*last["v"], *entry["v"]]
            entries.pop()
            if a in PAIRS and joined["v"][0] == joined["v"][1]:
                return None  # as it was
            entry = joined
        entries.append(entry)
        if len(entries) > MAX_ENTRIES:
            del entries[1]  # the first one says where the task came from
        return entry

    def _note_myday(self, eid: str, uid: str, old: Task, new: Task, who: Who, at: str) -> list[dict[str, Any]]:
        """My Day is everyone's own, also in a shared list: only that person sees it in the log."""
        owner = self.task_lists().get(eid)
        if owner:
            days = {owner: (old["m"].get("day"), new["m"].get("day"))}
        else:
            a, b = _obj(old["m"].get("dy")), _obj(new["m"].get("dy"))
            days = {p: (a.get(p.split(".", 1)[1]), b.get(p.split(".", 1)[1])) for p in self.persons()}
        out = []
        for person, (before, after) in days.items():
            if (before or "") != (after or ""):
                out += self._note(uid, [("day_add" if after else "day_del", None)], who, at, only=person)
        return out

    def _moved(self, source: str, target: str, old: Task, new: Task) -> list[Any] | None:
        """[from, to, 1 if the new list is shared], None if the list was only renamed."""
        if source == target and not old["m"].get("l"):
            return None  # a task without a list gets one (the cards file it into the default list)
        names = [str(t["m"].get("l") or "") or NO_LIST for t in (old, new)]
        if source == target and (names[0] == names[1] or (names[0] != NO_LIST and names[0] not in self._list_names.get(source, [names[0]]))):
            return None
        return [names[0], names[1], int(self.task_lists().get(target) is None)]

    # Reading the lists

    @callback
    def _read_soon(self, delay: float = SETTLE) -> None:
        if not self._log_timer:
            self._log_timer = async_call_later(self.hass, delay, self._read_now)

    async def _read_now(self, _now: Any) -> None:
        self._log_timer = None
        await self.async_read_log()

    async def async_read_log(self) -> None:
        """Compare what is known with the lists: new tasks have their uid now, and what could not be saved is no change."""
        for eid in self.task_lists():
            await self._read_again(eid)
        now = time.monotonic()
        self._adds = [a for a in self._adds if now - a["since"] < GIVE_UP]
        if self._adds or self._unsure:
            self._read_soon()

    async def _read_again(self, eid: str) -> None:
        if not self.is_whole(eid):
            return
        try:
            items = await self._items(eid)
        except Exception:  # noqa: BLE001 - with the next change
            return
        first = eid not in self._seen
        seen = self._seen.setdefault(eid, {})
        marker = next((i for i in items if i.get("summary") == MARKER), None)
        self._markers[eid] = marker["uid"] if marker else ""
        self._read_names(eid, (marker or {}).get("description"))
        there = {i["uid"]: _task(i) for i in items if i.get("summary") != MARKER}
        new = [u for u in there if u not in seen]
        for uid, task in there.items():
            unsure = self._unsure.get(uid)
            if uid in new:
                if not first:
                    self._appeared(eid, uid, task)
                seen[uid] = task
            elif not unsure:
                seen[uid] = task
            elif not changes(seen[uid], task) and seen[uid]["m"].get("l") == task["m"].get("l"):
                del self._unsure[uid]
                seen[uid] = task
            elif time.monotonic() - unsure["since"] > GIVE_UP:
                if not changes(unsure["before"], task):
                    # It never arrived, the disk may be full
                    mine = {id(e) for e in unsure["entries"]}
                    self._log[uid]["e"] = [e for e in self._log.get(uid, {"e": []})["e"] if id(e) not in mine]
                    self._save_log()
                del self._unsure[uid]
                seen[uid] = task
        # Kept for a while, in case the task arrives in another list
        for uid in [u for u in seen if u not in there]:
            self._gone[uid] = (eid, seen.pop(uid), time.monotonic())
            self._unsure.pop(uid, None)
        self._gone = {u: g for u, g in self._gone.items() if time.monotonic() - g[2] < GIVE_UP}

    @callback
    def _appeared(self, eid: str, uid: str, task: Task) -> None:
        """A new task in a list: added, or moved here from another one."""
        def titled(a: dict[str, Any]) -> str:
            return clean(str(a["item"].get("item") or "")).strip()

        def same(a: dict[str, Any]) -> bool:
            made = task["m"].get("c")
            return bool(made) and _block(a["item"].get("description")).get("c") == made

        here = [a for a in self._adds if a["eid"] == eid]
        exact = [a for a in here if titled(a) == task["title"].strip()]
        # Renamed right after it was added: still the same creation time
        if not (add := next((a for a in (*exact, *here) if same(a)), None) or next(iter(exact), None)):
            return
        self._adds.remove(add)
        before = _task({"summary": titled(add), "description": add["item"].get("description"), "due": add["item"].get("due_date")})
        m, who = before["m"], add["who"]
        if origin := self._came_from(uid, m):
            source, old, old_uid = origin
            log = [dict(e) for e in self._log.get(old_uid, {"e": []})["e"]]
            owner = self.task_lists().get(source)
            if owner and self.task_lists().get(eid) is None:
                # The others do not get to see what was before
                for e in log:
                    e.setdefault("o", owner)
            if log:
                self._log[uid] = {"e": log}
            before["done"] = old["done"]
            if move := self._moved(source, eid, old, before):
                self._note(uid, [("move", move)], who, add["at"])
        elif m.get("rv"):
            self._note(uid, [("next", None)], "", now_iso())
        else:
            if m.get("q") in VOICE:
                who = m["q"]
            made = self.log_time(m.get("c")) if m.get("c") and who else add["at"]
            self._note(uid, [("new", None)], who, made)
        for ref, data, by, at in add["updates"]:
            if ref in (uid, before["title"]):
                after = self._changed_task(before, data)
                self._note(uid, changes(before, after), by, at)
                before = after

    def _came_from(self, uid: str, m: dict[str, Any]) -> tuple[str, Task, str] | None:
        """(list, task, uid) before it moved."""
        if not (made := m.get("c")):
            return None
        known = [(e, t, u) for e, tasks in self._seen.items() for u, t in tasks.items()] + [(e, t, u) for u, (e, t, _) in self._gone.items()]
        return next(((e, t, u) for e, t, u in known if u != uid and t["m"].get("c") == made and t["m"].get("rv") == m.get("rv")), None)

    @callback
    def _read_names(self, eid: str, text: Any) -> None:
        try:
            names = json.loads(text or "[]")
        except ValueError:
            return
        if isinstance(names, list):
            self._list_names[eid] = [str(n.get("n") if isinstance(n, dict) else n) for n in names if not isinstance(n, dict) or n.get("n")]

    # Showing it, and between households

    async def async_log(self, user: Any, eid: str, uid: str) -> list[dict[str, Any]]:
        """The log of a task for this user, newest first."""
        person = self.person_of_user(user.id)
        owner = self.task_lists().get(eid, "")
        if not person or owner == "" or (owner or person) != person or not await self._shares(eid, uid, person):
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="list_missing")
        out = []
        for e in self._log.get(uid, {"e": []})["e"]:
            if e.get("o", person) != person:
                continue
            e = {k: v for k, v in e.items() if k != "o"}
            if e["w"].startswith("u."):
                someone = await self.hass.auth.async_get_user(e["w"][2:])
                e["w"] = f"u.{(someone.name if someone else '') or ''}"
            out.append(e)
        return sorted(reversed(out), key=lambda e: e["t"], reverse=True)

    async def _shares(self, eid: str, uid: str, person: str) -> bool:
        """Does the person see this task? In the shared to-do list only the lists shared with them."""
        items = await self._items(eid)
        task = next((i for i in items if i["uid"] == uid), None)
        if task is None:
            return False
        if self.task_lists().get(eid):
            return True
        marker = next((i for i in items if i.get("summary") == MARKER), {})
        try:
            lists = json.loads(marker.get("description") or "[]")
        except ValueError:
            return False
        return any(isinstance(e, dict) and e.get("n") == _task(task)["m"].get("l") and person in (e.get("p") or []) for e in lists)

    def last_change(self, uid: str, field: str) -> tuple[str, str] | None:
        """(who, when) of the change just made to a field, for the other household."""
        since = dt_util.utcnow() - timedelta(minutes=5)
        for e in reversed(self._log.get(uid, {"e": []})["e"]):
            if e["a"] in FIELD_ACTIONS.get(field, ()):
                return (e["w"], e["t"]) if dt_util.parse_datetime(e.get("s") or e["t"]) >= since else None
        return None

    async def async_tidy_log(self) -> None:
        """Every night: forget the logs of tasks deleted a while ago. Only if every list can be read."""
        there: set[str] = set()
        for eid in self.all_task_lists():
            if not self.is_whole(eid):
                return
            there |= {i["uid"] for i in await self._items(eid)}
        now = dt_util.utcnow()
        for uid, log in list(self._log.items()):
            if uid in there:
                log.pop("x", None)
            elif "x" not in log:
                log["x"] = now_iso()
            elif now - dt_util.parse_datetime(log["x"]) > KEEP_DELETED:
                del self._log[uid]
        self._save_log()
