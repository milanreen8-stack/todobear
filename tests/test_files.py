"""Files attached to tasks: upload, access, limits, removal and the nightly clean-up."""

from __future__ import annotations

from unittest.mock import patch
from urllib.parse import quote

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.requirements import RequirementsNotFound
from yarl import URL

from custom_components.todo_app import files as mod

from .test_integration import add, install, items, meta, prepare

ANNA, BEN, SHARED = "todo.aufgaben_anna", "todo.aufgaben_ben", "todo.aufgaben_geteilt"
UP = "/api/todo_app/files"


@pytest.fixture
async def anna(hass: HomeAssistant, tmp_path, hass_client):
    """Signed in as Anna, one task in every list."""
    await prepare(hass, tmp_path)
    app = (await install(hass)).runtime_data
    user = next(u for u in await hass.auth.async_get_users() if u.name == "Anna")
    token = await hass.auth.async_create_refresh_token(user, "https://example.com/")
    client = await hass_client(hass.auth.async_create_access_token(token))
    uids = {}
    for eid in (ANNA, BEN, SHARED):
        await add(hass, eid, "Steuer", '⚙ {"l":"Haus","no":"Notiz"}')
        uids[eid] = (await items(hass, eid))[0]["uid"]

    async def up(name="Bescheid.pdf", data=b"%PDF-1.4", eid=ANNA, uid=None):
        return await client.post(UP, params={"list": eid, "task": uid or uids[eid]}, headers={"X-File-Name": quote(name)}, data=data)

    return type("A", (), {"app": app, "client": client, "uids": uids, "up": staticmethod(up), "folder": tmp_path / mod.FOLDER})


async def test_upload_open_remove(hass: HomeAssistant, anna) -> None:
    res = await anna.up("../../Bescheid 2025.pdf")
    entry = await res.json()
    assert res.status == 200 and entry["n"] == "Bescheid 2025.pdf" and entry["s"] == 8 and entry["t"] == "application/pdf"
    m = meta((await items(hass, ANNA))[0])
    assert m["f"] == [entry] and m["no"] == "Notiz"
    url = f"{UP}/{entry['i']}"
    res = await anna.client.get(url)
    assert await res.read() == b"%PDF-1.4" and res.headers["Content-Type"] == "application/pdf"
    assert res.headers["Content-Disposition"] == "inline; filename*=UTF-8''Bescheid%202025.pdf"
    assert res.headers["X-Content-Type-Options"] == "nosniff"
    assert (await anna.client.get(url + "?download=1")).headers["Content-Disposition"].startswith("attachment")
    # A done task keeps its files
    await hass.services.async_call("todo", "update_item", {"entity_id": ANNA, "item": anna.uids[ANNA], "status": "completed"}, blocking=True)
    assert (await anna.client.get(url)).status == 200
    assert (await anna.client.delete(url)).status == 200
    assert "f" not in meta((await items(hass, ANNA))[0]) and list(anna.folder.iterdir()) == []
    assert (await anna.client.get(url)).status == 404


@pytest.mark.parametrize("name", ["seite.html", "bild.svg", "skript.js", "daten.xml", "ohne"])
async def test_active_content_is_only_downloaded(hass: HomeAssistant, anna, name) -> None:
    entry = await (await anna.up(name, b"<script>alert(1)</script>")).json()
    res = await anna.client.get(f"{UP}/{entry['i']}")
    assert res.headers["Content-Type"] == "application/octet-stream" and res.headers["Content-Disposition"].startswith("attachment")


async def test_access(hass: HomeAssistant, anna, hass_client_no_auth, hass_client) -> None:
    """Own and shared lists only; not signed in: nothing."""
    assert (await anna.up(eid=SHARED)).status == 200
    assert (await anna.up(eid=BEN)).status == 403
    assert (await anna.up(eid="todo.einkauf", uid="x")).status == 403
    assert (await anna.up(uid="gibtsnicht")).status == 404
    fid = "a" * 32
    anna.folder.mkdir(exist_ok=True)
    (anna.folder / fid).write_bytes(b"geheim")
    (anna.folder / f"{fid}.json").write_text('{"name":"x.txt","type":"text/plain","size":6}')
    await hass.services.async_call("todo", "update_item", {"entity_id": BEN, "item": anna.uids[BEN], "description": f'⚙ {{"f":[{{"i":"{fid}","n":"x.txt","s":6}}]}}'}, blocking=True)
    for method in ("get", "delete"):
        assert (await getattr(anna.client, method)(f"{UP}/{fid}")).status == 404
    own = (await (await anna.up()).json())["i"]
    stranger = await hass_client_no_auth()
    assert (await stranger.get(f"{UP}/{own}")).status == 401
    assert (await stranger.post(UP, data=b"x")).status == 401
    # Signed in, but no person of the app (the test harness' admin)
    assert (await (await hass_client()).get(f"{UP}/{own}")).status == 404
    assert (await anna.client.get(f"{UP}/..%2f..%2fconfiguration.yaml")).status in (400, 404)


