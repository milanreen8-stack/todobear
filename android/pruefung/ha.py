"""Richtet ein frisches Home Assistant mit TodoBear und Beispielen ein (nur zum Prüfen).

Start: python ha.py <Ordner für die Konfiguration>. Name und Passwort sind „test“ und „testtest“.
"""

import asyncio
import datetime as dt
import json
import pathlib
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

import aiohttp

BASIS = "http://localhost:8123"
WURZEL = pathlib.Path(__file__).resolve().parents[2]
oeffnen = urllib.request.build_opener(urllib.request.ProxyHandler({})).open


def rufe(pfad, daten=None, token=None, formular=False):
    kopf = {"Authorization": f"Bearer {token}"} if token else {}
    koerper = None
    if daten is not None:
        koerper = (urllib.parse.urlencode(daten) if formular else json.dumps(daten)).encode()
        if not formular:
            kopf["Content-Type"] = "application/json"
    text = oeffnen(urllib.request.Request(BASIS + pfad, koerper, kopf), timeout=30).read()
    return json.loads(text) if text else None


def anmelden(code):
    daten = {"grant_type": "authorization_code", "code": code, "client_id": BASIS + "/"}
    return rufe("/auth/token", daten, formular=True)["access_token"]


async def befehle(token, *liste):
    """WebSocket: Personen anlegen und die Einrichtung in TodoBear abschließen"""
    async with aiohttp.ClientSession() as s, s.ws_connect(BASIS + "/api/websocket") as ws:
        await ws.receive_json()
        await ws.send_json({"type": "auth", "access_token": token})
        await ws.receive_json()
        for nr, befehl in enumerate(liste, 1):
            await ws.send_json({"id": nr, **befehl})
            antwort = await ws.receive_json()
            if not antwort.get("success"):
                raise RuntimeError(antwort)


def main():
    ordner = pathlib.Path(sys.argv[1])
    ordner.mkdir(parents=True)
    (ordner / "custom_components").symlink_to(WURZEL / "custom_components")
    (ordner / "configuration.yaml").write_text(
        "homeassistant:\n  name: Test\n  time_zone: Europe/Berlin\n  language: de\n  country: DE\n"
        "http:\nfrontend:\nconfig:\nperson:\napi:\nonboarding:\ntodo:\n"
    )
    log = open(ordner / "ha.log", "w")
    subprocess.Popen([sys.executable, "-m", "homeassistant", "-c", str(ordner)], stdout=log, stderr=log, start_new_session=True)
    for _ in range(120):
        try:
            rufe("/api/onboarding")
            break
        except (urllib.error.URLError, OSError):
            time.sleep(2)
    neu = {"client_id": BASIS + "/", "name": "Alex", "username": "test", "password": "testtest", "language": "de"}
    token = anmelden(rufe("/api/onboarding/users", neu)["auth_code"])
    for schritt in ("core_config", "analytics"):
        rufe(f"/api/onboarding/{schritt}", {}, token)
    rufe("/api/onboarding/integration", {"client_id": BASIS + "/", "redirect_uri": BASIS + "/"}, token)
    flow = rufe("/api/config/config_entries/flow", {"handler": "todo_app"}, token)
    while flow.get("type") == "form":
        flow = rufe("/api/config/config_entries/flow/" + flow["flow_id"], {}, token)
    print("Einrichtung:", flow.get("type"), flow.get("title"))
    asyncio.run(befehle(
        token,
        {"type": "person/create", "name": "Mia", "device_trackers": []},
        {"type": "todo_app/setup_save", "persons": ["person.alex", "person.mia"]},
    ))
    for _ in range(30):
        zustaende = rufe("/api/states", token=token)
        konfig = next((z["attributes"] for z in zustaende if "shops" in z["attributes"]), None)
        if konfig and konfig["lists"].get("shopping") and konfig["lists"]["persons"]:
            break
        time.sleep(2)
    listen = konfig["lists"]
    print(listen)
    heute = dt.date.today()

    def neu_todo(liste, name, meta=None):
        daten = {"entity_id": liste, "item": name}
        if meta is not None:
            daten["description"] = "⚙ " + json.dumps(meta, ensure_ascii=False)
        rufe("/api/services/todo/add_item", daten, token)

    meine = listen["persons"]["person.alex"]
    for name, meta in (
        ("Steuerbescheid prüfen", {"l": "Aufgaben", "d": str(heute - dt.timedelta(days=3))}),
        ("Müll rausbringen", {"l": "Haushalt", "d": str(heute)}),
        ("Fahrrad putzen", {"l": "Aufgaben", "day": str(heute)}),
        ("Paket zur Post bringen", {"l": "Aufgaben", "day": str(heute)}),
        ("Urlaub planen", {"l": "Aufgaben", "d": str(heute + dt.timedelta(days=9))}),
    ):
        neu_todo(meine, name, {"day": "", "d": "", "r": "", "rn": 0, "s": "Offen", "sub": [], "no": "", **meta})
    for name in ("Äpfel", "Bananen", "2 Liter Milch"):
        neu_todo(listen["shopping"], name)
    (ordner / "pruefung.json").write_text(json.dumps({"token": token, "meine": meine, "einkauf": listen["shopping"]}))


if __name__ == "__main__":
    main()
