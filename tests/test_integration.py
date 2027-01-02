"""End-to-end tests against a real Home Assistant with real Local To-do lists."""

from __future__ import annotations

import json
from pathlib import Path
import asyncio
from datetime import datetime, timedelta

import aiohttp
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from homeassistant.config_entries import SOURCE_USER
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.exceptions import HomeAssistantError
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er, issue_registry as ir, label_registry as lr
from homeassistant.util import dt as dt_util
from homeassistant.setup import async_setup_component

from custom_components.todo_app.const import CLOUD_URL, DOMAIN
from custom_components.todo_app.diagnostics import async_get_config_entry_diagnostics


async def items(hass: HomeAssistant, eid: str, status: list[str] | None = None) -> list[dict[str, Any]]:
    data: dict[str, Any] = {"entity_id": eid}
    if status:
        data["status"] = status
    res = await hass.services.async_call("todo", "get_items", data, blocking=True, return_response=True)
    return res[eid]["items"]


def meta(item: dict[str, Any]) -> dict[str, Any]:
    return json.loads(item["description"][1:])


async def add(hass: HomeAssistant, eid: str, text: str, description: str | None = None) -> None:
    data = {"entity_id": eid, "item": text}
    if description:
        data["description"] = description
    await hass.services.async_call("todo", "add_item", data, blocking=True)


async def prepare(hass: HomeAssistant, tmp_path) -> Any:
    """German HA with Anna (labelled, phone), Ben (labelled), Gast (not labelled)."""
    hass.config.language = "de"
    hass.config.country = "DE"
    hass.config.config_dir = str(tmp_path)
    (tmp_path / ".storage").mkdir()
    lr.async_get(hass).async_create("Bewohner")
    lr.async_get(hass).async_create("Eingang Aufgaben")
    # Anna's phone: a mobile_app device tracker and its notify service
    entry = MockConfigEntry(domain="mobile_app")
    entry.add_to_hass(hass)
    dev = dr.async_get(hass).async_get_or_create(config_entry_id=entry.entry_id, identifiers={("mobile_app", "a1")}, name="Annas Handy")
    er.async_get(hass).async_get_or_create("device_tracker", "mobile_app", "a1", suggested_object_id="annas_handy", device_id=dev.id)
    pushes = async_mock_service(hass, "notify", "mobile_app_annas_handy")
    anna = await hass.auth.async_create_user("Anna")
    assert await async_setup_component(hass, "person", {"person": [
        {"id": "anna", "name": "Anna", "user_id": anna.id, "device_trackers": ["device_tracker.annas_handy"]},
        {"id": "ben", "name": "Ben"},
        {"id": "gast", "name": "Gast"},
    ]})
    await hass.async_block_till_done()
    reg = er.async_get(hass)
    for pid in ("person.anna", "person.ben"):
        reg.async_update_entity(pid, labels={"bewohner"})
    assert await async_setup_component(hass, "todo", {})
    return pushes


async def fresh(hass: HomeAssistant) -> Any:
    """Set up in Home Assistant: one button, nobody has said yet who takes part."""
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["step_id"] == "user" and not result["data_schema"].schema
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] == "create_entry" and result["result"].options == {"setup_open": True}
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STARTED)
    await hass.async_block_till_done()
    return result["result"]


async def install(hass: HomeAssistant, options: dict[str, Any] | None = None) -> Any:
    entry = await fresh(hass)
    hass.config_entries.async_update_entry(entry, options=options or {"person_label": "bewohner", "push_prefix": "FÜ"})
    await hass.async_block_till_done()
    return entry


async def local_list(hass: HomeAssistant, name: str) -> None:
    flow = await hass.config_entries.flow.async_init("local_todo", context={"source": SOURCE_USER}, data={"todo_list_name": name})
    assert flow["type"] == "create_entry"
    await hass.async_block_till_done()


@pytest.fixture
async def setup(hass: HomeAssistant, tmp_path):
    pushes = await prepare(hass, tmp_path)
    return {"entry": await install(hass), "pushes": pushes}


async def test_takes_over_existing_lists(hass: HomeAssistant, tmp_path) -> None:
    """Existing lists with the right names are adopted (no duplicates) and keep their items."""
    await prepare(hass, tmp_path)
    for name in ("Einkauf", "Aufgaben Anna"):
        await local_list(hass, name)
    await add(hass, "todo.einkauf", "Butter", '⚙ {"n":"Butter","q":"","l":"Rewe/Edeka","p":"","a":"Milchprodukte","u":0}')
    await add(hass, "todo.aufgaben_anna", "Steuer")
    # Leftovers of the former YAML packages are not read any more
    hass.states.async_set("sensor.einkauf_laeden", "1", {"liste": [{"n": "Markt", "w": ["markt"], "a": ["Sonstiges"]}], "standard": "Markt"})
    await install(hass)
    todo_ids = sorted(s.entity_id for s in hass.states.async_all("todo"))
    assert todo_ids == ["todo.aufgaben_anna", "todo.aufgaben_ben", "todo.aufgaben_geteilt", "todo.einkauf", "todo.einkauf_historie"]
    assert [i["summary"] for i in await items(hass, "todo.einkauf")] == ["Butter"]
    assert [i["summary"] for i in await items(hass, "todo.aufgaben_anna")] == ["Steuer"]
    assert hass.states.get("sensor.todobear_einkauf").attributes["default"] == "Rewe/Edeka"


async def test_lists_created_and_config_sensor(hass: HomeAssistant, setup) -> None:
    for eid in ("todo.einkauf", "todo.einkauf_historie", "todo.aufgaben_geteilt", "todo.aufgaben_anna", "todo.aufgaben_ben"):
        assert hass.states.get(eid) is not None, eid
    assert hass.states.get("todo.aufgaben_gast") is None
    st = hass.states.get("sensor.todobear_einkauf")
    assert st is not None
    lists = st.attributes["lists"]
    assert lists["shopping"] == "todo.einkauf"
    assert lists["persons"] == {"person.anna": "todo.aufgaben_anna", "person.ben": "todo.aufgaben_ben"}
    assert st.attributes["persons"] == ["person.anna", "person.ben"]
    assert st.attributes["default"] == "Rewe/Edeka"
    assert st.attributes["other"] == "Sonstiges"


async def test_new_person_gets_a_list(hass: HomeAssistant, setup) -> None:
    er.async_get(hass).async_update_entity("person.gast", labels={"bewohner"})
    await hass.async_block_till_done()
    assert hass.states.get("todo.aufgaben_gast") is not None
    assert hass.states.get("sensor.todobear_einkauf").attributes["lists"]["persons"]["person.gast"] == "todo.aufgaben_gast"


async def test_shopping_classified_learned_archived(hass: HomeAssistant, setup) -> None:
    await add(hass, "todo.einkauf", "2 kg Äpfel bei Aldi dringend")
    await add(hass, "todo.einkauf", "Hafermilch für Anna", "source:alexa")
    await hass.async_block_till_done()
    got = {i["summary"]: meta(i) for i in await items(hass, "todo.einkauf")}
    added = {n: m.pop("c") for n, m in got.items()}
    assert all(abs(dt_util.utcnow() - dt_util.parse_datetime(c)) < timedelta(minutes=5) for c in added.values())
    assert got["Äpfel · 2 kg · Aldi/Netto"] == {"n": "Äpfel", "q": "2 kg", "l": "Aldi/Netto", "p": "", "a": "Obst & Gemüse", "u": 1, "s": "app"}
    milk = got["Hafermilch · Rewe/Edeka"]
    assert (milk["p"], milk["a"], milk["s"]) == ("person.anna", "Milchprodukte", "alexa")
    assert hass.states.get("sensor.todobear_einkauf").state == "2"

    uid = next(i["uid"] for i in await items(hass, "todo.einkauf") if i["summary"].startswith("Hafermilch"))
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid, "field": "department", "value": "Getränke"}, blocking=True)
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid, "field": "quantity", "value": "2×"}, blocking=True)
    it = next(i for i in await items(hass, "todo.einkauf") if i["uid"] == uid)
    assert it["summary"] == "Hafermilch · 2× · Rewe/Edeka" and meta(it)["a"] == "Getränke"
    # Added again while still open: no second item, the quantity goes up
    await add(hass, "todo.einkauf", "Hafermilch")
    await hass.async_block_till_done()
    milks = [i for i in await items(hass, "todo.einkauf") if i["summary"].startswith("Hafermilch")]
    assert [i["summary"] for i in milks] == ["Hafermilch · 3× · Rewe/Edeka"] and milks[0]["uid"] == uid
    assert meta(milks[0])["c"] == added["Hafermilch · Rewe/Edeka"]  # still the first time
    # Learned department, in another store
    await add(hass, "todo.einkauf", "Hafermilch bei Aldi")
    await hass.async_block_till_done()
    again = [meta(i) for i in await items(hass, "todo.einkauf") if i["summary"] == "Hafermilch · Aldi/Netto"]
    assert again and again[0]["a"] == "Getränke"

    m = meta(it) | {"x": "person.ben", "xt": "2026-12-17T18:00:00.000Z"}
    await hass.services.async_call("todo", "update_item", {"entity_id": "todo.einkauf", "item": uid, "status": "completed",
                                                         "description": "⚙ " + json.dumps(m)}, blocking=True)
    res = await hass.services.async_call(DOMAIN, "archive_cart", {}, blocking=True, return_response=True)
    assert res == {"archived": 1}
    hist = await items(hass, "todo.einkauf_historie")
    assert len(hist) == 1 and hist[0]["status"] == "completed"
    assert hist[0]["summary"].startswith("Hafermilch · 2026-12-17 ")
    assert meta(hist[0]) == {"n": "Hafermilch", "q": "2×", "a": "Getränke", "l": "Rewe/Edeka", "p": "person.anna", "x": "person.ben", "d": "2026-12-17"}
    assert all(i["uid"] != uid for i in await items(hass, "todo.einkauf"))