async def test_limits(hass: HomeAssistant, anna, monkeypatch) -> None:
    monkeypatch.setattr(mod, "MAX_FILE", 100)
    monkeypatch.setattr(mod, "MAX_TASK", 250)
    assert (await (await anna.up(data=b"x" * 101)).json())["error"] == "too_large"

    async def stream():
        for _ in range(5):
            yield b"x" * 40

    assert (await (await anna.up(data=stream())).json())["error"] == "too_large"
    for _ in range(2):
        assert (await anna.up(data=b"x" * 100)).status == 200
    assert (await (await anna.up(data=b"x" * 51)).json())["error"] == "task_full"
    # Many small files are fine
    for _ in range(5):
        assert (await anna.up(data=b"x" * 10)).status == 200
    assert len(meta((await items(hass, ANNA))[0])["f"]) == 7
    assert not [p for p in anna.folder.iterdir() if p.suffix == ".part"] and len(list(anna.folder.iterdir())) == 14
    monkeypatch.setattr(mod, "KEEP_FREE", 10**18)
    assert (await (await anna.up(data=b"x", eid=SHARED)).json())["error"] == "no_space"


async def test_task_deleted_during_upload(hass: HomeAssistant, anna) -> None:
    async def stream():
        yield b"a"
        await hass.services.async_call("todo", "remove_item", {"entity_id": ANNA, "item": anna.uids[ANNA]}, blocking=True)
        yield b"b"

    assert (await anna.up(data=stream())).status == 404
    # The task may already be gone when the upload is looked at for the first time: then there is no folder yet
    assert not anna.folder.exists() or list(anna.folder.iterdir()) == []


async def test_thumb(hass: HomeAssistant, anna) -> None:
    fid = (await (await anna.up("Foto.jpg", b"\xff\xd8\xff\x00")).json())["i"]
    url = f"{UP}/{fid}/thumb"
    assert (await anna.client.get(url)).status == 404
    assert (await anna.client.post(url, data=b"<svg>")).status == 400
    assert (await anna.client.post(url, data=b"\xff\xd8\xff" + b"x" * mod.MAX_THUMB)).status == 400
    assert (await anna.client.post(url, data=b"\xff\xd8\xffklein")).status == 200
    assert await (await anna.client.get(url)).read() == b"\xff\xd8\xffklein"


async def test_clean_up(hass: HomeAssistant, anna) -> None:
    """Files of a deleted task go on the second night, and never while a list cannot be read."""
    files = anna.app.files
    keep = (await (await anna.up(eid=SHARED)).json())["i"]
    gone = (await (await anna.up()).json())["i"]
    assert await files.clean_up() == 0
    await hass.services.async_call("todo", "remove_item", {"entity_id": ANNA, "item": anna.uids[ANNA]}, blocking=True)
    assert await files.clean_up() == 0 and (anna.folder / gone).exists()
    state = hass.states.get(BEN)
    hass.states.async_set(BEN, "unavailable")
    assert await files.clean_up() == 0 and (anna.folder / gone).exists()
    hass.states.async_set(BEN, state.state, state.attributes)
    assert await files.clean_up() == 1
    assert sorted(p.name for p in anna.folder.iterdir()) == [keep, f"{keep}.json"]


def test_clean_name() -> None:
    assert mod.clean_name("C:\\Bilder\\a.png") == "a.png"
    assert mod.clean_name("a\u202egnp.exe\n") == "agnp.exe"
    assert mod.clean_name("..") == ".." and mod.clean_name("") == "file"
    assert mod.clean_name("x" * 300 + ".pdf").endswith(".pdf") and len(mod.clean_name("x" * 300 + ".pdf")) == 120


