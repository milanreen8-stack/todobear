"""Files attached to tasks.

A file lies as FOLDER/<id> in the configuration folder (so it is part of every backup), next to it <id>.json (name,
type, size), for pictures <id>.thumb and for PDFs <id>.txt with their text for the search. The task only holds a short list in its ⚙ block (f). Files are served to the
person who may see the task: the owner of the list, or everyone in scope for the shared list. The views are the only
way to them, and only pictures, PDF, sound, video and plain text open in the browser; everything else is a download, so
an attached web page never runs with the rights of Home Assistant.
"""

from __future__ import annotations

import asyncio
from http import HTTPStatus
import json
import logging
import mimetypes
import os
from pathlib import Path
import re
import shutil
import sys
from typing import TYPE_CHECKING, Any
import unicodedata
from urllib.parse import quote, unquote
import uuid

from aiohttp import web

from homeassistant.components.http import KEY_HASS, KEY_HASS_USER, HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.requirements import async_process_requirements

from .const import DOMAIN
from .parser import read_meta

if TYPE_CHECKING:
    from .manager import ToDoApp

_LOGGER = logging.getLogger(__name__)

FOLDER = "todobear_files"
MB = 1024 * 1024
MAX_FILE = 50 * MB
MAX_TASK = 200 * MB
MAX_THUMB = 64 * 1024
# Home Assistant needs room for its own data (database, backups)
KEEP_FREE = 500 * MB
CHUNK = 1024 * 1024
FILE_ID = re.compile(r"^[0-9a-f]{32}$")
PDF = "application/pdf"
# Installed when the first PDF is there, not over manifest.json: without internet TodoBear would not start at all
PDF_READER = "pypdf>=7.4,<8"
PDF_SECONDS = 90
MAX_HITS = 200
INLINE = re.compile(r"^(image/(png|jpeg|gif|webp|avif|bmp)|application/pdf|text/plain|audio/[\w.+-]+|video/[\w.+-]+)$")


class FileError(Exception):
    """An upload or access that is refused; the card shows a text for the code."""

    def __init__(self, status: HTTPStatus, code: str) -> None:
        super().__init__(code)
        self.status, self.code = status, code


def clean_name(name: str) -> str:
    """File name without path and control characters, at most 120 characters, the ending kept."""
    name = re.sub(r"[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]", "", name.replace("\\", "/").rsplit("/", 1)[-1]).strip() or "file"
    if len(name) > 120:
        stem, dot, ext = name.rpartition(".")
        name = f"{stem[: 119 - len(ext)]}.{ext}" if dot and len(ext) <= 10 else name[:120]
    return name


