#!/usr/bin/env python3
"""Builds the cards: the files listed in frontend-src/reihenfolge.txt, in that order ->
custom_components/todo_app/frontend/todo-app.js (one file, minified with terser), and the icons the cards use -> custom_components/todo_app/app/mdi.json (paths from
@mdi/js; the phone and Windows app draw them when they run the cards without Home Assistant).
--check: exits 1 when the built files do not match the source."""
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, 'frontend-src')
ORDER = os.path.join(SRC_DIR, 'reihenfolge.txt')
SRCS = [os.path.join(SRC_DIR, z) for z in (z.strip() for z in open(ORDER, encoding='utf-8')) if z and not z.startswith('#')]
OUT = os.path.join(ROOT, 'custom_components', 'todo_app', 'frontend', 'todo-app.js')
TOOL_DIR = os.environ.get('TERSER_DIR', '/tmp/bau')
TOOL = os.path.join(TOOL_DIR, 'node_modules', '.bin', 'terser')
ICONS = os.path.join(ROOT, 'custom_components', 'todo_app', 'app', 'mdi.json')
MDI = os.path.join(TOOL_DIR, 'node_modules', '@mdi', 'js', 'mdi.js')
MDI_VERSION = '7.4.47'
MANIFEST = os.path.join(ROOT, 'custom_components', 'todo_app', 'manifest.json')
VERSION = json.load(open(MANIFEST, encoding='utf-8'))['version']  # in den Karten als FUE_VERSION

found = {os.path.join(d, f) for d, _, fs in os.walk(SRC_DIR) for f in fs if f.endswith('.js')}
if found != set(SRCS) or len(SRCS) != len(set(SRCS)):
    sys.exit('frontend-src/reihenfolge.txt does not match the files: ' + ', '.join(sorted(os.path.relpath(f, SRC_DIR) for f in found ^ set(SRCS)) or ['listed twice']))


def icon_names() -> set[str]:
    """Every icon the cards can show: written as mdi:name, or as the icon behind an emoji (FUE_EMO_MDI)."""
    src = ''.join(open(f, encoding='utf-8').read() for f in SRCS[1:])  # without the dictionary
    names = set(re.findall(r"mdi:([a-z0-9-]+)", src))
    block = src[src.index('const FUE_EMO_MDI = {'):]
    block = block[:block.index('};')]
    names |= set(re.findall(r":\s*'([a-z0-9-]+)'", block))
    return names


head = f'// source:{hashlib.sha256(b"".join(open(f, "rb").read() for f in SRCS) + VERSION.encode()).hexdigest()[:16]}\n'
if '--check' in sys.argv:
    ok = os.path.exists(OUT) and open(OUT, encoding='utf-8').readline() == head
    missing = icon_names() - set(json.load(open(ICONS, encoding='utf-8')) if os.path.exists(ICONS) else {})
    if missing:
        print('icons missing in mdi.json:', ', '.join(sorted(missing)))
    print('up to date' if ok and not missing else 'OUTDATED: run python3 scripts/build.py')
    sys.exit(0 if ok and not missing else 1)
if not os.path.exists(TOOL) or not os.path.exists(MDI):
    os.makedirs(TOOL_DIR, exist_ok=True)
    subprocess.run(['npm', 'i', '--silent', 'terser@5', f'@mdi/js@{MDI_VERSION}'], cwd=TOOL_DIR, check=True)
out = subprocess.run([TOOL, *SRCS, '-c', '-m', '--module', '--ecma', '2022'], check=True, capture_output=True, text=True).stdout
if '__TODOBEAR_VERSION__' not in out:
    sys.exit('placeholder __TODOBEAR_VERSION__ missing in the cards')
out = out.replace('__TODOBEAR_VERSION__', VERSION)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(head + out)
print(f'{os.path.relpath(OUT, ROOT)}: {sum(os.path.getsize(f) for f in SRCS) // 1024} KB -> {os.path.getsize(OUT) // 1024} KB')
paths = dict(re.findall(r'export var mdi(\w+) = "([^"]+)";', open(MDI, encoding='utf-8').read()))
icons = {}
for name in sorted(icon_names()):
    key = ''.join(part[:1].upper() + part[1:] for part in name.split('-'))
    if key not in paths:
        sys.exit(f'icon not in @mdi/js {MDI_VERSION}: mdi:{name}')
    icons[name] = paths[key]
open(ICONS, 'w', encoding='utf-8').write(json.dumps(icons, separators=(',', ':'), sort_keys=True) + '\n')
print(f'{os.path.relpath(ICONS, ROOT)}: {len(icons)} icons, {os.path.getsize(ICONS) // 1024} KB')
