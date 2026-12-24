"""Tasks: creating, completing, reminders and the buttons in the push."""

from __future__ import annotations

from datetime import timedelta
import logging
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.core import Event, callback
from homeassistant.util import dt as dt_util, slugify

from .const import (
    ACTION_ADD,
    ACTION_DONE,
    ACTION_LATER,
    ACTION_TOMORROW,
    PANEL_URL,
)
from .lexicon import lex
from .parser import (
    note_text,
    read_meta,
    write_meta,
)
from .core import available, now_iso
from .push import Push
from .rhythm import follow, reminder_offset

_LOGGER = logging.getLogger(__name__)

# Local To-do and most other to-do lists can store a due date (TodoListEntityFeature.SET_DUE_DATE_ON_ITEM)
FEATURE_DUE_DATE = 16

# Who checked off a task (⚙ x) when it was done by an automation rather than a person
DONE_BY_HA = "ha"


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
        follow(m)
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


class Tasks(Push):
    """Tasks: creating, completing, reminders and the buttons in the push."""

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
                "c": dt_util.now().isoformat(), "q": "ha", "k": key, "s": "Offen", "sub": []}
        added = 0
        for eid in [t for t in targets if t]:
            if not available(self.hass.states.get(eid)):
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
            m.update(s="Erledigt", x=who, xt=now_iso())
            data["description"] = write_meta(m)
        await self._todo("update_item", eid, **data)

    async def _complete_uid(self, eid: str, uid: str, who: str) -> None:
        item = next((i for i in await self._items(eid, ["needs_action"]) if i.get("uid") == uid), None)
        if item:
            await self._complete(eid, item, who)

    async def async_check_reminders(self) -> None:
        """Every minute: push due reminders (once) to the person who set them, else the list owner, and keep the
        to-do item's own due date in step with the app's (⚙ d). The pushes go out after everything is written: sending can
        take a while, and what someone changes meanwhile must not be overwritten, nor the reminder come twice."""
        async with self._reminder_lock:
            pushes = await self._collect_reminders()
            over = self._over()
        for uid, people in over.items():
            for pid in people:
                await self.async_unpush(pid, f"todo_app_{uid}")
        lx = lex(self.language)
        for eid, owner, item, meta in pushes:
            await self._push_reminder(lx, eid, owner, item, meta)

    async def _collect_reminders(self) -> list[tuple[str, str | None, dict[str, Any], dict[str, Any]]]:
        """Update the tasks and what is due; returns the reminders to push (list, owner, item, ⚙ block)."""
        pushes: list[tuple[str, str | None, dict[str, Any], dict[str, Any]]] = []
        now_s = dt_util.now().strftime("%Y-%m-%dT%H:%M:%S")
        due: list[dict[str, str]] = []
        no_phone: dict[str, set[str]] = {}
        self._still_due = {}
        for eid, owner in self.task_lists().items():
            st = self.hass.states.get(eid)
            can_due = bool(int((st.attributes.get("supported_features") if st else 0) or 0) & FEATURE_DUE_DATE)
            try:
                items = await self._items(eid, ["needs_action"])
            except Exception:  # noqa: BLE001
                continue
            if not self.is_whole(eid):
                continue
            still = self._still_due[eid] = set()
            for i in items:
                m = read_meta(i.get("description"))
                if not m:
                    continue
                changed, extra = _sync_due(m, i) if can_due else (False, {})
                if m.get("r") and str(m["r"]) <= now_s:
                    due.append({"n": i.get("summary", ""), "list": eid})
                    still.add(i["uid"])
                    for pid in self._reminder_targets(owner, m):
                        if not self.notify_services(pid):
                            no_phone.setdefault(pid, set()).add(i["uid"])
                    if not m.get("rn"):
                        if (key := (eid, i["uid"], str(m["r"]))) not in self._reminded:
                            pushes.append((eid, owner, i, m))
                            self.data["notified"][f"{eid}|{i['uid']}"] = self._reminder_targets(owner, m)
                            self._save()
                            self._reminded.add(key)
                        m["rn"] = 1
                        changed = True
                if changed:
                    try:
                        await self._todo("update_item", eid, item=i["uid"], description=write_meta(m), **extra)
                    except Exception:  # noqa: BLE001
                        # Disk full: tried again every minute, but nobody is reminded again
                        _LOGGER.debug("Could not update %s", i.get("summary"), exc_info=True)
                    else:
                        self._reminded.discard((eid, i["uid"], str(m.get("r"))))
        self._notify_in_ha(no_phone)
        if due != self.due:
            self.due = due
            self._changed()
        return pushes

    def _over(self) -> dict[str, list[str]]:
        """Reminders on phones whose task is done, gone or postponed by now: uid → people. A list that cannot be read
        right now says nothing about its tasks."""
        shown, out = self.data["notified"], {}
        for ref in list(shown):
            eid, _, uid = ref.partition("|")
            if uid not in self._still_due.get(eid, {uid}):
                out[uid] = shown.pop(ref)
        if out:
            self._save()
        return out

    def _reminder_targets(self, owner: str | None, m: dict[str, Any]) -> list[str]:
        """Who a reminder is for: who has the task (shared lists), else who set it, else the owner of the list, else everyone.
        Nobody, if that person does not take part any more."""
        persons = self.persons()
        if not owner and m.get("p") in persons:
            return [m["p"]]
        target = m.get("rp") or owner or m.get("cp")
        return [p for p in persons if p == target] if target else persons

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
        parts = [str(m.get("l") or lx["tasks"])]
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
        if m.get("rr") and not m.get("rz") and (offset := reminder_offset(m)):
            m["rz"] = offset  # the next task of the series is reminded at the usual time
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