async def test_who_added_a_shopping_item(hass: HomeAssistant, setup) -> None:
    app = setup["entry"].runtime_data
    anna = next(u for u in await hass.auth.async_get_users() if u.name == "Anna")
    told = Context(user_id=anna.id)

    async def typed(text: str, context: Context | None = None) -> None:
        await hass.services.async_call("todo", "add_item", {"entity_id": "todo.einkauf", "item": text}, blocking=True, context=context)
        await hass.async_block_till_done()

    async def got(name: str) -> dict[str, Any]:
        return next(m for i in await items(hass, "todo.einkauf") if (m := meta(i))["n"] == name)

    await typed("2 Zitronen", told)
    assert (await got("Zitronen"))["cp"] == "person.anna"
    # Nobody known: an automation, a voice assistant (even if someone types the same)
    await typed("Butter")
    await add(hass, "todo.einkauf", "Hafermilch", "source:alexa")
    await hass.async_block_till_done()
    assert "cp" not in await got("Butter") and "cp" not in await got("Hafermilch")
    # Added again by someone else: the first one stays; changes keep it too
    await typed("Butter", told)
    assert "cp" not in await got("Butter") and (await got("Butter"))["q"] == "2×"
    await typed("Zitronen")
    uid = next(i["uid"] for i in await items(hass, "todo.einkauf") if meta(i)["n"] == "Zitronen")
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid, "field": "quantity", "value": "5×"}, blocking=True)
    assert ((await got("Zitronen"))["cp"], (await got("Zitronen"))["q"]) == ("person.anna", "5×")
    # Typed without a connection: the time on the phone
    at = dt_util.utcnow() - timedelta(hours=3)
    app.async_changed_at(anna.id, "todo.einkauf", "Quark", at)
    await typed("Quark", told)
    assert abs(dt_util.parse_datetime((await got("Quark"))["c"]) - at) < timedelta(seconds=1)
    # The reply to "is out shopping"
    hass.bus.async_fire("mobile_app_notification_action", {"action": "TODO_APP_ADD", "reply_text": "Salz"}, context=told)
    await hass.async_block_till_done()
    assert (await got("Salz"))["cp"] == "person.anna"
    assert not app._typed


async def test_rename_shopping_item(hass: HomeAssistant, setup) -> None:
    """The name can be changed in the card; quantity and store stay."""
    await add(hass, "todo.einkauf", "Milch 2×")
    await hass.async_block_till_done()
    uid = (await items(hass, "todo.einkauf"))[0]["uid"]
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid, "field": "name", "value": "Hafermilch"}, blocking=True)
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid, "field": "name", "value": " "}, blocking=True)
    it = (await items(hass, "todo.einkauf"))[0]
    assert it["summary"] == "Hafermilch · 2× · Rewe/Edeka" and meta(it)["n"] == "Hafermilch"


async def test_stores_and_cart(hass: HomeAssistant, setup) -> None:
    await hass.services.async_call(DOMAIN, "set_stores", {"stores": [{"n": "Markt", "w": ["markt"], "a": ["Milchprodukte", "Sonstiges"]}], "default": "Markt", "emoji": "🐻"}, blocking=True)
    await hass.services.async_call(DOMAIN, "hide_cart", {}, blocking=True)
    await hass.async_block_till_done()
    a = hass.states.get("sensor.todobear_einkauf").attributes
    assert a["shops"] == {"Markt": ["Milchprodukte", "Sonstiges"]} and a["default"] == "Markt" and a["emoji"] == "🐻"
    assert a["cart_hidden_until"] > 0
    await hass.services.async_call(DOMAIN, "set_stores", {"stores": []}, blocking=True)
    assert hass.states.get("sensor.todobear_einkauf").attributes["default"] == "Rewe/Edeka"


async def test_rename_shopping_list(hass: HomeAssistant, setup) -> None:
    """The card renames the to-do list itself; the list stays the shopping list, also after going back to the defaults."""
    assert hass.states.get("sensor.todobear_einkauf").attributes["rename"] is True
    await hass.services.async_call(DOMAIN, "set_stores", {"stores": [], "name": " Bärenfutter "}, blocking=True)
    await hass.async_block_till_done()
    assert hass.states.get("todo.einkauf").attributes["friendly_name"] == "Bärenfutter"
    for name in ("", None):
        await hass.services.async_call(DOMAIN, "set_stores", {"stores": [], "name": name}, blocking=True)
    await hass.services.async_call(DOMAIN, "set_stores", {"stores": []}, blocking=True)
    await hass.async_block_till_done()
    assert hass.states.get("todo.einkauf").attributes["friendly_name"] == "Bärenfutter"
    assert hass.states.get("sensor.todobear_einkauf").attributes["lists"]["shopping"] == "todo.einkauf"
    assert sorted(e for e in hass.states.async_entity_ids("todo") if "einkauf" in e) == ["todo.einkauf", "todo.einkauf_historie"]


async def test_tasks_from_automations(hass: HomeAssistant, setup) -> None:
    for _ in range(2):
        res = await hass.services.async_call(DOMAIN, "create_task", {"title": "Batterie tauschen", "key": "bat_flur", "list": "Wartung"}, blocking=True, return_response=True)
    assert res == {"added": 0}
    for eid in ("todo.aufgaben_anna", "todo.aufgaben_ben"):
        its = await items(hass, eid)
        assert [i["summary"] for i in its] == ["Batterie tauschen"]
        assert meta(its[0])["k"] == "bat_flur" and meta(its[0])["l"] == "Wartung"
    await hass.services.async_call(DOMAIN, "create_task", {"title": "Nur Ben", "key": "b", "target": "person.ben"}, blocking=True)
    assert len(await items(hass, "todo.aufgaben_anna")) == 1
    res = await hass.services.async_call(DOMAIN, "complete_task", {"key": "bat_flur"}, blocking=True, return_response=True)
    assert res == {"completed": 2}
    assert await items(hass, "todo.aufgaben_anna", ["needs_action"]) == []
    # Checked off by an automation: the app shows "Home Assistant"
    done = meta((await items(hass, "todo.aufgaben_anna"))[0])
    assert done["x"] == "ha" and done["s"] == "Erledigt" and done["xt"].endswith("Z")


async def test_reminder_push_and_done_button(hass: HomeAssistant, setup) -> None:
    m = {"l": "Haushalt", "r": "2020-01-01T08:00", "rn": 0, "sub": [["a", 0], ["b", 1]], "no": "Keller"}
    await add(hass, "todo.aufgaben_anna", "Wäsche", "⚙ " + json.dumps(m))
    app = setup["entry"].runtime_data
    await app.async_check_reminders()
    await app.async_check_reminders()
    pushes = setup["pushes"]
    assert len(pushes) == 1
    data = pushes[0].data
    assert data["title"] == "FÜ: ⏰ Erinnerung" and data["data"]["subject"] == "Wäsche"
    assert data["message"] == "Wäsche\nHaushalt · 1 Schritt offen · Keller"
    action = data["data"]["actions"][0]
    assert action["title"] == "Erledigt" and action["action"].startswith("TODO_APP_DONE|todo.aufgaben_anna|")
    assert meta((await items(hass, "todo.aufgaben_anna"))[0])["rn"] == 1
    await hass.async_block_till_done()
    assert hass.states.get("sensor.todobear_erinnerungen_fallig").state == "1"
    # Pressed on Anna's phone: the Companion app fires the event as Anna's user
    anna = hass.states.get("person.anna").attributes["user_id"]
    hass.bus.async_fire("mobile_app_notification_action", {"action": action["action"]}, context=Context(user_id=anna))
    await hass.async_block_till_done()
    done = (await items(hass, "todo.aufgaben_anna"))[0]
    assert done["status"] == "completed"
    assert meta(done)["x"] == "person.anna" and meta(done)["s"] == "Erledigt" and meta(done)["xt"]
    hass.bus.async_fire("mobile_app_notification_action", {"action": "TODO_APP_DONE|todo.einkauf|x"})
    await hass.async_block_till_done()


