"""Bedient die App im Emulator wie ein Mensch und macht dabei Bilder (nur zum Prüfen).

Aufruf: python handy.py <app.apk> <Ordner von ha.py> <Ordner für die Bilder>
"""

import json
import pathlib
import re
import subprocess
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET

PAKET = "io.github.milanreen8_stack.todobear"
APK, HA, BILDER = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
BILDER.mkdir(parents=True, exist_ok=True)
ZUGANG = json.loads((HA / "pruefung.json").read_text())


def adb(*a, roh=False):
    r = subprocess.run(["adb", *a], capture_output=True, timeout=90)
    return r.stdout if roh else r.stdout.decode(errors="replace")


def bild(name):
    (BILDER / f"{name}.png").write_bytes(adb("exec-out", "screencap", "-p", roh=True))
    print("Bild:", name, flush=True)


def knoten():
    for _ in range(5):
        adb("shell", "uiautomator", "dump", "/sdcard/u.xml")
        try:
            return list(ET.fromstring(adb("exec-out", "cat", "/sdcard/u.xml", roh=True)).iter("node"))
        except ET.ParseError:
            time.sleep(1)
    return []


def suche(muster, s=25, klasse=None):
    ende = time.time() + s
    while True:
        for n in knoten():
            texte = (n.get("text", ""), n.get("content-desc", ""))
            if (klasse is None or n.get("class", "").endswith(klasse)) and any(t and re.search(muster, t) for t in texte):
                return n
        if time.time() > ende:
            bild("fehler")
            print([(n.get("text"), n.get("content-desc")) for n in knoten() if n.get("text") or n.get("content-desc")])
            raise SystemExit(f"Nicht gefunden: {muster}")


def tippe(n):
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
    time.sleep(1)


def schreibe(t):
    adb("shell", "input", "text", "'" + t.replace(" ", "%s") + "'")
    time.sleep(1)


def ha(liste):
    daten = json.dumps({"entity_id": ZUGANG[liste], "status": ["needs_action", "completed"]}).encode()
    r = urllib.request.Request(
        "http://localhost:8123/api/services/todo/get_items?return_response", daten,
        {"Authorization": "Bearer " + ZUGANG["token"], "Content-Type": "application/json"},
    )
    return json.loads(urllib.request.urlopen(r, timeout=20).read())["service_response"][ZUGANG[liste]]["items"]


def warte(was, pruefe, s=20):
    ende = time.time() + s
    while time.time() < ende:
        if pruefe():
            print("ok:", was, flush=True)
            return
        time.sleep(1)
    bild("fehler")
    raise SystemExit(f"Nicht eingetreten: {was}\n{ha('meine')}\n{ha('einkauf')}")


def status(liste, name):
    return next((i for i in ha(liste) if i["summary"].startswith(name)), {})


