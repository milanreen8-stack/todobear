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


class Notices(Inbox):
    """Repair notices in Home Assistant for what would fail silently."""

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
            if available(st):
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

    def issues(self) -> list[str]:
        return sorted(self._issues)
