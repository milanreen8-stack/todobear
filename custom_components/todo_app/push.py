"""Push to the phones."""

from __future__ import annotations

import logging

from homeassistant.core import callback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.util import dt as dt_util, slugify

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

# An app that has not reported for this long is taken as removed
APP_DAYS = 60

# Android 17 (API level) shows the bear next to the text already, a picture on the right only takes room from it
BEAR_LEFT = 37


class Push(Lists):
    """Push to the phones."""

    @callback
    def set_app(self, user_id: str, url: str) -> None:
        """Someone opened TodoBear as an installed app on Android; written at most once a day."""
        seen = {"url": url, "seen": dt_util.now().date().isoformat()}
        if (pid := self.person_of_user(user_id)) and self.data["apps"].get(pid) != seen:
            self.data["apps"][pid] = seen
            self._save()

    def _tap_url(self, pid: str, url: str) -> str:
        """Where a tap leads on Android. The Companion app opens a path in itself, but hands a whole address to Android.
        Chrome gets it and starts the installed app it belongs to. For people without the app it stays the path."""
        app = self.data["apps"].get(pid)
        day = dt_util.parse_date(app["seen"]) if app else None
        if not day or (dt_util.now().date() - day).days > APP_DAYS or not url.startswith(f"/{PANEL_URL}"):
            return url
        return f"{app['url']}{URL_APP}/index.html{url.removeprefix(f'/{PANEL_URL}')}"

    def notify_services(self, pid: str) -> dict[str, bool]:
        """notify.mobile_app_* services of the phones tracked by this person, and whether the phone needs the bear as a picture."""
        st = self.hass.states.get(pid)
        trackers = (st.attributes.get("device_trackers") if st else None) or []
        ents, devs = er.async_get(self.hass), dr.async_get(self.hass)
        have = self.hass.services.async_services_for_domain("notify")
        out: dict[str, bool] = {}
        for t in trackers:
            e = ents.async_get(t)
            if not e or e.platform != "mobile_app" or not e.device_id:
                continue
            dev = devs.async_get(e.device_id)
            for name in (dev.name, dev.name_by_user) if dev else ():
                svc = f"mobile_app_{slugify(name)}" if name else ""
                if svc in have and svc not in out:
                    out[svc] = self._needs_picture(dev)
                    break
        return out

    @staticmethod
    def _needs_picture(dev: dr.DeviceEntry) -> bool:
        """Android reports its API level as version. Samsung keeps the Home Assistant logo on the left, depending on a setting."""
        level = str(dev.sw_version or "")
        return str(dev.manufacturer or "").lower() in ("apple", "samsung") or not level.isdecimal() or int(level) < BEAR_LEFT

    async def async_push(
        self, pid: str, title: str, message: str, tag: str, actions: list[dict[str, str]], level: str = "time-sensitive",
        url: str = f"/{PANEL_URL}", image: str | None = None, detail: str = "",
    ) -> None:
        """Closed, a notification has one line each for title and message, and the title shares its line with the server
        and the time: what it is about belongs in the message. detail shows below it once opened."""
        prefix = (self.options.get(CONF_PUSH_PREFIX) or "").strip()
        full = f"{prefix}: {title}" if prefix else title
        # iPhones take url, Android takes clickAction. iOS has no way to open an app from the home screen by its address
        # ttl 0 does not mean "now or never": Home Assistant's push service leaves out a 0, so Google delivers for weeks
        data = {
            "tag": tag, "group": "todo_app", "url": url, "clickAction": self._tap_url(pid, url),
            "actions": actions, "priority": "high", "ttl": 0, "channel": "To Do",
            "push": {"interruption-level": level},
            **BEAR,
        }
        if detail:
            data["subject"] = message  # Android's line while closed
            message = f"{message}\n{detail}"
        if image:
            # Relative to Home Assistant: the Companion app (Android and iOS) loads it from there
            data["image"] = image
        for svc, picture in self.notify_services(pid).items():
            sent = data if picture else {k: v for k, v in data.items() if k != "icon_url"}
            try:
                await self.hass.services.async_call("notify", svc, {"title": full, "message": message, "data": sent}, blocking=True)
            except Exception:  # noqa: BLE001
                _LOGGER.warning("Push via notify.%s failed", svc, exc_info=True)

    async def async_unpush(self, pid: str, tag: str) -> None:
        """Take a notification off the person's phones."""
        for svc in self.notify_services(pid):
            try:
                await self.hass.services.async_call("notify", svc, {"message": "clear_notification", "data": {"tag": tag}}, blocking=True)
            except Exception:  # noqa: BLE001
                _LOGGER.debug("Could not clear a notification via notify.%s", svc, exc_info=True)
