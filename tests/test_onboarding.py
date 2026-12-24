"""Setting up inside the app: who takes part, joining, voice lists, someone leaves (keep, export or delete the tasks)."""

from __future__ import annotations

import csv
import io
import json
from typing import Any

from awesomeversion import AwesomeVersion
from homeassistant.config_entries import ConfigFlow, ConfigFlowResult
from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    MockModule,
    mock_config_flow,
    mock_integration,
    mock_platform,
)


from .test_integration import add, fresh, install, items, local_list, prepare

SENSOR = "sensor.todobear_einkauf"


class Page:
    """The setup pages of one user."""

    def __init__(self, ws: Any) -> None:
        self.ws = ws

    async def __call__(self, command: str, **data: Any) -> Any:
        await self.ws.send_json_auto_id({"type": f"todo_app/{command}", **data})
        res = await self.ws.receive_json()
        return res["result"] if res["success"] else res["error"].get("translation_key") or res["error"]["code"]


@pytest.fixture
async def page(hass: HomeAssistant, hass_ws_client, hass_access_token):
    async def make(token: str | None = None) -> Page:
        return Page(await hass_ws_client(hass, token or hass_access_token))
    return make


def attributes(hass: HomeAssistant) -> dict[str, Any]:
    return hass.states.get(SENSOR).attributes


async def test_first_opening(hass: HomeAssistant, tmp_path, page) -> None:
    """Nobody is in until an admin has said who; then the lists are there without a reload (the page stays open)."""
    await prepare(hass, tmp_path)
    entry = await fresh(hass)
    app = entry.runtime_data
    assert attributes(hass)["persons"] == [] and hass.states.get("todo.einkauf") and not hass.states.get("todo.aufgaben_anna")
    admin = await page()
    state = await admin("setup")
    assert state["open"] and state["admin"]
    assert [(p["name"], p["on"], p["push"], p["login"]) for p in state["people"]] == [("Anna", False, True, True), ("Ben", False, False, False), ("Gast", False, False, False)]
    assert await admin("setup_save", persons=[]) == "nobody_left"
    state = await admin("setup_save", persons=["person.anna", "person.ben", "person.nobody"])
    assert not state["open"] and state["persons"] == ["person.anna", "person.ben"]
    assert entry.options == {"persons": ["person.anna", "person.ben"]}
    assert attributes(hass)["setup"] == "done" and attributes(hass)["lists"]["persons"] == {"person.anna": "todo.aufgaben_anna", "person.ben": "todo.aufgaben_ben"}
    await hass.async_block_till_done()
    assert entry.runtime_data is app and "todo-app" in hass.data["frontend_panels"]
    state = await admin("setup_save", bears_push=False)
    assert (state["bears_push"], state["shopping_push"]) == (False, True) and entry.options["bears_push"] is False


async def test_only_admins(hass: HomeAssistant, tmp_path, page, hass_client, hass_read_only_access_token) -> None:
    await prepare(hass, tmp_path)
    await fresh(hass)
    user = await page(hass_read_only_access_token)
    state = await user("setup")
    assert set(state) == {"open", "admin", "me", "name", "persons"} and not state["admin"]
    for command, data in (("setup_save", {"persons": ["person.anna"]}), ("set_person", {"person": "person.anna", "on": True})):
        assert await user(command, **data) == "unauthorized"
    client = await hass_client(hass_read_only_access_token)
    assert (await client.get("/api/todo_app/export/person.anna")).status == 403


class PersonData:
    """How the person integration keeps its data since Home Assistant 2026.11: an object, no tuple. Older versions, with
    which the tests run too, still get theirs by number."""

    def __init__(self, old: tuple) -> None:
        self._old = old
        self.storage_collection = old[1]

    def __getitem__(self, n: int) -> Any:
        return self._old[n]

    def __iter__(self):
        return iter(self._old)


@pytest.mark.parametrize("since_2026_11", [False, True])
async def test_join(hass: HomeAssistant, tmp_path, page, hass_read_only_access_token, hass_admin_user, since_2026_11) -> None:
    """Without a person of their own, everyone gets one; only admins may say which it is."""
    await prepare(hass, tmp_path)
    entry = await fresh(hass)
    data = hass.data["person"]
    people = data[1] if isinstance(data, tuple) else data.storage_collection
    if since_2026_11 and isinstance(data, tuple):
        hass.data["person"] = PersonData(data)
    monika = await people.async_create_item({"name": "Monika", "device_trackers": []})
    await hass.async_block_till_done()
    user = await page(hass_read_only_access_token)
    # The name of the account, whatever the page asks for
    joined = (await user("join", name="Monika", person="person.monika"))["person"]
    assert hass.states.get(joined).attributes["friendly_name"] != "Monika"
    assert attributes(hass)["persons"] == [joined] and attributes(hass)["setup"] == "open"
    assert joined in attributes(hass)["lists"]["persons"]

    admin = await page()
    assert (await admin("setup"))["free"] == [{"id": "person.monika", "name": "Monika"}]
    assert await admin("join", person="person.ben") == "person_missing"  # from YAML, cannot be linked
    assert await admin("join", person="person.monika") == {"person": "person.monika"}
    assert people.data[monika["id"]]["user_id"] == hass_admin_user.id
    assert entry.options["persons"] == sorted([joined, "person.monika"])
    assert await admin("join") == {"person": "person.monika"}


