"""End-to-end tests against a real Home Assistant with real Local To-do lists."""

from __future__ import annotations

import json

import aiohttp
from typing import Any

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from homeassistant.config_entries import SOURCE_USER
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er, label_registry as lr
from homeassistant.setup import async_setup_component

from custom_components.todo_app.const import CLOUD_URL, DOMAIN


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


async def install(hass: HomeAssistant) -> Any:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"person_label": "bewohner", "push_prefix": "FÜ"})
    assert result["step_id"] == "voice"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] == "create_entry" and result["description"] == "apps"
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STARTED)
    await hass.async_block_till_done()
    return result["result"]


async def local_list(hass: HomeAssistant, name: str) -> None:
    flow = await hass.config_entries.flow.async_init("local_todo", context={"source": SOURCE_USER}, data={"todo_list_name": name})
    assert flow["type"] == "create_entry"
    await hass.async_block_till_done()


@pytest.fixture
async def setup(hass: HomeAssistant, tmp_path):
    pushes = await prepare(hass, tmp_path)
    return {"entry": await install(hass), "pushes": pushes}


async def test_takes_over_predecessor(hass: HomeAssistant, tmp_path) -> None:
    """Existing lists are adopted (no duplicates); learned words, stores and cart time are imported once."""
    await prepare(hass, tmp_path)
    for name in ("Einkauf", "Aufgaben Anna", "Einkauf Wörter"):
        await local_list(hass, name)
    await add(hass, "todo.einkauf", "Butter", '⚙ {"n":"Butter","q":"","l":"Markt","p":"","a":"Kühlregal","u":0}')
    await add(hass, "todo.einkauf_worter", "hafermilch", "Getränke")
    hass.states.async_set("sensor.einkauf_laeden", "1", {"liste": [{"n": "Markt", "w": ["markt"], "a": ["Kühlregal", "Getränke", "Sonstiges"]}], "standard": "Markt", "emoji": "🐻"})
    hass.states.async_set("input_datetime.einkauf_wagen_geleert", "2026-12-17 20:00:00", {"timestamp": 1797534000.0})
    await install(hass)
    todo_ids = sorted(s.entity_id for s in hass.states.async_all("todo"))
    assert todo_ids == ["todo.aufgaben_anna", "todo.aufgaben_ben", "todo.aufgaben_geteilt", "todo.einkauf", "todo.einkauf_historie", "todo.einkauf_worter"]
    a = hass.states.get("sensor.todobear_einkauf").attributes
    assert a["default"] == "Markt" and a["emoji"] == "🐻" and a["cart_hidden_until"] == 1797534000.0
    # learned before shared learning existed: handed over with the first exchange
    assert hass.config_entries.async_entries(DOMAIN)[0].runtime_data.data["outbox"] == {"hafermilch": "drinks"}
    assert [i["summary"] for i in await items(hass, "todo.einkauf")] == ["Butter"]
    await add(hass, "todo.einkauf", "Hafermilch")
    await hass.async_block_till_done()
    m = [meta(i) for i in await items(hass, "todo.einkauf") if i["summary"].startswith("Hafermilch")][0]
    assert (m["a"], m["l"]) == ("Getränke", "Markt")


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
    await add(hass, "todo.einkauf", "Hafermilch für Anna", "quelle:alexa")
    await hass.async_block_till_done()
    got = {i["summary"]: meta(i) for i in await items(hass, "todo.einkauf")}
    assert got["Äpfel · 2 kg · Aldi/Netto"] == {"n": "Äpfel", "q": "2 kg", "l": "Aldi/Netto", "p": "", "a": "Obst & Gemüse", "u": 1, "s": "app"}
    milk = got["Hafermilch · Rewe/Edeka"]
    assert (milk["p"], milk["a"], milk["s"]) == ("person.anna", "Kühlregal", "alexa")
    assert hass.states.get("sensor.todobear_einkauf").state == "2"

    uid = next(i["uid"] for i in await items(hass, "todo.einkauf") if i["summary"].startswith("Hafermilch"))
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid, "field": "department", "value": "Getränke"}, blocking=True)
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid, "field": "quantity", "value": "2×"}, blocking=True)
    it = next(i for i in await items(hass, "todo.einkauf") if i["uid"] == uid)
    assert it["summary"] == "Hafermilch · 2× · Rewe/Edeka" and meta(it)["a"] == "Getränke"
    await add(hass, "todo.einkauf", "Hafermilch")
    await hass.async_block_till_done()
    again = [meta(i) for i in await items(hass, "todo.einkauf") if i["summary"] == "Hafermilch · Rewe/Edeka"]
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