async def test_inbox_lists(hass: HomeAssistant, setup) -> None:
    await local_list(hass, "Alexa Aufgaben")
    er.async_get(hass).async_update_entity("todo.alexa_aufgaben", labels={"eingang_aufgaben"})
    entry = setup["entry"]
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] == "menu" and result["menu_options"] == ["people", "voice", "assistants", "apps"]
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": "voice"})
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"inbox_person": "person.ben", "labels": {"inbox_tasks_label": "eingang_aufgaben"}})
    assert entry.options["person_label"] == "bewohner" and entry.options["inbox_tasks_label"] == "eingang_aufgaben"
    await hass.async_block_till_done()
    m = [{"n": "Haushalt", "p": ["person.anna", "person.ben"]}]
    await add(hass, "todo.aufgaben_geteilt", "⚙ Listen", json.dumps(m))
    for t in ("Anna: Zahnarzt anrufen morgen", "Fenster putzen für uns", "Kinder von der Schule holen", "Milch kaufen", "Eier holen"):
        await add(hass, "todo.alexa_aufgaben", t)
    await hass.services.async_call(DOMAIN, "fetch_inbox", {}, blocking=True)
    await hass.async_block_till_done()
    assert await items(hass, "todo.alexa_aufgaben") == []
    anna = await items(hass, "todo.aufgaben_anna")
    assert [i["summary"] for i in anna] == ["Zahnarzt anrufen"] and meta(anna[0])["d"] and meta(anna[0])["q"] == "alexa"
    shared = [i for i in await items(hass, "todo.aufgaben_geteilt") if i["summary"] != "⚙ Listen"]
    assert [i["summary"] for i in shared] == ["Fenster putzen"] and meta(shared[0])["l"] == "Haushalt"
    assert [i["summary"] for i in await items(hass, "todo.aufgaben_ben")] == ["Kinder von der Schule holen"]
    assert [i["summary"] for i in await items(hass, "todo.einkauf")] == ["Milch · Rewe/Edeka", "Eier · Rewe/Edeka"]


async def test_unload(hass: HomeAssistant, setup) -> None:
    assert await hass.config_entries.async_unload(setup["entry"].entry_id)
    await hass.async_block_till_done()


async def test_manifest(hass: HomeAssistant, setup, hass_client, hass_ws_client) -> None:
    """Manifest in the HA language, its color (gesture bar on Android) is the surface the app reported in dark mode."""
    client = await hass_client()
    resp = await client.get("/todo_app/manifest.webmanifest")
    m = await resp.json(content_type=None)
    assert m["lang"] == "de" and m["shortcuts"][0]["name"] == "Einkauf hinzufügen"
    # Scans and other files shared to the app: the service worker takes them under the same address and name
    share = m["share_target"]
    worker = (Path(__file__).parents[1] / "custom_components/todo_app/app/sw.js").read_text(encoding="utf-8")
    assert f"'{share['action']}'" in worker and f"getAll('{share['params']['files'][0]['name']}')" in worker
    assert m["theme_color"] == m["background_color"] == "#111111"

    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "todo_app/app_color", "color": "#111318"})
    res = await ws.receive_json()
    assert res["success"] and res["result"] == {"color": "#111318"}, res
    await ws.send_json_auto_id({"type": "todo_app/app_color", "color": "red; x"})
    assert not (await ws.receive_json())["success"]
    app = setup["entry"].runtime_data
    assert app.data["app_color"] == "#111318"
    m = await (await client.get("/todo_app/manifest.webmanifest")).json(content_type=None)
    assert m["theme_color"] == m["background_color"] == "#111318"

    # A phone asks with its own surface (light mode); anything that is no color does not get in
    for asked, color in (("F9F9FF", "#f9f9ff"), ("red;x", "#111318"), ("f9f9ff0", "#111318"), ("", "#111318")):
        m = await (await client.get("/todo_app/manifest.webmanifest", params={"color": asked})).json(content_type=None)
        assert m["theme_color"] == m["background_color"] == color, asked
        assert m["id"] == "/todo_app/app/"


async def test_cards_loader(hass: HomeAssistant, setup, hass_client, tmp_path, monkeypatch) -> None:
    """The frontend loads the loader, which names the cards by their content: new cards need a reload, not a restart."""
    import hashlib
    import re

    from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL

    from custom_components.todo_app import views

    assert set(hass.data[DATA_EXTRA_MODULE_URL].urls) == {"/todo_app/cards.js"}
    client = await hass_client()

    async def stamp() -> str:
        resp = await client.get("/todo_app/cards.js")
        assert resp.status == 200 and resp.headers["Cache-Control"] == "no-cache"
        assert resp.content_type == "text/javascript"
        m = re.fullmatch(r'import "/todo_app/frontend/todo-app\.js\?v=([0-9a-f]{12})";\n', await resp.text())
        assert m
        return m[1]

    assert await stamp() == hashlib.sha1(views.CARDS.read_bytes()).hexdigest()[:12]
    # A new version on disk (HACS download, no restart) gets a new address at once
    cards = tmp_path / "todo-app.js"
    monkeypatch.setattr(views, "CARDS", cards)
    cards.write_text("// alt\n")
    alt = await stamp()
    assert await stamp() == alt
    cards.write_text("// neue Version\n")
    assert await stamp() != alt


def _suggested(result: dict[str, Any], key: str) -> Any:
    for k in result["data_schema"].schema:
        if k == key:
            return (k.description or {}).get("suggested_value")
    return None


async def test_options_choose_people(hass: HomeAssistant, tmp_path) -> None:
    """Configure in Home Assistant: needs someone, only the chosen get lists, and the first question is answered."""
    await prepare(hass, tmp_path)
    entry = await fresh(hass)
    assert hass.states.get("sensor.todobear_einkauf").attributes["setup"] == "open"
    options = await hass.config_entries.options.async_init(entry.entry_id)
    options = await hass.config_entries.options.async_configure(options["flow_id"], {"next_step_id": "people"})
    assert all(next(k for k in options["data_schema"].schema if k == o).default() is True for o in ("shopping_push", "bears_push"))
    options = await hass.config_entries.options.async_configure(options["flow_id"], {"persons": []})
    assert options["errors"] == {"base": "no_people"}
    await hass.config_entries.options.async_configure(options["flow_id"], {"persons": ["person.anna", "person.ben"], "push_prefix": "FÜ"})
    await hass.async_block_till_done()
    assert entry.options == {"persons": ["person.anna", "person.ben"], "push_prefix": "FÜ", "shopping_push": True, "bears_push": True}
    st = hass.states.get("sensor.todobear_einkauf").attributes
    assert st["persons"] == ["person.anna", "person.ben"] and st["setup"] == "done"
    assert "todo.aufgaben_gast" not in [s.entity_id for s in hass.states.async_all("todo")]
    options = await hass.config_entries.options.async_init(entry.entry_id)
    options = await hass.config_entries.options.async_configure(options["flow_id"], {"next_step_id": "people"})
    assert _suggested(options, "persons") == ["person.anna", "person.ben"]


async def test_shared_learning(hass: HomeAssistant, setup, aioclient_mock) -> None:
    """Own corrections go out (shareable ones only), shared words come in and lose against own corrections."""
    app = setup["entry"].runtime_data
    aioclient_mock.clear_requests()
    aioclient_mock.post(f"{CLOUD_URL}/v1/contribute", json={"ok": True, "accepted": 1})
    aioclient_mock.get(f"{CLOUD_URL}/v1/lexicon", json={"v": 1, "words": {
        "kombucha": "drinks", "hafermilch": "frozen", "evil<x>": "drinks", "tofu": "nope", "milch 2l": "chilled",
    }})
    for text in ("Hafermilch", "Kaviar"):
        await add(hass, "todo.einkauf", text)
    await hass.async_block_till_done()
    uid = {i["summary"].split(" · ")[0]: i["uid"] for i in await items(hass, "todo.einkauf")}
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid["Hafermilch"], "field": "department", "value": "Milchprodukte"}, blocking=True)
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid["Kaviar"], "field": "department", "value": "Feinkost"}, blocking=True)
    assert app.data["outbox"] == {"hafermilch": "chilled"}

    await app.async_share()
    method, url, body, _ = aioclient_mock.mock_calls[0]
    assert (method, url.path) == ("POST", "/v1/contribute")
    assert body["items"] == [{"w": "hafermilch", "a": "chilled"}] and (body["lang"], body["country"]) == ("de", "DE")
    assert len(body["id"]) == 32 and body["id"] == app.data["install_id"]
    assert set(body) == {"id", "lang", "country", "items"}
    method, url, _, _ = aioclient_mock.mock_calls[1]
    assert method == "GET" and url.query == {"lang": "de", "country": "DE"}
    assert app.data["outbox"] == {} and app.data["shared"] == {"kombucha": "drinks", "hafermilch": "frozen"}

    await hass.services.async_call("todo", "remove_item", {"entity_id": "todo.einkauf", "item": list(uid.values())}, blocking=True)
    for text in ("Kombucha", "Hafermilch"):
        await add(hass, "todo.einkauf", text)
    await hass.async_block_till_done()
    got = {i["summary"]: meta(i)["a"] for i in await items(hass, "todo.einkauf", ["needs_action"])}
    assert got["Kombucha · Rewe/Edeka"] == "Getränke"
    assert got["Hafermilch · Rewe/Edeka"] == "Milchprodukte"


async def test_shared_learning_offline(hass: HomeAssistant, setup, aioclient_mock) -> None:
    """Without the service nothing breaks: the outbox waits, shared words stay as they were."""
    app = setup["entry"].runtime_data
    app.data["outbox"] = {"kombucha": "drinks"}
    app.data["shared"] = {"tofu": "chilled"}
    aioclient_mock.clear_requests()
    aioclient_mock.post(f"{CLOUD_URL}/v1/contribute", exc=aiohttp.ClientError())
    aioclient_mock.get(f"{CLOUD_URL}/v1/lexicon", exc=TimeoutError())
    await app.async_share()
    assert app.data["outbox"] == {"kombucha": "drinks"} and app.data["shared"] == {"tofu": "chilled"}
    aioclient_mock.clear_requests()
    aioclient_mock.post(f"{CLOUD_URL}/v1/contribute", status=429)
    aioclient_mock.get(f"{CLOUD_URL}/v1/lexicon", status=503)
    await app.async_share()
    assert app.data["outbox"] == {"kombucha": "drinks"} and app.data["shared"] == {"tofu": "chilled"}


