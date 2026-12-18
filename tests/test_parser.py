"""Parser tests. The German cases are reference results rendered by the original Jinja templates."""

from __future__ import annotations

from datetime import date
import json
from pathlib import Path

import pytest

from custom_components.todo_app.lexicon import lex
from custom_components.todo_app.parser import (
    default_store,
    department,
    display,
    parse_item,
    parse_task,
    read_meta,
    shopping_from_task,
    write_meta,
)

FIX = Path(__file__).parent / "fixtures"
SHOP = json.loads((FIX / "shopping_de.json").read_text())
TASKS = json.loads((FIX / "tasks_de.json").read_text())


@pytest.mark.parametrize("case", SHOP["cases"], ids=[c["text"] for c in SHOP["cases"]])
def test_shopping_matches_jinja(case):
    got = parse_item(case["text"], "de", SHOP["stores"], SHOP["standard"], SHOP["persons"], {})
    assert got == case["expected"]


@pytest.mark.parametrize("case", TASKS["cases"], ids=[c[0] for c in TASKS["cases"]])
def test_tasks_match_jinja(case):
    persons = [tuple(p) for p in TASKS["persons"]]
    assert parse_task(case[0], "de", persons, date.fromisoformat(TASKS["today"])) == case[1]


def test_learned_department_wins():
    assert department("Hafermilch", "de", {"hafermilch": "Getränke"}) == "Getränke"
    assert department("Hafermilch", "de") == "Kühlregal"


def test_english_shopping():
    stores = lex("en")["stores"]
    std = default_store(stores, None)
    assert parse_item("2 bottles of water at Lidl urgent", "en", stores, std) == {
        "n": "Water", "q": "2 bottles", "l": "Supermarket", "p": "", "a": "Drinks", "u": 1}
    assert parse_item("three bananas for Anna", "en", stores, std, {"anna": "person.anna"}) == {
        "n": "Bananas", "q": "3×", "l": "Supermarket", "p": "person.anna", "a": "Fruit & Vegetables", "u": 0}
    assert parse_item("screws", "en", stores, std)["l"] == "Hardware store"
    assert parse_item("toothpaste", "en", stores, std)["l"] == "Supermarket"
    assert parse_item("something odd", "en", stores, std)["a"] == "Other"


def test_english_tasks():
    persons = [("Anna", "person.anna"), ("Ben", "person.ben")]
    today = date(2026, 12, 18)
    assert parse_task("Anna's dentist appointment tomorrow", "en", persons, today) == {
        "n": "Dentist appointment", "target": "person.anna", "d": "2026-12-19"}
    assert parse_task("clean windows for us by Saturday", "en", persons, today) == {
        "n": "Clean windows", "target": "shared", "d": "2026-12-19"}
    assert parse_task("Ben: call bank", "en", persons, today)["target"] == "person.ben"


def test_shopping_from_task():
    assert shopping_from_task("Milch kaufen", "de") == "Milch"
    assert shopping_from_task("Batterien besorgen", "de") == "Batterien"
    assert shopping_from_task("Eier auf die Einkaufsliste setzen", "de") == "Eier"
    assert shopping_from_task("Müll rausbringen", "de") == ""
    assert shopping_from_task("buy milk", "en") == "milk"
    assert shopping_from_task("add eggs to my shopping list", "en") == "eggs"
    assert shopping_from_task("call mum", "en") == ""


def test_meta_roundtrip_and_display():
    m = {"n": "Äpfel", "q": "2 kg", "l": "Aldi/Netto", "p": "", "a": "Obst & Gemüse", "u": 0}
    d = write_meta(m)
    assert d.startswith('⚙ {"n":"Äpfel"')
    assert read_meta(d) == m
    assert read_meta("quelle:alexa") is None
    assert read_meta("⚙ kaputt") == {}
    assert display(m) == "Äpfel · 2 kg · Aldi/Netto"
    assert display({"n": "Milch", "q": "", "l": "Rewe/Edeka"}) == "Milch · Rewe/Edeka"