async def test_stores_and_cart(hass: HomeAssistant, setup) -> None:
    await hass.services.async_call(DOMAIN, "set_stores", {"stores": [{"n": "Markt", "w": ["markt"], "a": ["Kühlregal", "Sonstiges"]}], "default": "Markt", "emoji": "🐻"}, blocking=True)
    await hass.services.async_call(DOMAIN, "hide_cart", {}, blocking=True)
    await hass.async_block_till_done()
    a = hass.states.get("sensor.todobear_einkauf").attributes
    assert a["shops"] == {"Markt": ["Kühlregal", "Sonstiges"]} and a["default"] == "Markt" and a["emoji"] == "🐻"
    assert a["cart_hidden_until"] > 0
    await hass.services.async_call(DOMAIN, "set_stores", {"stores": []}, blocking=True)
    assert hass.states.get("sensor.todobear_einkauf").attributes["default"] == "Rewe/Edeka"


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
    assert data["title"] == "FÜ: ⏰ Wäsche"
    assert data["message"] == "Haushalt · 1 Schritt offen · Keller"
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
    assert result["type"] == "menu" and result["menu_options"] == ["people", "voice", "apps"]
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": "voice"})
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"inbox_person": "person.ben", "labels": {"inbox_tasks_label": "eingang_aufgaben"}})
    assert entry.options["person_label"] == "bewohner" and entry.options["inbox_tasks_label"] == "eingang_aufgaben"
    await hass.async_block_till_done()
    m = [{"n": "Haushalt", "p": ["person.anna", "person.ben"]}]
    await add(hass, "todo.aufgaben_geteilt", "⚙ Listen", json.dumps(m))
    for t in ("Anna: Zahnarzt anrufen morgen", "Fenster putzen für uns", "Müll rausbringen", "Milch kaufen"):
        await add(hass, "todo.alexa_aufgaben", t)
    await hass.services.async_call(DOMAIN, "fetch_inbox", {}, blocking=True)
    await hass.async_block_till_done()
    assert await items(hass, "todo.alexa_aufgaben") == []
    anna = await items(hass, "todo.aufgaben_anna")
    assert [i["summary"] for i in anna] == ["Zahnarzt anrufen"] and meta(anna[0])["d"] and meta(anna[0])["q"] == "alexa"
    shared = [i for i in await items(hass, "todo.aufgaben_geteilt") if i["summary"] != "⚙ Listen"]
    assert [i["summary"] for i in shared] == ["Fenster putzen"] and meta(shared[0])["l"] == "Haushalt"
    assert [i["summary"] for i in await items(hass, "todo.aufgaben_ben")] == ["Müll rausbringen"]
    assert [i["summary"] for i in await items(hass, "todo.einkauf")] == ["Milch · Rewe/Edeka"]


async def test_unload(hass: HomeAssistant, setup) -> None:
    assert await hass.config_entries.async_unload(setup["entry"].entry_id)
    await hass.async_block_till_done()