async def test_voice_assistants_found_and_chosen(hass: HomeAssistant, tmp_path) -> None:
    """Configure finds Alexa and Google lists, preselects Alexa's, links what is missing; chosen lists are emptied."""
    await prepare(hass, tmp_path)
    reg = er.async_get(hass)
    entry = await install(hass, {"persons": ["person.anna", "person.ben"]})

    async def step(name: str) -> dict[str, Any]:
        flow = await hass.config_entries.options.async_init(entry.entry_id)
        return await hass.config_entries.options.async_configure(flow["flow_id"], {"next_step_id": name})

    result = await step("voice")
    assert "config_flow_start?domain=alexa_devices" in result["description_placeholders"]["alexa"]
    assert "config_flow_start?domain=google_tasks" in result["description_placeholders"]["google"]
    hass.config_entries.options.async_abort(result["flow_id"])

    alexa = MockConfigEntry(domain="alexa_devices")
    alexa.add_to_hass(hass)
    reg.async_get_or_create("todo", "alexa_devices", "shop", suggested_object_id="alexa_einkaufsliste", translation_key="shop", config_entry=alexa)
    reg.async_get_or_create("todo", "alexa_devices", "todo", suggested_object_id="alexa_to_do_liste", translation_key="todo", config_entry=alexa)
    reg.async_get_or_create("todo", "google_tasks", "g1", suggested_object_id="my_tasks")
    result = await step("voice")
    assert result["description_placeholders"]["alexa"].startswith("✓ Alexa Devices: 2")
    assert result["description_placeholders"]["google"].startswith("✓ Google Tasks: 1")
    assert _suggested(result, "inbox_shopping_lists") == ["todo.alexa_einkaufsliste"]
    assert _suggested(result, "inbox_tasks_lists") == ["todo.alexa_to_do_liste"]
    assert _suggested(result, "inbox_person") == "person.anna"
    assert result["description_placeholders"]["redirect"] == "https://my.home-assistant.io/redirect/oauth"
    await local_list(hass, "Alexa Einkauf")
    await hass.config_entries.options.async_configure(result["flow_id"], {
        "inbox_shopping_lists": ["todo.alexa_einkauf"], "inbox_tasks_lists": [], "inbox_person": "person.ben",
    })
    assert entry.options == {"persons": ["person.anna", "person.ben"], "inbox_shopping_lists": ["todo.alexa_einkauf"], "inbox_person": "person.ben"}
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STARTED)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.todobear_einkauf").attributes["inbox"] is True
    await add(hass, "todo.alexa_einkauf", "Hafermilch")
    await hass.services.async_call(DOMAIN, "fetch_inbox", {}, blocking=True)
    await hass.async_block_till_done()
    assert await items(hass, "todo.alexa_einkauf") == []
    assert [i["summary"] for i in await items(hass, "todo.einkauf")] == ["Hafermilch · Rewe/Edeka"]

    device = dr.async_entries_for_config_entry(dr.async_get(hass), entry.entry_id)[0]
    assert device.configuration_url == "homeassistant://todo-app"
    options = await step("apps")
    assert (options["type"], options["reason"]) == ("abort", "apps")
    assert options["description_placeholders"]["app"].endswith("/todo_app/app/index.html")
    options = await step("assistants")
    assert (options["type"], options["reason"]) == ("abort", "assistants")
    assert options["description_placeholders"]["alexa"].startswith("✓ Alexa Devices: 2") and "console" in options["description_placeholders"]


async def test_assist_adds_to_shopping(hass: HomeAssistant, setup) -> None:
    """Home Assistant's own voice assistant (Assist) puts items on the list; TodoBear sorts them like any other."""
    from homeassistant.components.todo.intent import async_setup_intents
    from homeassistant.helpers import intent

    await async_setup_intents(hass)
    await intent.async_handle(hass, "test", "HassListAddItem", {"item": {"value": "2 Liter Milch"}, "name": {"value": "Einkauf"}})
    await hass.async_block_till_done()
    got = {i["summary"]: meta(i) for i in await items(hass, "todo.einkauf")}
    assert got["Milch · 2 Liter · Rewe/Edeka"]["a"] == "Milchprodukte"


async def test_push_shows_the_bear(hass: HomeAssistant, setup, hass_client_no_auth) -> None:
    """Every push carries the bear instead of the Home Assistant logo, and the phone can load his picture."""
    await setup["entry"].runtime_data.async_push("person.anna", "Titel", "Text", "tag", [])
    data = setup["pushes"][0].data["data"]
    assert data["notification_icon"] == "mdi:teddy-bear" and data["color"] == "#2f5fa8"
    res = await (await hass_client_no_auth()).get(data["icon_url"])
    assert res.status == 200 and res.content_type == "image/png"
    # Android 17 has him on the left already; Samsung may show the Home Assistant logo there, iPhones know no left
    reg = dr.async_get(hass)
    phone = er.async_get(hass).async_get("device_tracker.annas_handy").device_id
    for maker, version, picture in (("Google", "37", False), ("Google", "36", True), ("samsung", "37", True), ("Apple", "38", True)):
        reg.async_update_device(phone, manufacturer=maker, sw_version=version)
        await setup["entry"].runtime_data.async_push("person.anna", "Titel", "Text", "tag", [])
        assert ("icon_url" in setup["pushes"][-1].data["data"]) is picture, (maker, version)


async def test_push_opens_the_installed_app(hass: HomeAssistant, setup, hass_ws_client, hass_access_token, freezer) -> None:
    """Whoever has TodoBear as an app on Android gets there with a tap, at the same place; everyone else to Home Assistant."""
    app, pushes = setup["entry"].runtime_data, setup["pushes"]
    token = hass.auth.async_validate_access_token(hass_access_token)
    hass.states.async_set("person.anna", "home", {**hass.states.get("person.anna").attributes, "user_id": token.user.id})

    async def tap(url: str = "/todo-app?liste=G%C3%A4ste") -> str:
        await app.async_push("person.anna", "Titel", "Text", "tag", [], url=url)
        data = pushes[-1].data["data"]
        assert data["url"] == url  # iPhones
        return data["clickAction"]

    assert await tap() == "/todo-app?liste=G%C3%A4ste"
    ws = await hass_ws_client(hass)
    for bad in ("http://ha.example.com", "https://ha.example.com/x", "https://a b", "intent://x", "https://ha.example.com\n"):
        await ws.send_json_auto_id({"type": "todo_app/app_opened", "url": bad})
        assert not (await ws.receive_json())["success"], bad
    assert app.data["apps"] == {}
    await ws.send_json_auto_id({"type": "todo_app/app_opened", "url": "https://ha.example.com:8443"})
    assert (await ws.receive_json())["success"]
    assert await tap() == "https://ha.example.com:8443/todo_app/app/index.html?liste=G%C3%A4ste"
    assert await tap("/todo-app") == "https://ha.example.com:8443/todo_app/app/index.html"
    freezer.tick(61 * 86400)  # removed in the meantime
    assert await tap() == "/todo-app?liste=G%C3%A4ste"


async def test_reminder_later_and_tomorrow(hass: HomeAssistant, setup) -> None:
    """The reminder push has "1 hr" and "Tomorrow" next to "Done": the reminder comes again later."""
    await add(hass, "todo.aufgaben_anna", "Wäsche", "⚙ " + json.dumps({"l": "Haushalt", "r": "2020-01-01T08:15", "rn": 0}))
    app = setup["entry"].runtime_data
    await app.async_check_reminders()
    actions = setup["pushes"][0].data["data"]["actions"]
    assert [a["title"] for a in actions] == ["Erledigt", "1 Std.", "Morgen"]
    hass.bus.async_fire("mobile_app_notification_action", {"action": actions[2]["action"]})
    await hass.async_block_till_done()
    m = meta((await items(hass, "todo.aufgaben_anna"))[0])
    tomorrow = (dt_util.now() + timedelta(days=1)).strftime("%Y-%m-%d")
    assert m["r"] == f"{tomorrow}T08:15:00" and m["rn"] == 0
    hass.bus.async_fire("mobile_app_notification_action", {"action": actions[1]["action"]})
    await hass.async_block_till_done()
    m = meta((await items(hass, "todo.aufgaben_anna"))[0])
    later = dt_util.parse_datetime(m["r"]).replace(tzinfo=dt_util.get_default_time_zone())
    assert 55 * 60 < (later - dt_util.now()).total_seconds() <= 3600 and m["rn"] == 0
    await app.async_check_reminders()
    assert [p.data["message"] for p in setup["pushes"]] == ["Wäsche\nHaushalt", "clear_notification"]
    assert hass.states.get("sensor.todobear_erinnerungen_fallig").state == "0"


