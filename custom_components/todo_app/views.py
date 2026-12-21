"""HTTP views: Windows installer made for this instance, and the phone app's manifest in the language of Home Assistant."""

from __future__ import annotations

from http import HTTPStatus
import hashlib
import json
from pathlib import Path
import re
import unicodedata

from aiohttp import web

from homeassistant.components.http import KEY_HASS, HomeAssistantView
from homeassistant.core import HomeAssistant
from homeassistant.helpers.network import NoURLAvailableError, get_url

from .const import CARDS_FILE, DOMAIN, URL_APP, URL_CARDS, URL_FRONTEND

INSTALLER = Path(__file__).parent / "windows" / "install.cmd"
CARDS = Path(__file__).parent / "frontend" / CARDS_FILE

# Texts of the installer (PowerShell double-quoted strings: `n is a line break; $bname, $leiste, $hinweis and
# $bestehend are filled in by the script). ASCII only, like the rest of the script.
WINDOWS_TEXT = {
    "de": {
        "T_DESC": "Listen aus Home Assistant",
        "T_EXISTS": "To Do ist auf diesem Rechner schon eingerichtet.`n`nJa = neu installieren`nNein = entfernen`nAbbrechen = nichts tun",
        "T_REMOVED": "To Do wurde entfernt. Das Symbol in der Taskleiste verschwindet nach dem naechsten Abmelden.",
        "T_NOBROWSER": "Weder Chrome noch Edge gefunden. Bitte Chrome installieren und erneut starten.",
        "T_NOAUMID": "`n`nHinweis: Die Fensterkennung konnte nicht gelesen werden - in der Taskleiste kann ein zweiter Knopf erscheinen.",
        "T_OTHERLAYOUT": "Taskleiste: Auf diesem Rechner ist schon ein anderes Taskleisten-Layout vorgegeben ($bestehend). To Do bitte von Hand anheften.",
        "T_PINNED": "Taskleiste: To Do wird nach dem naechsten Abmelden und Anmelden automatisch angeheftet.",
        "T_PINFAILED": "Taskleiste: Einrichten fehlgeschlagen. To Do bitte von Hand anheften.",
        "T_NOADMIN": "Taskleiste: Ohne Administratorrechte nicht moeglich. To Do bitte von Hand anheften (Rechtsklick > An Taskleiste anheften).",
        "T_DONE": "To Do ist eingerichtet (ueber $bname).`n`nStartmenue: unter Alle Apps und ueber die Suche.`nDesktop: Verknuepfung To Do.`n$leiste$hinweis`n`nJetzt abmelden, damit die Taskleiste aktualisiert wird?",
        "T_ERROR": "Fehler: $($_.Exception.Message)",
    },
    "en": {
        "T_DESC": "Lists from Home Assistant",
        "T_EXISTS": "To Do is already set up on this computer.`n`nYes = install again`nNo = remove`nCancel = do nothing",
        "T_REMOVED": "To Do was removed. The taskbar icon disappears after the next sign-out.",
        "T_NOBROWSER": "Neither Chrome nor Edge was found. Please install Chrome and start again.",
        "T_NOAUMID": "`n`nNote: the window ID could not be read - a second button may appear in the taskbar.",
        "T_OTHERLAYOUT": "Taskbar: another taskbar layout is already set on this computer ($bestehend). Please pin To Do by hand.",
        "T_PINNED": "Taskbar: To Do is pinned automatically after the next sign-out and sign-in.",
        "T_PINFAILED": "Taskbar: setup failed. Please pin To Do by hand.",
        "T_NOADMIN": "Taskbar: not possible without administrator rights. Please pin To Do by hand (right-click > Pin to taskbar).",
        "T_DONE": "To Do is set up (using $bname).`n`nStart menu: under All apps and via search.`nDesktop: shortcut To Do.`n$leiste$hinweis`n`nSign out now so the taskbar is updated?",
        "T_ERROR": "Error: $($_.Exception.Message)",
    },
}