class TaskFiles:
    """The attached files of one installation."""

    def __init__(self, app: ToDoApp) -> None:
        self.app = app
        self.hass = app.hass
        self.folder = Path(app.hass.config.path(FOLDER))
        self._lock = asyncio.Lock()
        self._indexing = asyncio.Lock()

    # ---------------------------------------------------------------- who may do what

    def may(self, user: Any, eid: str) -> bool:
        lists = self.app.task_lists()
        person = self.app.person_of_user(user.id if user else None)
        return eid in lists and bool(person) and (person in self.app.persons() if lists[eid] is None else lists[eid] == person)

    async def _task(self, user: Any, eid: str, uid: str) -> dict[str, Any]:
        if not self.may(user, eid):
            raise FileError(HTTPStatus.FORBIDDEN, "not_allowed")
        item = next((i for i in await self.app.list_items(eid) if i.get("uid") == uid), None)
        if item is None:
            raise FileError(HTTPStatus.NOT_FOUND, "no_task")
        return item

    async def find(self, user: Any, fid: str) -> tuple[str, dict[str, Any]]:
        """List and task the file is attached to, among the lists this user may see."""
        if FILE_ID.match(fid):
            for eid in self.app.task_lists():
                if self.may(user, eid):
                    for i in await self.app.list_items(eid):
                        if fid in file_ids(read_meta(i.get("description"))):
                            return eid, i
        raise FileError(HTTPStatus.NOT_FOUND, "no_file")

    # ---------------------------------------------------------------- disk (executor)

    def info(self, fid: str) -> dict[str, Any] | None:
        try:
            data = json.loads((self.folder / f"{fid}.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        return data if isinstance(data, dict) and (self.folder / fid).is_file() else None

    def _sum(self, ids: list[str]) -> int:
        return sum((self.folder / f).stat().st_size for f in ids if (self.folder / f).is_file())

    def _free(self) -> int:
        self.folder.mkdir(exist_ok=True)
        return shutil.disk_usage(self.folder).free

    def _finish(self, tmp: Path, fid: str, info: dict[str, Any]) -> None:
        (self.folder / f"{fid}.json").write_text(json.dumps(info, ensure_ascii=False), encoding="utf-8")
        tmp.replace(self.folder / fid)

    def _delete(self, fid: str) -> None:
        for name in (fid, f"{fid}.json", f"{fid}.thumb", f"{fid}.txt", f"{fid}.part"):
            (self.folder / name).unlink(missing_ok=True)

    # ---------------------------------------------------------------- upload, thumbnail, removal

    async def add(self, user: Any, eid: str, uid: str, name: str, length: int | None, content: Any) -> dict[str, Any]:
        """Take in one file and attach it to the task."""
        run = self.hass.async_add_executor_job
        item = await self._task(user, eid, uid)
        used = await run(self._sum, file_ids(read_meta(item.get("description"))))
        if length and length > MAX_FILE:
            raise FileError(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "too_large")
        if used + (length or 0) > MAX_TASK:
            raise FileError(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "task_full")
        if await run(self._free) < (length or MAX_FILE) + KEEP_FREE:
            raise FileError(HTTPStatus.INSUFFICIENT_STORAGE, "no_space")
        fid = uuid.uuid4().hex
        tmp = self.folder / f"{fid}.part"
        name = clean_name(name)
        kind = mimetypes.guess_type(name)[0] or "application/octet-stream"
        size = 0
        attached = False
        try:
            out = await run(tmp.open, "wb")
            try:
                async for chunk in content.iter_chunked(CHUNK):
                    size += len(chunk)
                    if size > MAX_FILE:
                        raise FileError(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "too_large")
                    await run(out.write, chunk)
            finally:
                await run(out.close)
            if length and size != length:
                raise FileError(HTTPStatus.BAD_REQUEST, "incomplete")
            entry = {"i": fid, "n": name, "s": size, "t": kind}
            async with self._lock:
                # The task as it is now: it may have changed, or got other files, during a long upload
                item = await self._task(user, eid, uid)
                meta = read_meta(item.get("description")) or {}
                if await run(self._sum, file_ids(meta)) + size > MAX_TASK:
                    raise FileError(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "task_full")
                await run(self._finish, tmp, fid, {"name": name, "type": kind, "size": size})
                meta["f"] = [*(meta.get("f") or []), entry]
                await self.app.update_item(eid, uid, meta, self.app.person_of_user(user.id))
                attached = True
            if kind == PDF:
                self.index_soon()
            return entry
        finally:
            if not attached:
                await run(self._delete, fid)

    async def set_thumb(self, user: Any, fid: str, data: bytes) -> None:
        await self.find(user, fid)
        if not data.startswith(b"\xff\xd8\xff") or len(data) > MAX_THUMB:
            raise FileError(HTTPStatus.BAD_REQUEST, "bad_thumb")
        await self.hass.async_add_executor_job((self.folder / f"{fid}.thumb").write_bytes, data)

    async def remove(self, user: Any, fid: str, task: tuple[str, str] | None = None) -> None:
        """Take a file off a task. Tasks of a series (recurring.py) have the same files: it is deleted with the last."""
        async with self._lock:
            eid, item = await self.find(user, fid)
            if task:
                eid, item = task[0], await self._task(user, *task)
                if fid not in file_ids(read_meta(item.get("description"))):
                    raise FileError(HTTPStatus.NOT_FOUND, "no_file")
            meta = read_meta(item.get("description")) or {}
            meta["f"] = [f for f in meta["f"] if not (isinstance(f, dict) and f.get("i") == fid)]
            if not meta["f"]:
                del meta["f"]
            await self.app.update_item(eid, item["uid"], meta, self.app.person_of_user(user.id))
            for other in self.app.all_task_lists():
                # A list that cannot be read may have it too: then clean_up decides
                if not self.app.is_available(other) or any(
                    fid in file_ids(read_meta(i.get("description"))) for i in await self.app.list_items(other)
                ):
                    return
        await self.hass.async_add_executor_job(self._delete, fid)

    # ---------------------------------------------------------------- text of PDFs, for the search

    @callback
    def index_soon(self) -> None:
        self.app.entry.async_create_background_task(self.hass, self.index(), "todo_app read PDFs")

    async def index(self) -> None:
        """Read the text of every attached PDF that has none yet, one after the other."""
        run = self.hass.async_add_executor_job
        async with self._indexing:
            fids = [
                fid for eid in self.app.all_task_lists() if self.app.is_available(eid)
                for i in await self.app.list_items(eid) for fid in pdf_ids(read_meta(i.get("description")))
            ]
            fids = await run(self._unread, list(dict.fromkeys(fids)))
            if not fids:
                return
            try:
                await async_process_requirements(self.hass, DOMAIN, [PDF_READER])
            except HomeAssistantError as err:  # no internet: again in the night
                _LOGGER.warning("Attached PDFs cannot be searched yet, %s could not be installed: %s", PDF_READER, err)
                return
            for fid in fids:
                text = await self._read_pdf(fid)
                if text is None:
                    return
                await run(self._keep_text, fid, text)

    def _unread(self, fids: list[str]) -> list[str]:
        return [f for f in fids if (self.folder / f).is_file() and not (self.folder / f"{f}.txt").exists()]

    async def _read_pdf(self, fid: str) -> bytes | None:
        """Text of a PDF, empty if it has none or is not readable. None: reading does not work here at the moment."""
        path = os.pathsep.join(p for p in sys.path if p)
        try:
            # -P: the folder of the script has modules named like those of Python (statistics)
            proc = await asyncio.create_subprocess_exec(
                sys.executable, "-P", str(Path(__file__).with_name("pdf_text.py")), str(self.folder / fid),
                stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL,
                env={**os.environ, "PYTHONPATH": path},
            )
        except OSError as err:
            _LOGGER.warning("Attached PDFs cannot be read: %s", err)
            return None
        try:
            text, _ = await asyncio.wait_for(proc.communicate(), PDF_SECONDS)
        except TimeoutError:
            text = b""
        finally:
            if proc.returncode is None:
                proc.kill()
                await proc.wait()
        if proc.returncode == 3:
            _LOGGER.warning("Attached PDFs cannot be read: pypdf is missing")
            return None
        return text if proc.returncode == 0 else b""

    def _keep_text(self, fid: str, text: bytes) -> None:
        if (self.folder / fid).is_file():  # removed in the meantime?
            (self.folder / f"{fid}.txt").write_text(unicodedata.normalize("NFC", text.decode("utf-8", "replace")), encoding="utf-8")

    async def search(self, user: Any, query: str) -> dict[str, str]:
        """File id and the words around a hit, for the PDFs at the tasks this user may see that have at least one word of
        the query. The card decides: the other words may be in the title or the notes."""
        words = unicodedata.normalize("NFC", query).lower().split()
        if not words:
            return {}
        fids = [
            fid for eid in self.app.task_lists() if self.may(user, eid)
            for i in await self.app.list_items(eid) for fid in pdf_ids(read_meta(i.get("description")))
        ]
        return await self.hass.async_add_executor_job(self._search, list(dict.fromkeys(fids)), words)

    def _search(self, fids: list[str], words: list[str]) -> dict[str, str]:
        # The longest word says most, so the excerpt begins there
        wanted = [_wanted(w) for w in sorted(dict.fromkeys(words), key=len, reverse=True)]
        found: list[tuple[int, str, str]] = []
        for fid in fids:
            try:
                text = (self.folder / f"{fid}.txt").read_text(encoding="utf-8")
            except OSError:
                continue
            if hits := [hit for w in wanted if (hit := w.search(text))]:
                found.append((len(hits), fid, _excerpt(text, hits)))
        found.sort(key=lambda f: -f[0])
        return {fid: text for _, fid, text in found[:MAX_HITS]}

    # ---------------------------------------------------------------- clean-up

    async def clean_up(self) -> int:
        """Every night: delete files no task holds any more, once they were found so on two nights in a row. If one of
        the lists cannot be read or lost its file, nothing is deleted."""
        async with self._lock:
            if not await self.hass.async_add_executor_job(self.folder.is_dir):
                return 0
            used: set[str] = set()
            for eid in self.app.all_task_lists():
                if not self.app.is_whole(eid):
                    return 0
                for i in await self.app.list_items(eid):
                    used.update(file_ids(read_meta(i.get("description"))))
            gone = await self.hass.async_add_executor_job(self._clean, used)
        if gone:
            _LOGGER.info("Deleted %s attached files that no task holds any more", gone)
        return gone

    def _clean(self, used: set[str]) -> int:
        gone = 0
        for path in list(self.folder.iterdir()):
            fid, _, ext = path.name.partition(".")
            if ext == "txt" and FILE_ID.match(fid) and not (self.folder / fid).exists():
                path.unlink(missing_ok=True)  # read while the file was being removed
            if not FILE_ID.match(fid) or ext not in ("", "part"):
                continue
            mark = self.folder / f"{fid}.unused"
            if fid in used:
                mark.unlink(missing_ok=True)
            elif mark.exists():
                self._delete(fid)
                mark.unlink(missing_ok=True)
                gone += 1
            else:
                mark.touch()
        return gone


def file_ids(meta: dict[str, Any] | None) -> list[str]:
    """Ids of the files in a ⚙ block."""
    files = (meta or {}).get("f")
    return [f["i"] for f in files if isinstance(f, dict) and FILE_ID.match(str(f.get("i")))] if isinstance(files, list) else []


FORMS = {"a": "aàáâäãå", "c": "cç", "e": "eèéêë", "i": "iìíîï", "n": "nñ", "o": "oòóôöõ", "u": "uùúûü", "y": "yýÿ"}


def _wanted(word: str) -> re.Pattern[str]:
    """Pattern for one word: "muell", "mull" and "müll" find each other. The same rules as in the cards
    (frontend-src/aufgaben/suche.js, fueSuchMuster)."""

    def one(c: str) -> str:
        forms = FORMS.get(unicodedata.normalize("NFD", c)[0])
        return f"[{forms}]" if forms else re.escape(c)

    out = []
    for part in re.findall(r"ss|ß|ae|oe|ue|.", word, re.DOTALL):
        if part in ("ss", "ß"):
            out.append("(?:ss|ß)")
        elif len(part) == 2:
            out.append(f"(?:{one(part[0])}{one('e')}|{ {'ae': 'ä', 'oe': 'ö', 'ue': 'ü'}[part]})")
        elif part in "äöü":
            out.append(f"(?:{ {'ä': 'a', 'ö': 'o', 'ü': 'u'}[part]}e|{one(part)})")
        else:
            out.append(one(part))
    return re.compile("".join(out), re.IGNORECASE)


def _excerpt(text: str, hits: list[re.Match[str]]) -> str:
    """The words around the first hit, and a short piece around each other one that is not in there."""
    pieces: list[tuple[int, int]] = []
    for hit in hits:
        if not any(a <= hit.start() and hit.end() <= b for a, b in pieces):
            pieces.append((max(0, hit.start() - (20 if pieces else 40)), hit.end() + (30 if pieces else 120)))
    return " … ".join(text[a:b].strip() for a, b in pieces)


def pdf_ids(meta: dict[str, Any] | None) -> list[str]:
    files = (meta or {}).get("f")
    return file_ids({"f": [f for f in files if isinstance(f, dict) and f.get("t") == PDF]}) if isinstance(files, list) else []


def _files(hass: HomeAssistant) -> TaskFiles:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise FileError(HTTPStatus.SERVICE_UNAVAILABLE, "not_ready")
    return entries[0].runtime_data.files


def _checked(fid: str) -> str:
    """Becomes part of a path, so it is looked at before anything else happens."""
    if not FILE_ID.fullmatch(fid):
        raise FileError(HTTPStatus.NOT_FOUND, "no_file")
    return fid


class _View(HomeAssistantView):
    requires_auth = True

    def _refused(self, err: FileError) -> web.Response:
        return self.json({"error": err.code}, err.status)


class UploadView(_View):
    """POST the bytes of a file: ?list=<to-do entity>&task=<uid>. The name comes percent-encoded in the header
    X-File-Name: in the address, Home Assistant's request filter would refuse some names."""

    url = "/api/todo_app/files"
    name = "api:todo_app:files"

    async def post(self, request: web.Request) -> web.Response:
        q = request.query
        try:
            entry = await _files(request.app[KEY_HASS]).add(
                request[KEY_HASS_USER], q.get("list", ""), q.get("task", ""), unquote(request.headers.get("X-File-Name", "")),
                request.content_length, request.content,
            )
        except FileError as err:
            return self._refused(err)
        return self.json(entry)


class FileView(_View):
    """GET opens (or with ?download=1 downloads) a file, DELETE removes it from its task (?list=<to-do entity>&task=<uid>)."""

    url = "/api/todo_app/files/{fid}"
    name = "api:todo_app:file"

    async def get(self, request: web.Request, fid: str) -> web.StreamResponse:
        try:
            _checked(fid)
            files = _files(request.app[KEY_HASS])
            await files.find(request[KEY_HASS_USER], fid)
            info = await files.hass.async_add_executor_job(files.info, fid)
            if info is None:
                raise FileError(HTTPStatus.NOT_FOUND, "no_file")
        except FileError as err:
            return self._refused(err)
        inline = bool(INLINE.match(info["type"])) and "download" not in request.query
        return web.FileResponse(files.folder / fid, headers={
            "Content-Type": f"{info['type']}; charset=utf-8" if info["type"] == "text/plain" else info["type"] if inline else "application/octet-stream",
            "Content-Disposition": f"{'inline' if inline else 'attachment'}; filename*=UTF-8''{quote(info['name'], safe='')}",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
        })

    async def delete(self, request: web.Request, fid: str) -> web.Response:
        try:
            q = request.query
            task = (q["list"], q["task"]) if q.get("list") and q.get("task") else None
            await _files(request.app[KEY_HASS]).remove(request[KEY_HASS_USER], _checked(fid), task)
        except FileError as err:
            return self._refused(err)
        return self.json({"ok": True})


class ThumbView(_View):
    """Small JPEG of a picture, made by the card that uploaded it."""

    url = "/api/todo_app/files/{fid}/thumb"
    name = "api:todo_app:file_thumb"

    async def get(self, request: web.Request, fid: str) -> web.StreamResponse:
        try:
            _checked(fid)
            files = _files(request.app[KEY_HASS])
            await files.find(request[KEY_HASS_USER], fid)
        except FileError as err:
            return self._refused(err)
        path = files.folder / f"{fid}.thumb"
        if not await files.hass.async_add_executor_job(path.is_file):
            return self._refused(FileError(HTTPStatus.NOT_FOUND, "no_thumb"))
        return web.FileResponse(path, headers={"Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"})

    async def post(self, request: web.Request, fid: str) -> web.Response:
        try:
            _checked(fid)
            if (request.content_length or 0) > MAX_THUMB:
                raise FileError(HTTPStatus.BAD_REQUEST, "bad_thumb")
            await _files(request.app[KEY_HASS]).set_thumb(request[KEY_HASS_USER], fid, await request.content.read(MAX_THUMB + 1))
        except FileError as err:
            return self._refused(err)
        return self.json({"ok": True})