async def test_shopping_trip(hass: HomeAssistant, setup) -> None:
    """Shopping mode or more than three items checked off within 5 minutes: the others get a push and can add in it."""
    pushes = setup["pushes"]
    for text in ("Milch", "Brot", "Eier", "Käse", "Bananen bei Aldi"):
        await add(hass, "todo.einkauf", text)
    await hass.async_block_till_done()
    anna = hass.states.get("person.anna").attributes["user_id"]
    # Anna switches on shopping mode: only Ben would be told, and he has no phone
    res = await hass.services.async_call(DOMAIN, "shopping_started", {"store": "Rewe/Edeka"}, blocking=True,
                                         return_response=True, context=Context(user_id=anna))
    assert res == {"announced": True} and pushes == []
    res = await hass.services.async_call(DOMAIN, "shopping_started", {}, blocking=True, return_response=True, context=Context(user_id=anna))
    assert res == {"announced": False}  # not again within 2 hours
    # Ben checks off four items within 5 minutes: Anna learns he is out shopping
    now = dt_util.utcnow().isoformat(timespec="milliseconds").replace("+00:00", "Z")
    for i in [i for i in await items(hass, "todo.einkauf") if "Aldi" not in i["summary"]][:4]:
        m = meta(i) | {"x": "person.ben", "xt": now}
        await hass.services.async_call("todo", "update_item", {"entity_id": "todo.einkauf", "item": i["uid"], "status": "completed",
                                                             "description": "⚙ " + json.dumps(m)}, blocking=True)
        await hass.async_block_till_done()
    assert len(pushes) == 1
    data = pushes[0].data
    assert data["title"] == "FÜ: 🛒 Ben kauft ein"
    assert data["message"] == "Fehlt noch was? Nichts mehr offen\nRewe/Edeka"
    action = data["data"]["actions"][0]
    assert (action["action"], action["behavior"], action["title"]) == ("TODO_APP_ADD", "textInput", "Hinzufügen")
    assert data["data"]["push"]["interruption-level"] == "active"
    # Anna answers right in the notification
    hass.bus.async_fire("mobile_app_notification_action", {"action": "TODO_APP_ADD", "reply_text": "Hafermilch 2×"}, context=Context(user_id=anna))
    await hass.async_block_till_done()
    assert "Hafermilch · 2× · Rewe/Edeka" in [i["summary"] for i in await items(hass, "todo.einkauf", ["needs_action"])]

    # Switched off under Configure → People and push
    entry = setup["entry"]
    flow = await hass.config_entries.options.async_init(entry.entry_id)
    flow = await hass.config_entries.options.async_configure(flow["flow_id"], {"next_step_id": "people"})
    await hass.config_entries.options.async_configure(flow["flow_id"], {"person_label": "bewohner", "push_prefix": "FÜ", "shopping_push": False})
    await hass.async_block_till_done()
    assert entry.options["shopping_push"] is False
    entry.runtime_data._trips.clear()
    assert await entry.runtime_data.async_trip("person.ben") is False and len(pushes) == 1


async def test_no_trip_for_multi_select(hass: HomeAssistant, setup) -> None:
    """Items checked off together in the app (xs) are no shopping trip."""
    for text in ("Milch", "Brot", "Eier", "Käse", "Bananen"):
        await add(hass, "todo.einkauf", text)
    await hass.async_block_till_done()
    now = dt_util.utcnow().isoformat(timespec="milliseconds").replace("+00:00", "Z")
    for i in await items(hass, "todo.einkauf"):
        m = meta(i) | {"x": "person.ben", "xt": now, "xs": 1}
        await hass.services.async_call("todo", "update_item", {"entity_id": "todo.einkauf", "item": i["uid"], "status": "completed",
                                                             "description": "⚙ " + json.dumps(m)}, blocking=True)
        await hass.async_block_till_done()
    assert len(await items(hass, "todo.einkauf", ["completed"])) == 5
    assert setup["pushes"] == []


async def test_due_date_in_step(hass: HomeAssistant, setup) -> None:
    """The app's due date is also the to-do item's own, so other views and automations see it; both ways."""
    app = setup["entry"].runtime_data
    await add(hass, "todo.aufgaben_anna", "Steuer", "⚙ " + json.dumps({"l": "Büro", "d": "2027-01-15"}))
    await app.async_check_reminders()
    item = (await items(hass, "todo.aufgaben_anna"))[0]
    assert item["due"] == "2027-01-15" and meta(item)["d"] == "2027-01-15"
    # Moved in Home Assistant's own to-do view: the app takes it over
    await hass.services.async_call("todo", "update_item", {"entity_id": "todo.aufgaben_anna", "item": item["uid"], "due_date": "2027-01-31"}, blocking=True)
    await app.async_check_reminders()
    item = (await items(hass, "todo.aufgaben_anna"))[0]
    assert item["due"] == "2027-01-31" and meta(item)["d"] == "2027-01-31"
    # Cleared in the app
    m = meta(item) | {"d": ""}
    await hass.services.async_call("todo", "update_item", {"entity_id": "todo.aufgaben_anna", "item": item["uid"], "description": "⚙ " + json.dumps(m)}, blocking=True)
    await app.async_check_reminders()
    item = (await items(hass, "todo.aufgaben_anna"))[0]
    assert "due" not in item and meta(item)["d"] == ""
    # Set only in Home Assistant's own view
    await add(hass, "todo.aufgaben_anna", "Arzt", "⚙ " + json.dumps({"l": ""}))
    uid = next(i["uid"] for i in await items(hass, "todo.aufgaben_anna") if i["summary"] == "Arzt")
    await hass.services.async_call("todo", "update_item", {"entity_id": "todo.aufgaben_anna", "item": uid, "due_date": "2027-02-01"}, blocking=True)
    await app.async_check_reminders()
    assert meta(next(i for i in await items(hass, "todo.aufgaben_anna") if i["uid"] == uid))["d"] == "2027-02-01"


async def test_repairs_and_diagnostics(hass: HomeAssistant, setup) -> None:
    """Repair notices for what fails silently; the diagnostics download holds no names or item texts."""
    entry, app, issues = setup["entry"], setup["entry"].runtime_data, ir.async_get(hass)
    ben = issues.async_get_issue(DOMAIN, "no_push_person.ben")
    assert ben and ben.translation_key == "no_push_device" and ben.translation_placeholders == {"person": "Ben"}
    assert issues.async_get_issue(DOMAIN, "no_push_person.anna") is None

    await local_list(hass, "Alexa Einkauf")
    flow = await hass.config_entries.options.async_init(entry.entry_id)
    flow = await hass.config_entries.options.async_configure(flow["flow_id"], {"next_step_id": "voice"})
    await hass.config_entries.options.async_configure(flow["flow_id"], {"inbox_shopping_lists": ["todo.alexa_einkauf"]})
    await hass.async_block_till_done()
    app = entry.runtime_data
    hass.states.async_set("todo.alexa_einkauf", "unavailable")
    app._check_issues()
    assert issues.async_get_issue(DOMAIN, "inbox_todo.alexa_einkauf") is None  # not after a short hiccup
    app._unavailable_since["todo.alexa_einkauf"] -= 3600
    app._check_issues()
    gone = issues.async_get_issue(DOMAIN, "inbox_todo.alexa_einkauf")
    assert gone and gone.translation_key == "inbox_unavailable"

    await add(hass, "todo.einkauf", "Geheimtipp Trüffel")
    await hass.async_block_till_done()
    diag = await async_get_config_entry_diagnostics(hass, entry)
    text = json.dumps(diag, ensure_ascii=False)
    assert "Trüffel" not in text and "person.anna" not in text and "FÜ" not in text
    assert diag["lists"]["shopping"]["state"] == "1" and diag["lists"]["shopping"]["platform"] == "local_todo"
    assert diag["persons"] == [{"own_list": diag["persons"][0]["own_list"], "push_devices": 1},
                               {"own_list": diag["persons"][1]["own_list"], "push_devices": 0}]
    assert diag["issues"] == {"no_push_device": 1, "inbox_unavailable": 1}
    assert [i["state"] for i in diag["inbox"]] == ["unavailable"]
    assert "todo." not in text and "anna" not in text.lower()

    hass.states.async_set("todo.alexa_einkauf", "0")
    app._check_issues()
    assert issues.async_get_issue(DOMAIN, "inbox_todo.alexa_einkauf") is None
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert issues.async_get_issue(DOMAIN, "no_push_person.ben") is None