async def test_label_mode(hass: HomeAssistant, tmp_path, page) -> None:
    """Chosen by a label: the pages give and take the label."""
    await prepare(hass, tmp_path)
    entry = await install(hass)
    admin = await page()
    state = await admin("set_person", person="person.gast", on=True)
    assert state["label"] and state["persons"] == ["person.anna", "person.ben", "person.gast"]
    state = await admin("set_person", person="person.ben", on=False)
    assert state["persons"] == ["person.anna", "person.gast"]
    assert "bewohner" not in er.async_get(hass).async_get("person.ben").labels and "persons" not in entry.options


async def test_someone_leaves(hass: HomeAssistant, tmp_path, page, hass_client) -> None:
    """Their tasks stay and come back with them, can be exported, and go only when asked to."""
    pushes = await prepare(hass, tmp_path)
    entry = await install(hass, {"persons": ["person.anna", "person.ben"], "inbox_person": "person.anna"})
    app = entry.runtime_data
    admin = await page()
    await add(hass, "todo.aufgaben_anna", "Steuer; Finanzamt", "⚙ " + json.dumps({"l": "Büro", "d": "2027-01-15", "sub": [["Belege", 1], ["Senden", 0]], "no": "=1+1"}))
    await add(hass, "todo.aufgaben_anna", "⚙ Listen", json.dumps(["Büro"]))
    await add(hass, "todo.aufgaben_ben", "Fenster")
    past = (dt_util.now().replace(second=0, microsecond=0)).strftime("%Y-%m-%dT%H:%M:00")
    await add(hass, "todo.aufgaben_geteilt", "Reifen", "⚙ " + json.dumps({"l": "Haus", "r": past, "rn": 0, "rp": "person.anna", "cp": "person.anna"}))

    client = await hass_client()
    res = await client.get("/api/todo_app/export/person.anna")
    text = (await res.read()).decode()
    assert res.status == 200 and "TodoBear%20Anna.csv" in res.headers["Content-Disposition"] and text.startswith("\ufeff")
    rows = list(csv.reader(io.StringIO(text[1:]), delimiter=";"))
    assert len(rows) == 2 and (await client.get("/api/todo_app/export/person.gast")).status == 404
    assert rows[0][:4] == ["Aufgabe", "Liste", "Status", "Fällig"]
    assert rows[1][:7] == ["Steuer; Finanzamt", "Büro", "Offen", "2027-01-15", "", "[x] Belege\n[ ] Senden", "'=1+1"]

    state = await admin("set_person", person="person.anna", on=False)
    assert state["persons"] == ["person.ben"] and next(p for p in state["people"] if p["id"] == "person.anna")["tasks"] == 1
    assert entry.options == {"persons": ["person.ben"]} and app.inbox_person() == "person.ben"
    assert len(await items(hass, "todo.aufgaben_anna")) == 2
    # No reminder for someone who is gone, also from a shared list
    await app.async_check_reminders()
    await hass.async_block_till_done()
    assert pushes == []
    assert await admin("set_person", person="person.ben", on=False) == "nobody_left"

    state = await admin("set_person", person="person.anna", on=True)
    assert attributes(hass)["lists"]["persons"]["person.anna"] == "todo.aufgaben_anna"
    assert len(await items(hass, "todo.aufgaben_anna")) == 2

    state = await admin("set_person", person="person.anna", on=False, delete=True)
    assert next(p for p in state["people"] if p["id"] == "person.anna")["tasks"] == 0
    assert await items(hass, "todo.aufgaben_anna") == []
    assert [i["summary"] for i in await items(hass, "todo.aufgaben_ben")] == ["Fenster"]
    assert "Reifen" in [i["summary"] for i in await items(hass, "todo.aufgaben_geteilt")]


async def test_delete_needs_the_list(hass: HomeAssistant, tmp_path, page) -> None:
    """If the list is not loaded, nothing happens at all: nobody should think the tasks are gone."""
    await prepare(hass, tmp_path)
    entry = await install(hass, {"persons": ["person.anna", "person.ben"]})
    hass.states.async_set("todo.aufgaben_ben", "unavailable")
    admin = await page()
    assert await admin("set_person", person="person.ben", on=False, delete=True) == "list_unavailable"
    assert entry.options["persons"] == ["person.anna", "person.ben"]


