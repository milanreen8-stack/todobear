#!/usr/bin/env python3
"""Builds the cards: frontend-src/i18n-en.js + todo-app.js -> custom_components/todo_app/frontend/todo-app.js
(minified with terser).
--check: exits 1 when the built file does not match the source."""
import hashlib
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRCS = [os.path.join(ROOT, 'frontend-src', f) for f in ('i18n-en.js', 'todo-app.js')]
OUT = os.path.join(ROOT, 'custom_components', 'todo_app', 'frontend', 'todo-app.js')
TOOL_DIR = os.environ.get('TERSER_DIR', '/tmp/bau')
TOOL = os.path.join(TOOL_DIR, 'node_modules', '.bin', 'terser')

head = f'// source:{hashlib.sha256(b"".join(open(f, "rb").read() for f in SRCS)).hexdigest()[:16]}\n'
if '--check' in sys.argv:
    ok = os.path.exists(OUT) and open(OUT, encoding='utf-8').readline() == head
    print('up to date' if ok else 'OUTDATED: run python3 scripts/build.py')
    sys.exit(0 if ok else 1)
if not os.path.exists(TOOL):
    os.makedirs(TOOL_DIR, exist_ok=True)
    subprocess.run(['npm', 'i', '--silent', 'terser@5'], cwd=TOOL_DIR, check=True)
out = subprocess.run([TOOL, *SRCS, '-c', '-m', '--module', '--ecma', '2022'], check=True, capture_output=True, text=True).stdout
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(head + out)
print(f'{os.path.relpath(OUT, ROOT)}: {sum(os.path.getsize(f) for f in SRCS) // 1024} KB -> {os.path.getsize(OUT) // 1024} KB')