async def test_myday_record_and_statistics(hass: HomeAssistant, setup, hass_ws_client) -> None:
    """At midnight the day's My Day is counted per person (planned, done) and tasks left open count one more day left
    over; the statistics command gives every user numbers per person, without any titles."""
    app = setup["entry"].runtime_data
    today = dt_util.now().date()
    y = (today - timedelta(days=1)).isoformat()
    assert app.data["myday_since"] == today.isoformat() and app.data["myday_at"] == y
    stamp = dt_util.as_utc((dt_util.now() - timedelta(days=1)).replace(hour=12, minute=0)).isoformat().replace("+00:00", "Z")
    created = dt_util.as_utc(dt_util.now() - timedelta(days=3)).isoformat().replace("+00:00", "Z")
    await add(hass, "todo.aufgaben_anna", "Steuer", "⚙ " + json.dumps({"l": "Büro", "day": y, "c": created, "cp": "person.anna"}))
    await add(hass, "todo.aufgaben_anna", "Keller", "⚙ " + json.dumps({"l": "", "day": y, "mv": 2}))
    await add(hass, "todo.aufgaben_anna", "Brief", "⚙ " + json.dumps({"l": "", "day": y, "c": created, "x": "person.anna", "xt": stamp, "d": y}))
    uid = next(i["uid"] for i in await items(hass, "todo.aufgaben_anna") if i["summary"] == "Brief")
    await hass.services.async_call("todo", "update_item", {"entity_id": "todo.aufgaben_anna", "item": uid, "status": "completed"}, blocking=True)
    await add(hass, "todo.aufgaben_geteilt", "Urlaub", "⚙ " + json.dumps({"l": "Reise", "dy": {"anna": y, "ben": y}}))
    await add(hass, "todo.aufgaben_ben", "Garten", "⚙ " + json.dumps({"l": "", "day": today.isoformat()}))
    await add(hass, "todo.einkauf_historie", "Milch · x", "⚙ " + json.dumps({"n": "Milch", "x": "person.ben", "d": y}))

    # Counting starts with the day of the update; here it has been running for a while already
    app.data["myday_at"] = (today - timedelta(days=2)).isoformat()
    await app.async_record_myday(today - timedelta(days=1))
    assert app.data["myday"] == {"person.anna": {y: [4, 1]}, "person.ben": {y: [1, 0]}}
    left = {i["summary"]: meta(i).get("mv") for i in await items(hass, "todo.aufgaben_anna") + await items(hass, "todo.aufgaben_geteilt")}
    assert left == {"Steuer": 1, "Keller": 3, "Brief": None, "Urlaub": 2}
    assert meta(next(i for i in await items(hass, "todo.aufgaben_ben") if i["summary"] == "Garten")).get("mv") is None
    # The same day is not counted twice
    await app.async_record_myday(today - timedelta(days=1))
    assert app.data["myday"]["person.anna"][y] == [4, 1]

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "todo_app/statistics"})
    res = await client.receive_json()
    assert res["success"], res
    stats = res["result"]
    assert stats["since"] == today.isoformat() and stats["today"] == today.isoformat()
    anna, ben = stats["persons"]
    assert anna["id"] == "person.anna" and anna["name"] == "Anna" and anna["myday"] == {y: [4, 1]}
    assert len(anna["done"]) == 1 and anna["done"][0][0] == y and anna["done"][0][2] is not None and anna["done"][0][3:] == [0, y]
    assert sorted(anna["new"]) == [(today - timedelta(days=3)).isoformat()] * 2
    assert ben["shop"] == [y] and ben["done"] == []
    assert "Steuer" not in json.dumps(stats, ensure_ascii=False)


async def test_bears_of_the_month(hass: HomeAssistant, setup, freezer, hass_client_no_auth) -> None:
    """On the 1st at 18:00 everyone gets the bears of the past month (busy, shopping, speedy) once, with a picture of
    them and a link to the household statistics of that month; the picture is served without sign-in."""
    import re

    from pytest_homeassistant_custom_component.common import async_fire_time_changed

    pushes, app = setup["pushes"], setup["entry"].runtime_data
    tz = dt_util.get_default_time_zone()
    year = dt_util.now().year + 1  # always ahead: the integration has set its timer from the real clock
    dec = f"{year - 1}-12"

    def z(when: str) -> str:
        return dt_util.as_utc(datetime.fromisoformat(when).replace(tzinfo=tz)).isoformat().replace("+00:00", "Z")

    async def done(eid: str, who: str, text: str, created: str, finished: str) -> None:
        await add(hass, eid, text, "⚙ " + json.dumps({"l": "", "c": z(created), "x": who, "xt": z(finished)}))
        uid = next(i["uid"] for i in await items(hass, eid) if i["summary"] == text)
        await hass.services.async_call("todo", "update_item", {"entity_id": eid, "item": uid, "status": "completed"}, blocking=True)

    for n in range(6):  # Anna: six tasks in December, each done 6 hours after it was made
        await done("todo.aufgaben_anna", "person.anna", f"A{n}", f"{dec}-{10 + n}T08:00:00", f"{dec}-{10 + n}T14:00:00")
    await done("todo.aufgaben_anna", "person.anna", "Neujahr", f"{year}-01-01T08:00:00", f"{year}-01-01T09:00:00")  # January
    for n in range(2):  # Ben: two tasks (too few for the speedy bear), but the most shopping
        await done("todo.aufgaben_ben", "person.ben", f"B{n}", f"{dec}-01T08:00:00", f"{dec}-01T08:30:00")
    for n in range(3):
        await add(hass, "todo.einkauf_historie", f"Milch {n} · x", "⚙ " + json.dumps({"n": "Milch", "x": "person.ben", "d": f"{dec}-15"}))

    # The 1st before 18:00: nothing yet
    freezer.move_to(dt_util.as_utc(datetime(year, 1, 1, 17, 59, tzinfo=tz)))
    await app.async_bears_push()
    assert pushes == []
    at = dt_util.as_utc(datetime(year, 1, 1, 18, 0, 10, tzinfo=tz))
    freezer.move_to(at)
    async_fire_time_changed(hass, at)
    await hass.async_block_till_done()
    assert len(pushes) == 1  # only Anna has a phone
    data = pushes[0].data
    assert data["title"] == "FÜ: Bären im Dezember"
    assert data["message"] == "🏆 Fleißbär: Anna, 6 Aufgaben\n🛒 Einkaufsbär: Ben, 3 Einkäufe\n⚡ Speed-Bär: Anna, typisch 6 Std."
    assert data["data"]["url"] == data["data"]["clickAction"] == f"/todo-app?statistik=haushalt&monat={dec}"
    assert re.fullmatch(r"/todo_app/bears\.png\?b=f[0-2]e[0-2]t[0-2]", data["data"]["image"])
    assert data["data"]["tag"] == "todo_app_bears" and app.data["bears_sent"] == dec
    # Once a month, also after a restart that evening
    app._stats = None
    await app.async_bears_push()
    assert len(pushes) == 1

    client = await hass_client_no_auth()
    res = await client.get(data["data"]["image"])
    assert res.status == 200 and res.content_type == "image/png"
    body = await res.read()
    assert body[:8] == b"\x89PNG\r\n\x1a\n"
    for bad in ("", "x1", "f3", "t0f0", "f0f0"):
        assert (await client.get(f"/todo_app/bears.png?b={bad}")).status == 400

    # Switched off under Configure → People and push
    entry = setup["entry"]
    flow = await hass.config_entries.options.async_init(entry.entry_id)
    flow = await hass.config_entries.options.async_configure(flow["flow_id"], {"next_step_id": "people"})
    await hass.config_entries.options.async_configure(flow["flow_id"], {"person_label": "bewohner", "push_prefix": "FÜ", "bears_push": False})
    await hass.async_block_till_done()
    assert entry.options["bears_push"] is False and entry.options["shopping_push"] is True
    entry.runtime_data.data["bears_sent"] = ""
    await entry.runtime_data.async_bears_push()
    assert len(pushes) == 1


async def test_data_format_migration(hass: HomeAssistant, tmp_path, hass_storage) -> None:
    """Data of 0.13 (storage 1.1, ⚙ blocks of format 1) is brought to the current format once at the start: storage
    gets its new keys, the unused task field "st" disappears, everything else in the lists stays as it was."""
    from custom_components.todo_app.const import ITEM_FORMAT, STORAGE_MINOR

    await prepare(hass, tmp_path)
    hass_storage[DOMAIN] = {"version": 1, "minor_version": 1, "key": DOMAIN,
                            "data": {"stores": [{"n": "Markt", "w": [], "a": ["Kühlregal", "Fleisch & Wurst", "Sonstiges"]}, {"n": "Import", "w": [], "a": ["Obst & Gemüse", "Kühlregal", "Sonstiges"]}, {"n": "Bau", "w": [], "a": ["Werkzeug"]}],
                                     "default": "", "learned": {"hafermilch": "Kühlregal", "hummus natur": "Kühlregal", "kaviar": "Feinkost"},
                                     "shared": {"tofu": "chilled", "skyr": "chilled", "kombucha": "drinks"}, "lists": {"persons": {}}, "install_id": "a1b2c3d4"}}
    for name in ("Einkauf", "Aufgaben Anna"):
        await local_list(hass, name)
    old = {"l": "", "tg": ["Büro"], "day": "", "d": "2026-12-24", "r": "", "rn": 0, "s": "In Arbeit", "sub": [["A", 1]], "st": 0, "no": "**x**", "zz": 7}
    await add(hass, "todo.aufgaben_anna", "Steuer", "⚙ " + json.dumps(old))
    await add(hass, "todo.aufgaben_anna", "Brief", "⚙ " + json.dumps({"l": "", "s": "Offen"}))
    butter = '⚙ {"n":"Butter","q":"","l":"Markt","p":"","a":"%s","u":0,"s":"app"}'
    await add(hass, "todo.einkauf", "Butter", butter % "Kühlregal")
    for name, dept in (("Allioli", "Kühlregal"), ("Lachs", "Fleisch & Wurst"), ("Rätsel", "Kühlregal")):
        await add(hass, "todo.einkauf", name, "⚙ " + json.dumps({"n": name, "a": dept, "l": "Markt"}))
    entry = MockConfigEntry(domain=DOMAIN, options={"person_label": "bewohner"})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    app = entry.runtime_data

    assert hass_storage[DOMAIN]["minor_version"] == STORAGE_MINOR
    assert app.data["learned"] == {"hafermilch": "Milchprodukte", "hummus natur": "Frischetheke", "kaviar": "Feinkost"} and app.data["format"] == ITEM_FORMAT
    assert app.data["app_color"] == "" and app.app_color == ""
    assert app.data["bears_sent"] == "" and app.data["shares"] == {}
    assert app.data["colors"] == {"person.anna": "pink", "person.ben": "green"}
    tasks = {i["summary"]: meta(i) for i in await items(hass, "todo.aufgaben_anna") if i["summary"] != "⚙ Listen"}
    expected = {k: v for k, v in old.items() if k != "st"}
    # (dn: the due date is put on the item itself as usual)
    assert {k: v for k, v in tasks["Steuer"].items() if k != "dn"} == expected and tasks["Brief"] == {"l": "", "s": "Offen"}
    assert next(i for i in await items(hass, "todo.einkauf") if i["summary"] == "Butter")["description"] == butter % "Milchprodukte"
    # The department for the whole fridge is split: what the dictionary knows to be from the counter goes there
    got = {m["n"]: m["a"] for i in await items(hass, "todo.einkauf") if (m := meta(i)).get("n")}
    assert got == {"Butter": "Milchprodukte", "Allioli": "Frischetheke", "Lachs": "Fleisch & Wurst", "Rätsel": "Milchprodukte"}
    assert [s["a"] for s in app.data["stores"]] == [["Milchprodukte", "Fleisch & Wurst", "Frischetheke", "Sonstiges"],
                                                    ["Obst & Gemüse", "Milchprodukte", "Frischetheke", "Sonstiges"], ["Werkzeug"]]
    assert app.data["shared"] == {"tofu": "deli", "skyr": "chilled", "kombucha": "drinks"}
    diag = await async_get_config_entry_diagnostics(hass, entry)
    assert diag["data_format"] == ITEM_FORMAT

    # Once is enough: a block written by an old app later is left to the cards (they drop "st" when saving)
    await add(hass, "todo.aufgaben_anna", "Alt", "⚙ " + json.dumps({"l": "", "st": 0}))
    await app._migrate_items()
    assert meta(next(i for i in await items(hass, "todo.aufgaben_anna") if i["summary"] == "Alt")) == {"l": "", "st": 0}