async def test_voice_lists(hass: HomeAssistant, tmp_path, page) -> None:
    """Found lists are shown and emptied only once someone switches them on."""
    await prepare(hass, tmp_path)
    reg = er.async_get(hass)
    alexa = MockConfigEntry(domain="alexa_devices")
    alexa.add_to_hass(hass)
    reg.async_get_or_create("todo", "alexa_devices", "shop", suggested_object_id="alexa_shop", translation_key="shop", config_entry=alexa)
    reg.async_get_or_create("todo", "alexa_devices", "todo", suggested_object_id="alexa_todo", translation_key="todo", config_entry=alexa)
    entry = await install(hass, {"persons": ["person.anna", "person.ben"]})
    await local_list(hass, "Fremd")
    admin = await page()
    voice = (await admin("setup"))["voice"]
    assert voice["alexa_devices"]["set_up"] and not voice["google_tasks"]["set_up"]
    assert [(x["id"], x["kind"], x["on"]) for x in voice["alexa_devices"]["lists"]] == [("todo.alexa_shop", "inbox_shopping_lists", False), ("todo.alexa_todo", "inbox_tasks_lists", False)]
    state = await admin("setup_save", inbox_shopping_lists=["todo.alexa_shop", "todo.fremd"], inbox_tasks_lists=[], inbox_person="person.ben")
    assert entry.options == {"persons": ["person.anna", "person.ben"], "inbox_shopping_lists": ["todo.alexa_shop"], "inbox_person": "person.ben"}
    assert [x["on"] for x in state["voice"]["alexa_devices"]["lists"]] == [True, False] and state["inbox_person"] == "person.ben"
    assert attributes(hass)["inbox"] is True and "todo.alexa_shop" in entry.runtime_data._watched


async def test_alexa_found_later_and_sign_in_expired(hass: HomeAssistant, tmp_path, page) -> None:
    """Alexa Devices may come before or after TodoBear; an expired sign-in is continued in the dialog Home Assistant opened."""
    await prepare(hass, tmp_path)
    await install(hass, {"persons": ["person.anna"]})
    admin = await page()
    alexa = (await admin("setup"))["voice"]["alexa_devices"]
    assert not alexa["set_up"] and alexa["lists"] == [] and alexa["renew"] is None
    assert alexa["possible"] is (AwesomeVersion(HA_VERSION) >= "2026.7")

    entry = MockConfigEntry(domain="alexa_devices", title="anna@example.com")
    entry.add_to_hass(hass)
    reg = er.async_get(hass)
    for key in ("shop", "todo", None):
        reg.async_get_or_create("todo", "alexa_devices", str(key), translation_key=key, original_name="Camping", config_entry=entry)
    alexa = (await admin("setup"))["voice"]["alexa_devices"]
    assert alexa["set_up"] and [(x["main"], x["on"]) for x in alexa["lists"]] == [(True, False), (True, False), (False, False)]

    class Flow(ConfigFlow):
        async def async_step_reauth(self, _data: Any) -> ConfigFlowResult:
            return self.async_show_form(step_id="reauth_confirm")

        async def async_step_reauth_confirm(self, _data: Any = None) -> ConfigFlowResult:
            return self.async_abort(reason="reauth_successful")

    mock_integration(hass, MockModule("alexa_devices"))
    mock_platform(hass, "alexa_devices.config_flow", None)
    with mock_config_flow("alexa_devices", Flow):
        flow = await entry.start_reauth_flow(hass)
        assert (await admin("setup"))["voice"]["alexa_devices"]["renew"] == {"flow": flow["flow_id"], "account": "anna@example.com"}
        await hass.config_entries.flow.async_configure(flow["flow_id"], {})
        assert (await admin("setup"))["voice"]["alexa_devices"]["renew"] is None


async def test_profile_color(hass: HomeAssistant, tmp_path, page, hass_admin_user, hass_read_only_access_token) -> None:
    """Everyone has a color from the start, chooses their own, and nobody else changes color because of that."""
    await prepare(hass, tmp_path)
    entry = await fresh(hass)
    app = entry.runtime_data
    admin = await page()
    await admin("setup_save", persons=["person.anna", "person.ben"])
    assert attributes(hass)["colors"] == {"person.anna": "pink", "person.ben": "green"}
    anna = hass.states.get("person.anna")
    hass.states.async_set("person.anna", anna.state, {**anna.attributes, "user_id": hass_admin_user.id})
    state = await admin("set_color", color="green")
    assert state["me"] == "person.anna" and attributes(hass)["colors"] == {"person.anna": "green", "person.ben": "green"}
    # Someone new gets a free one
    await admin("set_person", person="person.gast", on=True)
    assert attributes(hass)["colors"]["person.gast"] == "pink"
    assert app.data["colors"] == attributes(hass)["colors"]
    assert await admin("set_color", color="#ff0000") == "invalid_format"
    # Whoever does not take part has no profile
    assert await (await page(hass_read_only_access_token))("set_color", color="red") == "cannot_share"
    assert attributes(hass)["colors"]["person.anna"] == "green"