async def test_windows_installer_and_manifest(hass: HomeAssistant, setup, hass_client) -> None:
    """Installer: own address and texts, Windows line endings, only with login. Manifest in the HA language."""
    hass.config.location_name = "Häuschen"
    client = await hass_client()
    resp = await client.get("/api/todo_app/windows?origin=https%3A%2F%2Fha.example.org")
    assert resp.status == 200
    body = (await resp.read()).decode()
    assert "{{" not in body and "\r\n" in body and body.count("\r\n") == body.count("\n")
    assert "$Url     = 'https://ha.example.org/todo-app?kiosk'" in body
    assert "$Titel   = 'To Do - Haeuschen'" in body
    assert "To Do ist auf diesem Rechner schon eingerichtet." in body
    resp = await client.get("/api/todo_app/windows?origin=javascript:alert(1)")
    assert "javascript" not in (await resp.read()).decode()
    resp = await client.get("/todo_app/manifest.webmanifest")
    m = await resp.json(content_type=None)
    assert m["lang"] == "de" and m["shortcuts"][0]["name"] == "Einkauf hinzufügen"


def _suggested(result: dict[str, Any], key: str) -> Any:
    for k in result["data_schema"].schema:
        if k == key:
            return (k.description or {}).get("suggested_value")
    return None


async def test_setup_chooses_people(hass: HomeAssistant, tmp_path) -> None:
    """Setup preselects people with a phone, needs someone, then asks for the inbox lists; only the chosen get lists."""
    await prepare(hass, tmp_path)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["step_id"] == "user" and _suggested(result, "persons") == ["person.anna"]
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"persons": []})
    assert result["errors"] == {"base": "no_people"}
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"persons": ["person.anna", "person.ben"], "push_prefix": "FÜ"})
    assert result["step_id"] == "voice"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"inbox_person": "person.ben"})
    assert result["type"] == "create_entry"
    assert result["result"].options == {"persons": ["person.anna", "person.ben"], "push_prefix": "FÜ", "inbox_person": "person.ben"}
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STARTED)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.todobear_einkauf").attributes["persons"] == ["person.anna", "person.ben"]
    assert "todo.aufgaben_gast" not in [s.entity_id for s in hass.states.async_all("todo")]
    options = await hass.config_entries.options.async_init(result["result"].entry_id)
    options = await hass.config_entries.options.async_configure(options["flow_id"], {"next_step_id": "people"})
    assert _suggested(options, "persons") == ["person.anna", "person.ben"]
    options = await hass.config_entries.options.async_configure(options["flow_id"], {"push_prefix": "FÜ"})
    assert options["errors"] == {"base": "no_people"}


async def test_shared_learning(hass: HomeAssistant, setup, aioclient_mock) -> None:
    """Own corrections go out (shareable ones only), shared words come in and lose against own corrections."""
    app = setup["entry"].runtime_data
    aioclient_mock.post(f"{CLOUD_URL}/v1/contribute", json={"ok": True, "accepted": 1})
    aioclient_mock.get(f"{CLOUD_URL}/v1/lexicon", json={"v": 1, "words": {
        "kombucha": "drinks", "hafermilch": "frozen", "evil<x>": "drinks", "tofu": "nope", "milch 2l": "chilled",
    }})
    for text in ("Hafermilch", "Kaviar"):
        await add(hass, "todo.einkauf", text)
    await hass.async_block_till_done()
    uid = {i["summary"].split(" · ")[0]: i["uid"] for i in await items(hass, "todo.einkauf")}
    await hass.services.async_call(DOMAIN, "update_shopping_item", {"item": uid["Hafermilch"], "field": "department", "value": "Kühlregal"}, blocking=True)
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

    for text in ("Kombucha", "Hafermilch"):
        await add(hass, "todo.einkauf", text)
    await hass.async_block_till_done()
    got = {i["summary"]: meta(i)["a"] for i in await items(hass, "todo.einkauf", ["needs_action"])}
    assert got["Kombucha · Rewe/Edeka"] == "Getränke"
    assert got["Hafermilch · Rewe/Edeka"] == "Kühlregal"


