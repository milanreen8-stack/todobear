"""Lists whose file was lost (safety.py): full disk or power failure while Local To-do was writing."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
from unittest.mock import patch

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.helpers import issue_registry as ir

from custom_components.todo_app import safety
from custom_components.todo_app.const import DOMAIN

from .test_household_shopping import MIRROR, OWN, names, shop, together  # noqa: F401
from .test_households import SHARED, Home, look, settle, shared, two  # noqa: F401
from .test_integration import add, items, setup  # noqa: F401

ANNA = "todo.aufgaben_anna"
EMPTY = ["", "half", "zeros"]


async def lose(hass: HomeAssistant, app, eid: str, how: str = "") -> Path:
    """What a restart finds after a write that broke off."""
    entry, path = app._files()[eid]
    assert await hass.config_entries.async_unload(entry.entry_id)
    whole = path.read_text()
    path.write_text({"": "", "half": whole[: len(whole) // 2], "zeros": "\0" * len(whole)}[how])
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return path


@pytest.mark.parametrize("how", EMPTY)
async def test_list_comes_back(hass: HomeAssistant, setup, how) -> None:  # noqa: F811
    app = setup["entry"].runtime_data
    for n in range(6):
        await add(hass, ANNA, f"T{n}", '⚙ {"l":"Haus"}')
    await app.async_check_files()
    before = await items(hass, ANNA)
    path = await lose(hass, app, ANNA, how)
    new = []
    if how == "zeros":
        assert not app.is_available(ANNA)  # Local To-do does not even start with it
    else:
        assert not await items(hass, ANNA)
        # No room to bring it back at first, and someone types meanwhile
        with patch.object(safety, "_write", side_effect=OSError):
            await app.async_check_files()
        await add(hass, ANNA, "Neu", "Notiz")
        new = [("Neu", "Notiz")]
        assert not app.is_whole(ANNA)
    await app.async_check_files()
    after = await items(hass, ANNA)
    assert after[:6] == before and [(i["summary"], i["description"]) for i in after[6:]] == new
    assert app.is_whole(ANNA) and safety._whole(path)
    app._check_issues()
    issue = ir.async_get(hass).async_get_issue(DOMAIN, f"restored_{ANNA}")
    assert issue and issue.translation_key == "list_restored" and "Anna" in issue.translation_placeholders["list"]
    app.data["restored"][ANNA] -= 8 * 24 * 3600
    app._check_issues()
    assert ir.async_get(hass).async_get_issue(DOMAIN, f"restored_{ANNA}") is None


async def test_emptied_on_purpose_stays_empty(hass: HomeAssistant, setup) -> None:  # noqa: F811
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "Weg")
    await app.async_check_files()
    await hass.services.async_call("todo", "remove_item", {"entity_id": ANNA, "item": "Weg"}, blocking=True)
    await hass.config_entries.async_reload(app._files()[ANNA][0].entry_id)
    await app.async_check_files()
    assert await items(hass, ANNA) == [] and app.data["restored"] == {}


async def test_disk_full(hass: HomeAssistant, setup) -> None:  # noqa: F811
    """While Home Assistant still knows the list it is only saved again. After a restart it waits for room on the disk."""
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "Alt")
    await app.async_check_files()
    entry, path = app._files()[ANNA]
    await add(hass, ANNA, "Neu")
    path.write_text("")
    await app.async_check_files()
    assert "Neu" in path.read_text() and len(await items(hass, ANNA)) == 2 and app.data["restored"] == {}
    await app.async_check_files()

    await lose(hass, app, ANNA)
    with patch.object(safety, "_write", side_effect=OSError(28, "No space left on device")):
        await app.async_check_files()
        assert not app.is_whole(ANNA)
        assert await app.files.clean_up() == 0
    await app.async_check_files()
    assert {i["summary"] for i in await items(hass, ANNA)} == {"Alt", "Neu"} and app.is_whole(ANNA)

    copy = safety._copy_path(path.parent, entry.entry_id)
    assert copy.stat().st_mode & 0o777 == 0o600
    await app.async_tidy_copies()
    assert copy.exists()
    await hass.config_entries.async_remove(setup["entry"].entry_id)
    assert not list(path.parent.glob("todo_app.list.*")) and path.exists()


@pytest.mark.parametrize("copied", [True, False])
@pytest.mark.parametrize("side", ["own", "guest"])
async def test_shared_shopping_list(shop, side, copied) -> None:  # noqa: F811
    """The other household loses nothing, and what the copy does not have yet comes back from there."""
    home, eid = (shop.a, OWN) if side == "own" else (shop.b, shop.mirror)
    if copied:
        await home.app.async_check_files()
    await add(home.hass, eid, "Butter")
    await home.hass.async_block_till_done()
    before = await together(shop)
    assert set(before) == {"Milch", "Schrauben", "Butter"}
    told = [list(i) for _, i, _ in shop.a.app._arrived.values()]
    await lose(home.hass, home.app, eid)
    # The other household writes before the check of every minute has seen it
    await look(shop)
    await home.app.async_check_files()
    after = await together(shop)
    assert sorted(after) == sorted(before) and len(await items(shop.a.hass, OWN)) == 3
    assert not any(m.get("raw") for _, m in after.values())
    assert [i for _, i, _ in shop.a.app._arrived.values()] == told  # nobody hears of it as something new


async def test_shared_tasks(shared) -> None:  # noqa: F811
    a, b = shared.a, shared.b
    await a.app.async_check_files()
    await a.remove("Rasen")
    await add(a.hass, SHARED, "Tor", '⚙ {"l":"Garten"}')
    await a.update("Hecke", meta={"no": "Unten"})
    await settle(shared)
    await lose(a.hass, a.app, SHARED)
    for _ in range(5):
        await look(shared)
        await asyncio.sleep(0.02)
    assert set(await b.tasks()) == {"Hecke", "Tor"}
    await a.app.async_check_files()
    await settle(shared)
    for x in (a, b):
        there = await x.tasks()
        assert set(there) == {"Hecke", "Tor"} and json.loads(there["Hecke"]["description"][1:])["no"] == "Unten"


async def test_mark_of_a_forgotten_connection(shared) -> None:  # noqa: F811
    """The storage of the integration was deleted: the list can be shared again."""
    a = shared.a
    a.app.async_stop_households()
    a.app.data["households"] = {}
    await a.app.async_drop_marks()
    marker = next(i for i in await items(a.hass, SHARED) if i["summary"] == "⚙ Listen")
    assert [e.get("h") for e in json.loads(marker["description"]) if e["n"] == "Garten"] == [None]
    assert (await a.call("invite_household", list="Garten", shared=True))["link"]
    # A connection that is there keeps its mark
    await shared.b.app.async_drop_marks()
    assert '"h"' in next(i for i in await items(shared.b.hass, SHARED) if i["summary"] == "⚙ Listen")["description"]


async def test_no_copy_of_a_deleted_person(hass: HomeAssistant, setup) -> None:  # noqa: F811
    app = setup["entry"].runtime_data
    await add(hass, ANNA, "Geheim")
    await app.async_check_files()
    entry, path = app._files()[ANNA]
    copy = safety._copy_path(path.parent, entry.entry_id)
    await app.async_tidy_copies()
    assert copy.is_file()
    del app.data["lists"]["persons"]["person.anna"]
    await app.async_tidy_copies()
    assert not copy.is_file()
