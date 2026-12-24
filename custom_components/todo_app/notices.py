"""Repair notices in Home Assistant for what would fail silently."""

from __future__ import annotations

from datetime import timedelta

from homeassistant.core import callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util

from .const import (
    DOMAIN,
)
from .core import available
from .inbox import Inbox


# A chosen inbox list that is unavailable this long gets a repair notice
INBOX_GRACE = timedelta(hours=1)
# How long the notice about a list that was brought back stays
RESTORED_SHOWN = timedelta(days=7)


class Notices(Inbox):
    """Repair notices in Home Assistant for what would fail silently."""

    @callback
    def _check_issues(self) -> None:
        """Repair notices for what fails silently: a person without a phone for push, an inbox list gone for an hour,
        a list that had to be brought back."""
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
            if available(st):
                self._unavailable_since.pop(src, None)
            elif now - self._unavailable_since.setdefault(src, now) >= INBOX_GRACE.total_seconds():
                name = (st.attributes.get("friendly_name") if st else None) or src
                wanted[f"inbox_{src}"] = ("inbox_unavailable", {"list": name})
        for eid, when in self.restored().items():
            st = self.hass.states.get(eid)
            wanted[f"restored_{eid}"] = ("list_restored", {"list": (st.attributes.get("friendly_name") if st else None) or eid, "time": when})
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

    def restored(self) -> dict[str, str]:
        """Lists brought back from their copy in the last days, and when (safety.py)."""
        since = dt_util.utcnow().timestamp() - RESTORED_SHOWN.total_seconds()
        for eid in [e for e, t in self.data["restored"].items() if t < since]:
            del self.data["restored"][eid]
            self._save()
        return {e: dt_util.as_local(dt_util.utc_from_timestamp(t)).strftime("%Y-%m-%d %H:%M") for e, t in self.data["restored"].items()}

    def issues(self) -> list[str]:
        return sorted(self._issues)
