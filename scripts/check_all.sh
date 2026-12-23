#!/bin/sh
# Alles, was GitHub bei jedem Push prüft (.github/workflows/validate.yml), außer hassfest und hacs. Vor jedem Push laufen lassen:
#   PY313=/tmp/venv-ha PY314=/tmp/venv-314 PLAYWRIGHT_DIR=/opt/node-tools scripts/check_all.sh
cd "$(dirname "$0")/.." || exit 1
aus=$(mktemp -d); trap 'rm -rf "$aus"' EXIT
lauf() { name=$1; shift; ( "$@" > "$aus/$name" 2>&1 || touch "$aus/$name.rot" ) & }
lauf ruff "$PY313/bin/ruff" check --select F,E9 custom_components
lauf bau python3 scripts/build.py --check
lauf i18n node scripts/check_i18n.mjs
lauf grenzen node scripts/check_grenzen.mjs
lauf js node --test "tests/js/*.test.mjs"
lauf cloud node --test "cloud/**/test/*.test.mjs"
lauf py313 "$PY313/bin/pytest" -q tests
lauf py314 "$PY314/bin/pytest" -q tests
# Die App-Tests dauern am längsten: in drei Teilen nach dem Anfangsbuchstaben
lauf app1 node --test --test-name-pattern="/^[A-D]/" tests/app/app.test.mjs
lauf app2 node --test --test-name-pattern="/^[E-M]/" tests/app/app.test.mjs
lauf app3 node --test --test-name-pattern="/^[^A-M]/" tests/app/app.test.mjs
wait
rot=0
for f in "$aus"/*; do
  case "$f" in *.rot) continue ;; esac
  if [ -e "$f.rot" ]; then rot=1; echo "ROT   $(basename "$f")"; tail -n 25 "$f"; else echo "grün  $(basename "$f")"; fi
done
exit $rot
