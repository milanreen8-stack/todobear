"""Print the packages the tests need on top of the harness: the frontend and Local To-do, in the versions the
installed Home Assistant expects."""

import json
from pathlib import Path

import homeassistant

base = Path(homeassistant.__file__).parent / "components"
for name in ("frontend", "local_todo"):
    print(*json.loads((base / name / "manifest.json").read_text())["requirements"])
