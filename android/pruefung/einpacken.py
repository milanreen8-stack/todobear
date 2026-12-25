"""Schreibt Dateien als Text ins Log: python einpacken.py <Datei> <Ordner mit Bildern>. Gegenstück: auspacken.py"""

import base64
import io
import pathlib
import sys

from PIL import Image


def aus(name, daten):
    text = base64.b64encode(daten).decode()
    for i in range(0, len(text), 8000):
        print(f"@@{name}@@{text[i:i + 8000]}")


apk = pathlib.Path(sys.argv[1])
aus(apk.name, apk.read_bytes())
for b in sorted(pathlib.Path(sys.argv[2]).glob("*.png")):
    puffer = io.BytesIO()
    Image.open(b).convert("RGB").save(puffer, "WEBP", quality=88)
    aus(b.stem + ".webp", puffer.getvalue())