async def _setup_people(hass: HomeAssistant, tmp_path, names: list[str]) -> Any:
    hass.config.language = "en"
    hass.config.config_dir = str(tmp_path)
    (tmp_path / ".storage").mkdir(exist_ok=True)
    people = [{"id": n.lower().replace(" ", "_"), "name": n} for n in names]
    assert await async_setup_component(hass, "person", {"person": people})
    assert await async_setup_component(hass, "todo", {})
    await hass.async_block_till_done()
    return await install(hass, {"persons": [f"person.{p['id']}" for p in people]})


async def test_same_first_name(hass: HomeAssistant, tmp_path) -> None:
    """Two people with the same first name get a list each; an installation where they share one is put right."""
    entry = await _setup_people(hass, tmp_path, ["Anna Smith", "Anna Jones", "Shared"])
    app = entry.runtime_data
    own = {"person.anna_jones": "todo.tasks_anna", "person.anna_smith": "todo.tasks_anna_smith", "person.shared": "todo.tasks_shared_shared"}
    assert app.data["lists"]["persons"] == own
    # As up to 0.17: Anna Smith came first, both ended up with the same list
    await add(hass, "todo.tasks_anna", "Taxes")
    app.data["lists"]["persons"] = {"person.anna_smith": "todo.tasks_anna", "person.anna_jones": "todo.tasks_anna"}
    await app.async_ensure_lists()
    got = app.data["lists"]["persons"]
    assert got["person.anna_smith"] == "todo.tasks_anna" and got["person.anna_jones"] == "todo.tasks_anna_jones"
    assert [i["summary"] for i in await items(hass, "todo.tasks_anna")] == ["Taxes"]
    # The person entity was created anew: the list of the one who is gone goes to the new one
    app.data["lists"]["persons"] = {"person.gone": "todo.tasks_anna"}
    await app.async_ensure_lists()
    assert app.data["lists"]["persons"]["person.anna_jones"] == "todo.tasks_anna" and "person.gone" not in app.data["lists"]["persons"]


async def test_renamed_list_is_kept(hass: HomeAssistant, setup) -> None:
    app, reg = setup["entry"].runtime_data, er.async_get(hass)
    reg.async_update_entity("todo.einkauf", new_entity_id="todo.lebensmittel")
    reg.async_update_entity("todo.aufgaben_anna", new_entity_id="todo.annas_liste")
    await hass.async_block_till_done()
    lists = hass.states.get("sensor.todobear_einkauf").attributes["lists"]
    assert lists["shopping"] == "todo.lebensmittel" and lists["persons"]["person.anna"] == "todo.annas_liste"
    await add(hass, "todo.lebensmittel", "Milch")
    await hass.async_block_till_done()
    assert [i["summary"] for i in await items(hass, "todo.lebensmittel")] == ["Milch · Rewe/Edeka"]
    # Renamed while TodoBear was not running (or with a version up to 0.17): found again by the list's own name
    app.data["lists"]["shopping"] = "todo.einkauf"
    await app.async_ensure_lists()
    assert app.list_id("shopping") == "todo.lebensmittel"


async def test_notes_of_shopping_items_are_kept(hass: HomeAssistant, tmp_path) -> None:
    await prepare(hass, tmp_path)
    await local_list(hass, "Einkauf")
    await add(hass, "todo.einkauf", "Batterien", "die flachen")
    await add(hass, "todo.einkauf", "Brot", "vom Bäcker")
    await hass.services.async_call("todo", "update_item", {"entity_id": "todo.einkauf", "item": "Brot", "status": "completed"}, blocking=True)
    app = (await install(hass)).runtime_data
    item = (await items(hass, "todo.einkauf", ["needs_action"]))[0]
    assert meta(item)["n"] == "Batterien" and meta(item)["no"] == "die flachen"
    # Added again with another note: one item, both notes
    await add(hass, "todo.einkauf", "Batterien", "4 Stück")
    await hass.async_block_till_done()
    got = await items(hass, "todo.einkauf", ["needs_action"])
    assert len(got) == 1 and meta(got[0])["no"] == "die flachen\n4 Stück"
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": item["uid"], "field": "note", "value": "AAA"}, blocking=True)
    assert meta((await items(hass, "todo.einkauf", ["needs_action"]))[0])["no"] == "AAA"
    await app.async_archive()
    assert meta((await items(hass, "todo.einkauf_historie"))[0])["no"] == "vom Bäcker"


async def test_ha_shopping_list_as_inbox(hass: HomeAssistant, tmp_path) -> None:
    """Home Assistant's own shopping list is found, but emptied only if someone says so."""
    await prepare(hass, tmp_path)
    own = MockConfigEntry(domain="shopping_list")
    own.add_to_hass(hass)
    er.async_get(hass).async_get_or_create("todo", "shopping_list", "s1", suggested_object_id="shopping_list", config_entry=own)
    entry = await install(hass, {"persons": ["person.anna"]})
    options = await hass.config_entries.options.async_init(entry.entry_id)
    options = await hass.config_entries.options.async_configure(options["flow_id"], {"next_step_id": "voice"})
    assert not _suggested(options, "inbox_shopping_lists")
    assert options["description_placeholders"]["assist"].startswith("✓ Assist")
    assert entry.runtime_data._origin("todo.shopping_list", []) == "app"


async def test_reminder_without_phone(hass: HomeAssistant, setup) -> None:
    """No phone for push: a notification in Home Assistant that names the person, not the task; gone once it is done."""
    from homeassistant.components import persistent_notification as pn

    app = setup["entry"].runtime_data
    notes = lambda: {k: v for k, v in pn._async_get_or_create_notifications(hass).items() if k.startswith("todo_app_due_")}  # noqa: E731
    assert hass.states.get("sensor.todobear_einkauf").attributes["no_push"] == ["person.ben"]
    due = "⚙ " + json.dumps({"r": "2020-01-01T08:00", "rn": 0})
    await add(hass, "todo.aufgaben_anna", "Wäsche", due)
    await add(hass, "todo.aufgaben_ben", "Geschenk für Anna", due)
    await app.async_check_reminders()
    assert len(setup["pushes"]) == 1
    got = list(notes().values())
    assert len(got) == 1 and got[0]["title"] == "Erinnerung fällig für Ben" and "Geschenk" not in str(got)
    # Dismissed by hand: stays away until another reminder is due
    pn.async_dismiss(hass, got[0]["notification_id"])
    await app.async_check_reminders()
    assert not notes()
    await add(hass, "todo.aufgaben_ben", "Müll", due)
    await app.async_check_reminders()
    assert len(notes()) == 1
    for i in await items(hass, "todo.aufgaben_ben"):
        await hass.services.async_call("todo", "update_item", {"entity_id": "todo.aufgaben_ben", "item": i["uid"], "status": "completed"}, blocking=True)
    await app.async_check_reminders()
    assert not notes()


def _list_entry(hass: HomeAssistant, name: str) -> Any:
    return next(e for e in hass.config_entries.async_entries("local_todo") if e.data["todo_list_name"] == name)


async def test_inbox_waits_for_the_shopping_list(hass: HomeAssistant, setup, monkeypatch) -> None:
    """Shopping list not loaded: the inbox keeps its items until it is. Notes of inbox items come along."""
    app = setup["entry"].runtime_data
    for name in ("Alexa", "Google"):
        await local_list(hass, name)
    sources = {"inbox_shopping_label": ["todo.alexa"], "inbox_tasks_label": ["todo.google"]}
    monkeypatch.setattr(app, "_inbox_sources", sources.get)
    await add(hass, "todo.alexa", "Brot")
    await add(hass, "todo.google", "Milch kaufen", "die mit 3,8 %")
    await hass.config_entries.async_unload(_list_entry(hass, "Einkauf").entry_id)
    await app.async_fetch_inbox()
    assert [len(await items(hass, e)) for e in ("todo.alexa", "todo.google")] == [1, 1]
    await hass.config_entries.async_setup(_list_entry(hass, "Einkauf").entry_id)
    await hass.async_block_till_done()
    await app.async_fetch_inbox()
    await hass.async_block_till_done()
    assert [len(await items(hass, e)) for e in ("todo.alexa", "todo.google")] == [0, 0]
    got = {m["n"]: m for m in map(meta, await items(hass, "todo.einkauf"))}
    assert set(got) == {"Brot", "Milch"} and got["Milch"]["no"] == "die mit 3,8 %" and "no" not in got["Brot"]
    assert got["Milch"]["s"] == "alexa"


