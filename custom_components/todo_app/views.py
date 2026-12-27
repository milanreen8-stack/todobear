"""HTTP views: someone's tasks as CSV, manifest of the app in the language of Home Assistant, loader of the cards, picture of the bears."""

from __future__ import annotations

from http import HTTPStatus
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import quote

from aiohttp import web

from homeassistant.components.http import KEY_HASS, KEY_HASS_USER, HomeAssistantView
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from .const import CARDS_FILE, DOMAIN, URL_APP, URL_BEARS, URL_CARDS, URL_FRONTEND

CARDS = Path(__file__).parent / "frontend" / CARDS_FILE
BEARS = Path(__file__).parent / "baeren"

MANIFEST_TEXT = {
    "de": {"desc": "Aufgaben und Einkauf aus Home Assistant", "shop": "Einkauf hinzufügen", "shop_short": "Einkauf",
           "shop_desc": "Artikel zur Einkaufsliste", "task": "Aufgabe hinzufügen", "task_short": "Aufgabe",
           "task_desc": "Aufgabe in Mein Tag"},
    "en": {"desc": "Tasks and shopping from Home Assistant", "shop": "Add shopping item", "shop_short": "Shopping",
           "shop_desc": "Item for the shopping list", "task": "Add task", "task_short": "Task",
           "task_desc": "Task in My Day"},
}


def _lang(hass: HomeAssistant) -> str:
    return "de" if (hass.config.language or "").lower().startswith("de") else "en"


