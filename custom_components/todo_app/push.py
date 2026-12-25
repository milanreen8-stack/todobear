"""Push to the phones."""

from __future__ import annotations

import logging

from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.util import slugify

from .const import (
    CONF_PUSH_PREFIX,
    PANEL_URL,
    URL_APP,
)

from .lists import Lists

_LOGGER = logging.getLogger(__name__)

# The bear instead of the Home Assistant logo, for people who don't know that TodoBear runs on it. Android 17 puts the
# small icon in the color next to the text, Android 16 only in the status bar; the picture is what Android 16 and iPhones
# show. The sender stays "Home Assistant" everywhere, its Companion app delivers the notification.
BEAR = {"notification_icon": "mdi:teddy-bear", "color": "#2f5fa8", "icon_url": f"{URL_APP}/icon-192-baer.png"}


class Push(Lists):
    """Push to the phones."""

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
        # ttl 0 does not mean "now or never": Home Assistant's push service leaves out a 0, so Google delivers for weeks
        data = {
            "tag": tag, "group": "todo_app", "url": url, "clickAction": url,
            "actions": actions, "priority": "high", "ttl": 0, "channel": "To Do",
            "push": {"interruption-level": level},
            **BEAR,
        }
        if image:
            # Relative to Home Assistant: the Companion app (Android and iOS) loads it from there
            data["image"] = image
        for svc in self.notify_services(pid):
            try:
                await self.hass.services.async_call("notify", svc, {"title": full, "message": message, "data": data}, blocking=True)
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Push via notify.%s failed", svc, exc_info=True)

    async def async_unpush(self, pid: str, tag: str) -> None:
        """Take a notification off the person's phones."""
        for svc in self.notify_services(pid):
            try:
                await self.hass.services.async_call("notify", svc, {"message": "clear_notification", "data": {"tag": tag}}, blocking=True)
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Could not clear a notification via notify.%s", svc, exc_info=True)