async def test_archive_keeps_what_did_not_reach_the_history(hass: HomeAssistant, setup, monkeypatch) -> None:
    app = setup["entry"].runtime_data
    for name in ("Milch", "Brot"):
        await add(hass, "todo.einkauf", name)
    await hass.async_block_till_done()
    for i in await items(hass, "todo.einkauf"):
        await hass.services.async_call("todo", "update_item", {"entity_id": "todo.einkauf", "item": i["uid"], "status": "completed"}, blocking=True)
    history = hass.data["todo"].get_entity("todo.einkauf_historie")
    real, save, saved = history.async_create_todo_item, history.async_save, []

    async def create(item: Any) -> None:
        if item.summary.startswith("Milch"):
            raise OSError("disk full")
        await real(item)

    async def count() -> None:
        saved.append(1)
        await save()

    monkeypatch.setattr(history, "async_create_todo_item", create)
    monkeypatch.setattr(history, "async_save", count)
    assert await app.async_archive() == 1
    assert len(saved) == 1, "Local To-do writes the whole file each time: once per item"
    assert [meta(i)["n"] for i in await items(hass, "todo.einkauf")] == ["Milch"]
    monkeypatch.setattr(history, "async_create_todo_item", real)
    # A list of another integration gets it through the services, in two steps
    monkeypatch.setattr(hass.data["todo"], "get_entity", lambda eid: None)
    assert await app.async_archive() == 1
    assert await items(hass, "todo.einkauf") == []
    assert [i["status"] for i in await items(hass, "todo.einkauf_historie")] == ["completed", "completed"]


async def test_reminder_while_the_push_is_sent(hass: HomeAssistant, setup, monkeypatch) -> None:
    """Sending a push takes a while: a change made meanwhile stays, and the next check does not send it again."""
    app = setup["entry"].runtime_data
    past = (dt_util.now() - timedelta(minutes=1)).strftime("%Y-%m-%dT%H:%M:00")
    await add(hass, "todo.aufgaben_anna", "Steuer", "⚙ " + json.dumps({"l": "", "r": past, "rn": 0, "no": "alt", "s": "Offen", "sub": []}))
    sent = []

    async def push(*args: Any, **kwargs: Any) -> None:
        sent.append(args)
        i = (await items(hass, "todo.aufgaben_anna"))[0]
        await hass.services.async_call("todo", "update_item", {"entity_id": "todo.aufgaben_anna", "item": i["uid"], "description": "⚙ " + json.dumps({**meta(i), "no": "neu"})}, blocking=True)
        await asyncio.sleep(0.05)

    monkeypatch.setattr(app, "async_push", push)
    await asyncio.gather(app.async_check_reminders(), app.async_check_reminders())
    m = meta((await items(hass, "todo.aufgaben_anna"))[0])
    assert (len(sent), m["no"], m["rn"]) == (1, "neu", 1)


async def test_reminder_once_with_a_full_disk(hass: HomeAssistant, setup, monkeypatch) -> None:
    """The list cannot be written: one push, and the next reminder comes again."""
    app = setup["entry"].runtime_data
    await add(hass, "todo.aufgaben_anna", "Wäsche", '⚙ {"r":"2020-01-01T08:00","rn":0}')
    write = app._todo

    async def full(*args, **data):
        raise OSError("No space left on device")

    monkeypatch.setattr(app, "_todo", full)
    for _ in range(3):
        await app.async_check_reminders()
    monkeypatch.setattr(app, "_todo", write)
    await app.async_check_reminders()
    item = (await items(hass, "todo.aufgaben_anna"))[0]
    assert len(setup["pushes"]) == 1 and meta(item)["rn"] == 1 and not app._reminded
    await app._todo("update_item", "todo.aufgaben_anna", item=item["uid"], description='⚙ {"r":"2020-01-02T08:00","rn":0}')
    await app.async_check_reminders()
    assert len(setup["pushes"]) == 2


async def test_reminder_leaves_the_phone(hass: HomeAssistant, setup) -> None:
    """Done, deleted or postponed somewhere else: the notification goes. Not while the list cannot be read."""
    app, pushes, eid = setup["entry"].runtime_data, setup["pushes"], "todo.aufgaben_anna"
    for name in ("A", "B", "C", "D"):
        await add(hass, eid, name, '⚙ {"r":"2020-01-01T08:00","rn":0,"l":5}')
    uids = {i["summary"]: i["uid"] for i in await items(hass, eid)}
    await app.async_check_reminders()
    await app.async_check_reminders()
    assert len(pushes) == 4 and len(app.data["notified"]) == 4
    await app._todo("update_item", eid, item=uids["A"], status="completed")
    await app._todo("remove_item", eid, item=uids["B"])
    await app._snooze(eid, uids["C"], True)
    state = hass.states.get(eid)
    hass.states.async_set(eid, "unavailable")
    await app.async_check_reminders()
    assert len(pushes) == 4
    hass.states.async_set(eid, state.state, state.attributes)
    await app.async_check_reminders()
    await app.async_check_reminders()
    assert sorted(p.data["data"]["tag"] for p in pushes[4:]) == sorted(f"todo_app_{uids[n]}" for n in "ABC")
    assert {p.data["message"] for p in pushes[4:]} == {"clear_notification"} and list(app.data["notified"]) == [f"{eid}|{uids['D']}"]


async def test_control_characters(hass: HomeAssistant, setup) -> None:
    """Older versions of Home Assistant could not read the list again."""
    app = setup["entry"].runtime_data
    uid = await app._add("todo.aufgaben_anna", "Seite\x0b1\u2028Ende", "Zeile 1\nZeile\x0c2")
    item = (await items(hass, "todo.aufgaben_anna"))[0]
    assert (item["uid"], item["summary"], item["description"]) == (uid, "Seite 1 Ende", "Zeile 1\nZeile 2")


async def test_myday_waits_for_a_list(hass: HomeAssistant, setup, freezer) -> None:
    """A list missing at midnight: the day is counted once the list is there, in the morning at the latest."""
    app = setup["entry"].runtime_data
    day = dt_util.now().date()
    app.data["myday_at"] = (day - timedelta(days=1)).isoformat()
    await add(hass, "todo.aufgaben_anna", "Steuer", "⚙ " + json.dumps({"l": "", "day": day.isoformat(), "s": "Offen", "sub": []}))
    entry = _list_entry(hass, "Aufgaben Anna")
    await hass.config_entries.async_unload(entry.entry_id)
    night = dt_util.start_of_local_day(day + timedelta(days=1))
    freezer.move_to(night + timedelta(seconds=20))
    await app.async_record_myday(day)
    assert app.data["myday_at"] < day.isoformat()
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    app._minute(dt_util.now())
    await hass.async_block_till_done()
    assert app.data["myday_at"] == day.isoformat() and app.data["myday"]["person.anna"][day.isoformat()] == [1, 0]
    # Gone for good: from 6:00 the day counts without it
    await hass.config_entries.async_unload(entry.entry_id)
    freezer.move_to(night + timedelta(days=1, hours=6))
    await app.async_record_myday(day + timedelta(days=1))
    assert app.data["myday_at"] == (day + timedelta(days=1)).isoformat()


async def test_inbox_item_that_cannot_be_deleted(hass: HomeAssistant, setup, monkeypatch) -> None:
    """Amazon refuses to delete an item: it arrives once, and everything behind it still comes in."""
    app = setup["entry"].runtime_data
    for name in ("Alexa", "Google"):
        await local_list(hass, name)
    sources = {"inbox_shopping_label": ["todo.alexa"], "inbox_tasks_label": ["todo.google"]}
    monkeypatch.setattr(app, "_inbox_sources", sources.get)
    for eid, text in (("todo.alexa", "Milch"), ("todo.alexa", "Brot"), ("todo.google", "Müll rausbringen")):
        await add(hass, eid, text)
    todo, refuse = app._todo, True

    async def refusing(service: str, eid: str, **data: Any) -> None:
        if refuse and service == "remove_item" and eid in ("todo.alexa", "todo.google"):
            raise HomeAssistantError("no")
        await todo(service, eid, **data)

    monkeypatch.setattr(app, "_todo", refusing)
    for refuse in (True, True, False):
        await app.async_fetch_inbox()
        await hass.async_block_till_done()
    assert sorted((meta(i)["n"], meta(i)["q"]) for i in await items(hass, "todo.einkauf")) == [("Brot", ""), ("Milch", "")]
    assert [i["summary"] for i in await items(hass, "todo.aufgaben_anna")] == ["Müll rausbringen"]
    assert [await items(hass, e) for e in sources["inbox_shopping_label"] + sources["inbox_tasks_label"]] == [[], []]
    # The same words again are a new item
    await add(hass, "todo.alexa", "Eier")
    await app.async_fetch_inbox()
    await hass.async_block_till_done()
    assert "Eier" in {meta(i)["n"] for i in await items(hass, "todo.einkauf")}