@pytest.mark.parametrize("fid", ["..%2f..%2fconfiguration.yaml", "../../configuration.yaml", ".storage", "x" * 32, "a" * 31, "A" * 32])
async def test_only_ids_become_a_path(hass: HomeAssistant, anna, fid) -> None:
    """Even if the search let everything through, an address that is no id gets nowhere near the disk."""
    async def everything(*_):
        return ANNA, {}

    with patch.object(mod.TaskFiles, "find", everything), patch.object(mod.TaskFiles, "info", side_effect=AssertionError), \
            patch.object(mod.TaskFiles, "remove", side_effect=AssertionError), patch.object(mod.TaskFiles, "set_thumb", side_effect=AssertionError):
        for method, end in (("get", ""), ("delete", ""), ("get", "/thumb"), ("post", "/thumb")):
            res = await anna.client.request(method, URL(f"{UP}/{fid}{end}", encoded=True))
            # Home Assistant itself refuses encoded slashes with 400
            assert res.status == (400 if "%" in fid else 404)
            if "/" not in fid and "%" not in fid:
                assert await res.json() == {"error": "no_file"}


def pdf(*lines: str) -> bytes:
    """A small PDF with one line of text each (WinAnsi, so umlauts work)."""
    text = b" T* ".join(b"(" + z.encode("cp1252") + b") Tj" for z in lines)
    stream = b"BT /F1 12 Tf 14 TL 50 700 Td " + text + b" ET"
    parts = [
        b"<</Type/Catalog/Pages 2 0 R>>", b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
        b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
        b"<</Length %d>>stream\n%s\nendstream" % (len(stream), stream),
        b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>",
    ]
    out, at = b"%PDF-1.4\n", []
    for n, part in enumerate(parts, 1):
        at.append(len(out))
        out += b"%d 0 obj%s endobj\n" % (n, part)
    start = len(out)
    out += b"xref\n0 6\n0000000000 65535 f \n" + b"".join(b"%010d 00000 n \n" % a for a in at)
    return out + b"trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % start


async def test_search_in_pdfs(hass: HomeAssistant, anna, hass_ws_client) -> None:
    """Text is read after the upload, found without regard to case and line breaks, and only at tasks one may see."""
    files = anna.app.files
    mine = (await (await anna.up(data=pdf("Rechnung Müller", "Betrag 124,50 Euro für Hand-", "werker"))).json())["i"]
    shared = (await (await anna.up(data=pdf("Betrag offen"), eid=SHARED)).json())["i"]
    broken = (await (await anna.up(data=b"%PDF-1.4 kaputt")).json())["i"]
    await anna.up("Betrag.txt", b"Betrag")
    await files.index()
    assert (anna.folder / f"{broken}.txt").read_text() == ""
    users = await hass.auth.async_get_users()
    user = next(u for u in users if files.may(u, ANNA))
    hits = await files.search(user, "  BETRAG ")
    assert set(hits) == {mine, shared} and "Müller Betrag 124,50 Euro für Handwerker" in hits[mine]
    assert set(await files.search(user, "mu\u0308ller")) == {mine}
    with patch.object(anna.app, "person_of_user", return_value="person.ben"):
        assert set(await files.search(user, "betrag")) == {shared}
    # Order and spelling of umlauts do not matter, one word is enough here (the other may be in the title)
    assert "Rechnung Müller" in (await files.search(user, "handwerker mueller"))[mine]
    assert set(await files.search(user, "muller steuer")) == {mine}
    assert await files.search(user, ".*") == {} and await files.search(user, " ") == {} and await files.search(None, "betrag") == {}
    # What is there already is read at the next start, what is gone takes its text along
    (anna.folder / f"{mine}.txt").unlink()
    await files.index()
    assert set(await files.search(user, "handwerker")) == {mine}
    assert (await anna.client.delete(f"{UP}/{mine}")).status == 200 and not (anna.folder / f"{mine}.txt").exists()
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "todo_app/search_files", "query": "betrag"})
    assert (await client.receive_json())["success"]


async def test_pdf_reader_missing(hass: HomeAssistant, anna) -> None:
    """Without the reader (no internet) everything else works, and the PDF is read later."""
    with patch.object(mod, "async_process_requirements", side_effect=RequirementsNotFound("todo_app", ["pypdf"])):
        fid = (await (await anna.up(data=pdf("Betrag"))).json())["i"]
        await anna.app.files.index()
    assert (anna.folder / fid).exists() and not (anna.folder / f"{fid}.txt").exists()
    await anna.app.files.index()
    assert (anna.folder / f"{fid}.txt").read_text() == "Betrag"


async def test_pdf_that_never_ends(hass: HomeAssistant, anna, monkeypatch) -> None:
    """Reading stops after a while, and the file is not tried again."""
    monkeypatch.setattr(mod, "PDF_SECONDS", 0)
    fid = (await (await anna.up(data=pdf("Betrag"))).json())["i"]
    await anna.app.files.index()
    assert (anna.folder / f"{fid}.txt").read_text() == ""