def main():
    adb("shell", "cmd", "uimode", "night", "no")
    adb("shell", "cmd", "alarm", "set-timezone", "Europe/Berlin")
    print(adb("install", "-r", APK))
    adb("shell", "cmd", "locale", "set-app-locales", PAKET, "--locales", "de-DE")
    adb("shell", "am", "start", "-W", "-n", f"{PAKET}/.StartActivity")
    tippe(suche("zuhause.example.com", klasse="EditText"))
    schreibe("10.0.2.2")
    bild("1-verbinden")
    adb("shell", "input", "keyevent", "66")

    suche("(?i)anmelden|log in", 60)
    time.sleep(3)
    felder = [n for n in knoten() if n.get("class", "").endswith("EditText")]
    tippe(felder[0])
    schreibe("test")
    felder = [n for n in knoten() if n.get("class", "").endswith("EditText")]
    tippe(felder[1])
    schreibe("testtest")
    print([(n.get("class"), n.get("text"), n.get("focused"), n.get("bounds")) for n in knoten() if n.get("class", "").endswith("EditText")], flush=True)
    bild("2-anmelden")
    adb("shell", "input", "keyevent", "66")
    time.sleep(4)
    bild("2-danach")

    tippe(suche("^Alex$", 40))
    suche("Zuletzt aktualisiert")
    bild("3-verbunden")
    for knopf in ("Mein Tag hinzufügen", "Einkauf hinzufügen"):
        ziel = [n for n in knoten() if re.search(knopf, n.get("text", ""))]
        if not ziel:
            adb("shell", "input", "swipe", "500", "1500", "500", "600", "300")
            time.sleep(1)
        tippe(suche(knopf))
        time.sleep(2)
        bild("4-auswahl-" + knopf.split()[0].lower())
        tippe(suche("(?i)add to home screen|automatic|hinzufügen", klasse="Button"))
        time.sleep(2)

    adb("shell", "input", "keyevent", "3")
    time.sleep(3)
    bild("5-startbildschirm")
    for name in ("Müll rausbringen", "Äpfel"):
        if not any(n.get("text") == name for n in knoten()):
            adb("shell", "input", "swipe", "900", "1500", "100", "1500", "200")
            time.sleep(2)
        tippe(suche(f"^{name}$"))
        warte(f"{name} abgehakt", lambda n=name: status("einkauf" if n == "Äpfel" else "meine", n).get("status") == "completed")
        time.sleep(3)
        bild("6-abgehakt-" + ("einkauf" if name == "Äpfel" else "tag"))
    print(status("meine", "Müll"), status("einkauf", "Äpfel"))
    tippe(suche("^Äpfel$"))
    warte("Äpfel wieder offen", lambda: status("einkauf", "Äpfel").get("status") == "needs_action")

    # Ohne Netz abhaken, später senden
    adb("shell", "cmd", "connectivity", "airplane-mode", "enable")
    time.sleep(3)
    tippe(suche("^Bananen$"))
    time.sleep(2)
    bild("7-ohne-netz")
    assert status("einkauf", "Bananen")["status"] == "needs_action"
    adb("shell", "cmd", "connectivity", "airplane-mode", "disable")
    warte("Bananen nachgesendet", lambda: status("einkauf", "Bananen").get("status") == "completed", 100)

    tippe(suche("^Hinzufügen$"))
    time.sleep(2)
    schreibe("Kaffee")
    bild("8-artikel")
    adb("shell", "input", "keyevent", "66")
    warte("Kaffee eingetragen", lambda: bool(status("einkauf", "Kaffee")))
    time.sleep(4)
    adb("shell", "input", "keyevent", "3")
    time.sleep(2)
    bild("9-einkauf")

    adb("shell", "cmd", "uimode", "night", "yes")
    time.sleep(4)
    bild("10-dunkel-einkauf")
    if not any(n.get("text") == "Fahrrad putzen" for n in knoten()):
        adb("shell", "input", "swipe", "100", "1500", "900", "1500", "200")
        time.sleep(2)
    bild("11-dunkel-tag")
    kopf = suche("^Mein Tag$")
    oben = int(re.findall(r"\d+", kopf.get("bounds"))[1])
    plus = min((n for n in knoten() if n.get("content-desc") == "Hinzufügen"), key=lambda n: abs(int(re.findall(r"\d+", n.get("bounds"))[1]) - oben))
    tippe(plus)
    time.sleep(2)
    schreibe("Oma anrufen jeden Montag 18 Uhr")
    time.sleep(2)
    bild("12-dunkel-aufgabe")
    adb("shell", "input", "keyevent", "66")
    warte("Aufgabe eingetragen", lambda: "rr" in status("meine", "Oma anrufen").get("description", ""))
    print(status("meine", "Oma"))
    adb("shell", "input", "keyevent", "3")
    time.sleep(2)
    tippe(suche("^Mein Tag$"))
    time.sleep(6)
    bild("13-todobear-offen")
    adb("shell", "am", "start", "-W", "-n", f"{PAKET}/.StartActivity")
    time.sleep(2)
    bild("14-app-dunkel")


try:
    main()
finally:
    print("---- Abstürze und Meldungen der App ----")
    print(adb("logcat", "-d", "-b", "crash"))
    print("\n".join(z for z in adb("logcat", "-d").splitlines() if "chromium" in z or ("todobear" in z.lower() and "ApkAssets" not in z) and "nativeloader" not in z)[-6000:])