class ManifestView(HomeAssistantView):
    """Web app manifest of the phone and Windows app, in the language of Home Assistant."""

    url = "/todo_app/manifest.webmanifest"
    name = "todo_app:manifest"
    requires_auth = False

    async def get(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        t = MANIFEST_TEXT[_lang(hass)]
        app = f"{URL_APP}/"
        # Android colors the gesture bar of the installed app from theme_color (not from the page) and knows only one
        # color for light and dark. So every phone asks with the surface it shows right now (?color=, farbe.js of the
        # app); an app from before that gets the surface reported in dark mode. Android takes a new color at its next
        # app update.
        asked = request.query.get("color", "")
        if re.fullmatch(r"[0-9a-fA-F]{6}", asked):
            color = f"#{asked.lower()}"
        else:
            entries = hass.config_entries.async_loaded_entries(DOMAIN)
            color = (entries[0].runtime_data.app_color if entries else "") or "#111111"
        manifest = {
            "id": app,
            "name": "TodoBear",
            "short_name": "TodoBear",
            "description": t["desc"],
            "start_url": f"{app}index.html",
            "scope": app,
            "display": "standalone",
            "background_color": color,
            "theme_color": color,
            "lang": _lang(hass),
            "icons": [
                {"src": f"{app}icon-192-baer.png?v=5", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                {"src": f"{app}icon-512-baer.png?v=5", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                {"src": f"{app}icon-maskable-512-baer.png?v=5", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
            ],
            # The share sheet of Android offers the app for files (a scan from Google Files). The app itself takes the
            # request (sw.js), it does not reach Home Assistant. No text/*: links and text would come without a file.
            "share_target": {
                "action": f"{app}teilen", "method": "POST", "enctype": "multipart/form-data",
                "params": {"files": [{"name": "dateien", "accept": ["application/pdf", "application/*", "image/*", "audio/*", "video/*"]}]},
            },
            "shortcuts": [
                {"name": t["shop"], "short_name": t["shop_short"], "description": t["shop_desc"],
                 "url": f"{app}index.html?schnell=einkauf", "icons": [{"src": f"{app}kurz-einkauf.png?v=5", "sizes": "192x192", "type": "image/png"}]},
                {"name": t["task"], "short_name": t["task_short"], "description": t["task_desc"],
                 "url": f"{app}index.html?schnell=aufgabe", "icons": [{"src": f"{app}kurz-aufgabe.png?v=5", "sizes": "192x192", "type": "image/png"}]},
            ],
        }
        return web.Response(
            text=json.dumps(manifest, ensure_ascii=False), content_type="application/manifest+json", charset="utf-8",
            headers={"Cache-Control": "no-cache"},
        )


class CardsView(HomeAssistantView):
    """Loader of the cards, loaded by every frontend page and the sidebar page.

    It imports the cards under an address made from their content. A new version of the cards (an update without
    restarting Home Assistant) then gets a new address and arrives with the next reload; the same version stays in the
    browser cache. The cards ask here, too, to notice that a newer version is there (fueNeueVersion).
    """

    url = URL_CARDS
    name = "todo_app:cards"
    requires_auth = False

    def __init__(self) -> None:
        self._seen: tuple[int, int, str] | None = None

    def _stamp(self) -> str:
        st = CARDS.stat()
        if not self._seen or self._seen[:2] != (st.st_mtime_ns, st.st_size):
            self._seen = (st.st_mtime_ns, st.st_size, hashlib.sha1(CARDS.read_bytes()).hexdigest()[:12])
        return self._seen[2]

    async def get(self, request: web.Request) -> web.Response:
        stamp = await request.app[KEY_HASS].async_add_executor_job(self._stamp)
        return web.Response(
            text=f'import "{URL_FRONTEND}/{CARDS_FILE}?v={stamp}";\n',
            content_type="text/javascript",
            headers={"Cache-Control": "no-cache"},
        )


class BearsImageView(HomeAssistantView):
    """Picture of the push "Bears of the month": the awarded bears side by side, each on the colour of its title.

    ?b=f1e0t2 names the titles (f busy, e shopping, t speed) with the variant drawn (0 to 2), in this order. The
    drawings come from scripts/baeren_png.mjs. Without sign-in, because the phone loads it for the notification; it
    shows nothing but bears.
    """

    url = URL_BEARS
    name = "todo_app:bears"
    requires_auth = False

    QUERY = re.compile(r"^(f[0-2])?(e[0-2])?(t[0-2])?$")
    FILES = {"f": "fleiss", "e": "einkauf", "t": "tempo"}
    COLOURS = {"f": (255, 224, 139), "e": (255, 219, 201), "t": (213, 227, 255)}
    SIZE = (1024, 512)
    BASE = 360  # bottom of the viewBox in the drawings (300 px high, 60 px room above and below)

    def __init__(self) -> None:
        self._made: dict[str, bytes] = {}

    def _make(self, query: str) -> bytes:
        from io import BytesIO

        from PIL import Image

        parts = [query[i : i + 2] for i in range(0, len(query), 2)]
        W, H = self.SIZE
        out = Image.new("RGB", self.SIZE)
        drawings = []
        for part in parts:
            with Image.open(BEARS / f"{self.FILES[part[0]]}-{part[1]}.png") as im:
                im = im.convert("RGBA")
                box = im.getchannel("A").getbbox() or (0, 0, im.width, im.height)
                drawings.append((im.crop(box), box[1]))
        tile = W / len(parts)
        # One size for all, so the bears stand side by side at the same scale; the widest fills its tile
        scale = min(1.25, min((tile - 56) / d.width for d, _ in drawings))
        for i, (part, (d, top)) in enumerate(zip(parts, drawings, strict=True)):
            x0, x1 = round(i * tile), round((i + 1) * tile)
            out.paste(self.COLOURS[part[0]], (x0, 0, x1, H))
            d = d.resize((max(1, round(d.width * scale)), max(1, round(d.height * scale))), Image.LANCZOS)
            out.paste(d, (round((x0 + x1 - d.width) / 2), round(H - 64 - (self.BASE - top) * scale)), d)
        buf = BytesIO()
        out.save(buf, "PNG")
        return buf.getvalue()

    async def get(self, request: web.Request) -> web.Response:
        query = request.query.get("b", "")
        if not query or not self.QUERY.match(query):
            return web.Response(status=HTTPStatus.BAD_REQUEST)
        if query not in self._made:
            self._made[query] = await request.app[KEY_HASS].async_add_executor_job(self._make, query)
        return web.Response(
            body=self._made[query], content_type="image/png", headers={"Cache-Control": "public, max-age=86400"}
        )


class ExportView(HomeAssistantView):
    """Someone's own tasks as CSV (onboarding.py), for admins. The page opens it with a signed address."""

    url = "/api/todo_app/export/{person}"
    name = "api:todo_app:export"
    requires_auth = True

    async def get(self, request: web.Request, person: str) -> web.Response:
        if not request[KEY_HASS_USER].is_admin:
            return self.json({"error": "not_allowed"}, HTTPStatus.FORBIDDEN)
        entries = request.app[KEY_HASS].config_entries.async_loaded_entries(DOMAIN)
        if not entries:
            return self.json({"error": "not_ready"}, HTTPStatus.SERVICE_UNAVAILABLE)
        try:
            name, text = await entries[0].runtime_data.async_export_person(person)
        except ServiceValidationError as err:
            return self.json({"error": err.translation_key}, HTTPStatus.NOT_FOUND)
        return web.Response(body=text.encode(), headers={
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(name, safe='')}",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
        })