MANIFEST_TEXT = {
    "de": {"desc": "Aufgaben und Einkauf aus Home Assistant", "shop": "Einkauf hinzufügen", "shop_short": "Einkauf",
           "shop_desc": "Artikel zur Einkaufsliste", "task": "Aufgabe hinzufügen", "task_short": "Aufgabe",
           "task_desc": "Aufgabe in Mein Tag"},
    "en": {"desc": "Tasks and shopping from Home Assistant", "shop": "Add shopping item", "shop_short": "Shopping",
           "shop_desc": "Item for the shopping list", "task": "Add task", "task_short": "Task",
           "task_desc": "Task in My Day"},
}

ORIGIN = re.compile(r"^https?://[A-Za-z0-9.\-\[\]:]+$")


def _lang(hass: HomeAssistant) -> str:
    return "de" if (hass.config.language or "").lower().startswith("de") else "en"


def _ascii(text: str) -> str:
    """For the PowerShell script: umlauts spelled out, everything else outside ASCII and quotes dropped."""
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("Ä", "Ae"), ("Ö", "Oe"), ("Ü", "Ue"), ("ß", "ss")):
        text = text.replace(a, b)
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"['\"`$]", "", text).strip()


def base_url(hass: HomeAssistant, origin: str) -> str:
    """Address the Windows app opens: the external one (Nabu Casa or own domain) if set up, else the browser's."""
    try:
        return get_url(hass, allow_internal=False, allow_ip=False, prefer_cloud=True)
    except NoURLAvailableError:
        pass
    if ORIGIN.match(origin or ""):
        return origin
    try:
        return get_url(hass)
    except NoURLAvailableError:
        return ""


def installer(hass: HomeAssistant, template: str, origin: str) -> str:
    base = base_url(hass, origin)
    values = {
        # The app shell: live page of the integration, and the same cards from its own cache when Home Assistant is offline
        "URL": f"{base}{URL_APP}/index.html?win".replace("'", "''"),
        "TITLE": _ascii(f"To Do - {hass.config.location_name or 'Home Assistant'}"),
        **WINDOWS_TEXT[_lang(hass)],
    }
    for key, value in values.items():
        template = template.replace("{{" + key + "}}", value)
    return template


class WindowsInstallerView(HomeAssistantView):
    """Download of the Windows installer (.cmd) with this instance's address. Needs a signed or logged-in request."""

    url = "/api/todo_app/windows"
    name = "api:todo_app:windows"
    requires_auth = True

    async def get(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        if not hass.config_entries.async_loaded_entries(DOMAIN):
            return web.Response(status=HTTPStatus.NOT_FOUND)
        # read_bytes: keeps the Windows line endings (CRLF) the .cmd needs; read_text would turn them into LF
        template = (await hass.async_add_executor_job(INSTALLER.read_bytes)).decode("utf-8")
        body = installer(hass, template, request.query.get("origin", ""))
        return web.Response(
            body=body.encode("utf-8"),
            content_type="application/octet-stream",
            headers={"Content-Disposition": 'attachment; filename="ToDo-install.cmd"', "Cache-Control": "no-store"},
        )


class ManifestView(HomeAssistantView):
    """Web app manifest of the phone app, in the language of Home Assistant."""

    url = "/todo_app/manifest.webmanifest"
    name = "todo_app:manifest"
    requires_auth = False

    async def get(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        t = MANIFEST_TEXT[_lang(hass)]
        app = f"{URL_APP}/"
        # Android colors the gesture bar of the installed app from theme_color (not from the page): the surface the
        # app reported in dark mode, so there is no edge above it. Android takes a new color at its next app update.
        entries = hass.config_entries.async_loaded_entries(DOMAIN)
        color = (entries[0].runtime_data.app_color if entries else "") or "#111111"
        manifest = {
            "id": app,
            "name": "TodoBear",
            "short_name": "To Do",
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
