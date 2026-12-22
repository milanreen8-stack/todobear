#!/usr/bin/env python3
"""Builds the cards: the files listed in frontend-src/reihenfolge.txt, in that order ->
custom_components/todo_app/frontend/todo-app.js (one file, minified with terser), and the icons the cards use -> custom_components/todo_app/app/mdi.json (paths from
@mdi/js; the phone and Windows app draw them when they run the cards without Home Assistant).
Also the app shell: huelle-src/seite.html, with every line "@teil <file>" replaced by that file (also one of the cards: ../frontend-src/…) -> custom_components/todo_app/app/index.html.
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

SHELL_DIR = os.path.join(ROOT, 'huelle-src')
SHELL_OUT = os.path.join(ROOT, 'custom_components', 'todo_app', 'app', 'index.html')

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


def shell() -> str:
    """The app shell in one page: it has to start from the cache with a single file."""
    page = open(os.path.join(SHELL_DIR, 'seite.html'), encoding='utf-8').read()
    parts = re.findall(r'^ *@teil (\S+)$', page, re.M)
    if sorted([p for p in parts if '/' not in p] + ['seite.html']) != sorted(os.listdir(SHELL_DIR)):
        sys.exit('huelle-src/seite.html does not list every file in huelle-src/ exactly once')
    stand = re.search(r"STAND = '(v\d+)'", open(os.path.join(SHELL_DIR, 'grund.js'), encoding='utf-8').read())[1]
    if f"'todo-app-{stand}'" not in open(os.path.join(os.path.dirname(SHELL_OUT), 'sw.js'), encoding='utf-8').read():
        sys.exit('STAND in huelle-src/grund.js and CACHE in app/sw.js differ')

    def part(m: re.Match) -> str:
        text = open(os.path.join(SHELL_DIR, m[2]), encoding='utf-8').read().rstrip('\n')
        return '\n'.join(m[1] + line if line else '' for line in text.split('\n'))
    return re.sub(r'^( *)@teil (\S+)$', part, page, flags=re.M)


def head(cards: str) -> str:
    """First line of the built cards: checksums of the source and of the rest of the file (edited by hand?)."""
    src = hashlib.sha256(b''.join(open(f, 'rb').read() for f in SRCS) + VERSION.encode()).hexdigest()[:16]
    return f'// source:{src} built:{hashlib.sha256(cards.encode()).hexdigest()[:16]}\n'


if '--check' in sys.argv:
    first, _, rest = (open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else '').partition('\n')
    ok = first + '\n' == head(rest) and open(SHELL_OUT, encoding='utf-8').read() == shell()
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
open(SHELL_OUT, 'w', encoding='utf-8').write(shell())
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(head(out) + out)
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
