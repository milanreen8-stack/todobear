"""A copy of each to-do list, in case its file is lost.

Local To-do writes a list straight into its file. If the disk is full or the power fails at that moment, an empty or
half file is left, and after the next start the list is simply empty. So every minute this part copies the lists that
changed (.storage/todo_app.list.<config entry>.ics, written in one go). A file that does not end like a calendar was not
written to the end: then the list comes back from the copy. A list someone emptied has a proper file and stays empty.

Until a list is back it is in _held: nobody may take what is missing for deleted (households.py, files.py).
"""

from __future__ import annotations

import asyncio
import logging
import os
from pathlib import Path
import time
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CoreState
from homeassistant.helpers import entity_registry as er

from .const import STORAGE_KEY
from .core import Core
from .parser import MARKER

_LOGGER = logging.getLogger(__name__)

END = "END:VCALENDAR"


def _copy_path(folder: Path, entry_id: str) -> Path:
    return folder / f"{STORAGE_KEY}.list.{entry_id}.ics"


def _whole(path: Path) -> str | None:
    """The file if it was written to the end, else None."""
    try:
        text = path.read_bytes().decode()
    except (OSError, UnicodeDecodeError):
        return None
    return text if text.rstrip().endswith(f"\n{END}") else None


def _read(path: Path) -> str | None:
    """Like _whole. Home Assistant may be writing it right now, so a broken one is looked at again."""
    for wait in (0.2, 0.5, 0):
        if (text := _whole(path)) is not None:
            return text
        time.sleep(wait)
    return None


def _write(path: Path, text: str, mode: int) -> None:
    """All or nothing."""
    new = path.with_name(f"{path.name}.new")
    try:
        with os.fdopen(os.open(new, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, mode), "wb") as f:
            f.write(text.encode())
            f.flush()
            os.fsync(f.fileno())
        new.replace(path)
    except OSError:
        new.unlink(missing_ok=True)
        raise


def remove_copies(folder: Path, keep: set[str] | frozenset[str] = frozenset()) -> None:
    """Delete the copies, except those of these config entries."""
    wanted = {_copy_path(folder, k).name for k in keep}
    for path in folder.glob(f"{STORAGE_KEY}.list.*"):
        if path.name not in wanted:
            path.unlink(missing_ok=True)


class Safety(Core):
    """Copies of the lists, and bringing back one that was lost."""

    def __init__(self, *args: Any) -> None:
        super().__init__(*args)
        self._copied: dict[str, tuple[int, int]] = {}  # config entry → its file as last copied (time, size)
        self._checking = asyncio.Lock()

    def _files(self) -> dict[str, tuple[ConfigEntry, Path]]:
        """The app's Local To-do lists with their config entry and file."""
        reg, out = er.async_get(self.hass), {}
        for eid in self.kept_lists():
            ent = reg.async_get(eid)
            entry = self.hass.config_entries.async_get_entry(ent.config_entry_id) if ent and ent.config_entry_id else None
            if entry and entry.domain == "local_todo" and not entry.disabled_by and (key := entry.data.get("storage_key")):
                out[eid] = (entry, Path(self.hass.config.path(f".storage/local_todo.{key}.ics")))
        return out

    async def is_lost(self, eid: str) -> bool:
        """The list came up empty between two checks."""
        if not (known := self._files().get(eid)):
            return False
        entry, path = known

        def look() -> bool:
            try:
                st = path.stat()
            except FileNotFoundError:
                return _copy_path(path.parent, entry.entry_id).is_file()
            return self._copied.get(entry.entry_id) != (st.st_mtime_ns, st.st_size) and _whole(path) is None

        return await self.hass.async_add_executor_job(look)

    async def async_check_files(self) -> None:
        """Copy what changed, bring back what is lost."""
        async with self._checking:
            for eid, (entry, path) in self._files().items():
                try:
                    await self._check_file(eid, entry, path)
                except Exception:  # noqa: BLE001 - disk still full, list still starting: again in a minute
                    _LOGGER.debug("Could not check the file of %s", eid, exc_info=True)

    async def _check_file(self, eid: str, entry: ConfigEntry, path: Path) -> None:
        run = self.hass.async_add_executor_job
        copy = _copy_path(path.parent, entry.entry_id)

        def stat() -> tuple[int, int] | None:
            try:
                st = path.stat()
            except FileNotFoundError:
                return None
            return st.st_mtime_ns, st.st_size

        sig = await run(stat)
        if eid in self._held:
            await self._bring_back(eid, entry, path, copy, sig)
            return
        if sig and self._copied.get(entry.entry_id) == sig:
            return
        if (text := await run(_read if sig else _whole, path)) is not None:
            if text != await run(_whole, copy):
                await run(_write, copy, text, 0o600)
            if sig:
                self._copied[entry.entry_id] = sig
            return
        items = await self._items(eid)
        if items and self.hass.state is CoreState.running:
            # Saving failed, but Home Assistant still knows the list: have it saved again
            await self._todo("update_item", eid, item=items[0]["uid"], rename=items[0]["summary"])
        elif sig or await run(copy.is_file):
            self._held.add(eid)
            await self._bring_back(eid, entry, path, copy, sig)

    async def _bring_back(self, eid: str, entry: ConfigEntry, path: Path, copy: Path, sig: tuple[int, int] | None) -> None:
        run = self.hass.async_add_executor_job
        async with self._reminder_lock, self._shop_lock:
            text = await run(_whole, copy)
            if text is not None:
                # Whatever was added since the list came up empty
                added = [i for i in await self._items(eid) if f"UID:{i['uid']}" not in text and i.get("summary") != MARKER]
                await run(_write, path, text, 0o644)
                await self.hass.config_entries.async_reload(entry.entry_id)
                for i in added:
                    data = {k: i[k] for k in ("description",) if i.get(k)}
                    if due := i.get("due"):
                        data["due_date" if len(due) == 10 else "due_datetime"] = due
                    await self._todo("add_item", eid, item=i["summary"], **data)
                if "BEGIN:VTODO" in text:
                    _LOGGER.warning("The file of %s was damaged, the list was brought back from the copy", eid)
                    self.data["restored"][eid] = int(time.time())
            # Without a copy (nothing was copied yet) at least what another household knows
            self._list_back(eid)
            self._held.discard(eid)
            self._save()
            if text is None and sig:
                self._copied[entry.entry_id] = sig

    async def async_tidy_copies(self) -> None:
        """Lists that are gone or not the app's any more need no copy."""
        reg = er.async_get(self.hass)
        keep = {ent.config_entry_id for eid in self.kept_lists() if (ent := reg.async_get(eid)) and ent.config_entry_id}
        await self.hass.async_add_executor_job(remove_copies, Path(self.hass.config.path(".storage")), keep)

    def _list_back(self, eid: str) -> None:
        """The list was lost and is back, perhaps without the last changes (households.py)."""
        raise NotImplementedError
