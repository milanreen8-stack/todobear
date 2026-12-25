"""Holt die Dateien von einpacken.py aus einem Log: python auspacken.py <Log> <Ordner>"""

import base64
import collections
import pathlib
import re
import sys

teile = collections.defaultdict(list)
for zeile in open(sys.argv[1], encoding="utf-8", errors="replace"):
    if m := re.search(r"@@([\w.-]+)@@([A-Za-z0-9+/=]+)\s*$", zeile):
        teile[m[1]].append(m[2])
ordner = pathlib.Path(sys.argv[2])
ordner.mkdir(parents=True, exist_ok=True)
for name, t in teile.items():
    (ordner / name).write_bytes(base64.b64decode("".join(t)))
    print(name, (ordner / name).stat().st_size)