async def test_shared_learning_offline(hass: HomeAssistant, setup, aioclient_mock) -> None:
    """Without the service nothing breaks: the outbox waits, shared words stay as they were."""
    app = setup["entry"].runtime_data
    app.data["outbox"] = {"kombucha": "drinks"}
    app.data["shared"] = {"tofu": "chilled"}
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
    """Setup finds Alexa and Google lists, preselects Alexa's, links what is missing; chosen lists are emptied."""
    await prepare(hass, tmp_path)
    reg = er.async_get(hass)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"persons": ["person.anna", "person.ben"]})
    assert "config_flow_start?domain=alexa_devices" in result["description_placeholders"]["alexa"]
    assert "config_flow_start?domain=google_tasks" in result["description_placeholders"]["google"]
    hass.config_entries.flow.async_abort(result["flow_id"])

    alexa = MockConfigEntry(domain="alexa_devices")
    alexa.add_to_hass(hass)
    reg.async_get_or_create("todo", "alexa_devices", "shop", suggested_object_id="alexa_einkaufsliste", translation_key="shop", config_entry=alexa)
    reg.async_get_or_create("todo", "alexa_devices", "todo", suggested_object_id="alexa_to_do_liste", translation_key="todo", config_entry=alexa)
    reg.async_get_or_create("todo", "google_tasks", "g1", suggested_object_id="my_tasks")
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"persons": ["person.anna", "person.ben"]})
    assert result["step_id"] == "voice"
    assert result["description_placeholders"]["alexa"].startswith("✓ Alexa Devices: 2")
    assert result["description_placeholders"]["google"].startswith("✓ Google Tasks: 1")
    assert _suggested(result, "inbox_shopping_lists") == ["todo.alexa_einkaufsliste"]
    assert _suggested(result, "inbox_tasks_lists") == ["todo.alexa_to_do_liste"]
    assert _suggested(result, "inbox_person") == "person.anna"
    assert result["description_placeholders"]["redirect"] == "https://my.home-assistant.io/redirect/oauth"
    await local_list(hass, "Alexa Einkauf")
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {
        "inbox_shopping_lists": ["todo.alexa_einkauf"], "inbox_tasks_lists": [], "inbox_person": "person.ben",
    })
    assert result["description"] == "apps" and result["description_placeholders"]["app"].endswith("/todo_app/app/")
    entry = result["result"]
    assert entry.options == {"persons": ["person.anna", "person.ben"], "inbox_shopping_lists": ["todo.alexa_einkauf"], "inbox_person": "person.ben"}
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STARTED)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.todobear_einkauf").attributes["inbox"] is True
    await add(hass, "todo.alexa_einkauf", "Hafermilch")
    await hass.services.async_call(DOMAIN, "fetch_inbox", {}, blocking=True)
    await hass.async_block_till_done()
    assert await items(hass, "todo.alexa_einkauf") == []
    assert [i["summary"] for i in await items(hass, "todo.einkauf")] == ["Hafermilch · Rewe/Edeka"]

    device = dr.async_get(hass).async_get_device(identifiers={(DOMAIN, entry.entry_id)})
    assert device.configuration_url == "homeassistant://todo-app"
    options = await hass.config_entries.options.async_init(entry.entry_id)
    options = await hass.config_entries.options.async_configure(options["flow_id"], {"next_step_id": "apps"})
    assert (options["type"], options["reason"]) == ("abort", "apps")


async def test_assist_adds_to_shopping(hass: HomeAssistant, setup) -> None:
    """Home Assistant's own voice assistant (Assist) puts items on the list; TodoBear sorts them like any other."""
    from homeassistant.components.todo.intent import async_setup_intents
    from homeassistant.helpers import intent

    await async_setup_intents(hass)
    await intent.async_handle(hass, "test", "HassListAddItem", {"item": {"value": "2 Liter Milch"}, "name": {"value": "Einkauf"}})
    await hass.async_block_till_done()
    got = {i["summary"]: meta(i) for i in await items(hass, "todo.einkauf")}
    assert got["Milch · 2 Liter · Rewe/Edeka"]["a"] == "Kühlregal"
