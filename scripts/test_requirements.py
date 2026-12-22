"""Print the packages the tests need on top of the harness: the frontend and Local To-do, and habluetooth (the harness
patches it, but leaves its version open), in the versions the installed Home Assistant expects."""

import json
from pathlib import Path

import homeassistant

base = Path(homeassistant.__file__).parent / "components"
for name in ("frontend", "local_todo"):
    print(*json.loads((base / name / "manifest.json").read_text())["requirements"])
constraints = Path(homeassistant.__file__).parent / "package_constraints.txt"
print(*(z for z in constraints.read_text().splitlines() if z.startswith("habluetooth==")))
