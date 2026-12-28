"""Parser tests. The German cases are reference results rendered by the original Jinja templates."""

from __future__ import annotations

from datetime import date
import json
from pathlib import Path

import pytest

from custom_components.todo_app.lexicon import default_stores, list_shown
from custom_components.todo_app.parser import (
    default_store,
    department,
    display,
    note_text,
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
    assert department("Hafermilch", "de") == "Milchprodukte"
    for name, dept in (("Allioli", "Frische Theke"), ("Räucherlachs", "Frische Theke"), ("Pizzateig", "Frische Theke"), ("Kartoffelsalat", "Frische Theke"),
                       ("Fischstäbchen", "Tiefkühl"), ("Thunfisch", "Trockenware"), ("Olivenöl", "Trockenware"), ("Salami", "Fleisch & Wurst")):
        assert department(name, "de") == dept, name
    assert [department(n, "en") for n in ("Hummus", "Salmon", "Eggs")] == ["Deli Counter", "Meat & Fish", "Dairy & Eggs"]


def test_english_shopping():
    stores = default_stores("en")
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


@pytest.mark.parametrize(("text", "language", "item"), [
    ("Kaufe Milch", "de", "Milch"), ("Kauf bitte noch Milch ein", "de", "Milch"), ("Einkaufen: Milch", "de", "Milch"), ("Milch zu kaufen.", "de", "Milch"),
    ("Setze Milch auf die Einkaufsliste", "de", "Milch"), ("Milch holen", "de", "Milch"), ("Hol Hafermilch und Eier", "de", "Hafermilch und Eier"),
    ("2 Liter Milch holen", "de", "2 Liter Milch"), ("Milch bei Rewe holen", "de", "Milch bei Rewe"), ("Getränke holen", "de", "Getränke"),
    ("Milch für Anna holen", "de", "Milch für Anna"), ("Fischfutter holen", "de", "Fischfutter"),
    ("get some milk and eggs", "en", "milk and eggs"), ("pick up strawberries", "en", "strawberries"), ("Shopping: milk", "en", "milk"),
])
def test_more_ways_to_say_it(text, language, item):
    stores = default_stores(language, "DE")
    assert shopping_from_task(text, language, stores, {"Anna": "person.anna"}, {"fischfutter": "Haushalt"}) == item


@pytest.mark.parametrize(("text", "language"), [
    *((t, "de") for t in (
        "Kinder von der Schule holen", "Kinder holen", "Kinder und Milch holen", "Paket abholen", "Paket holen", "Reisepass holen", "Kuchen von Oma holen",
        "Anna vom Bahnhof holen", "Auto aus der Werkstatt holen", "Ausweis holen", "Krawatte holen", "Hol Oma ab", "Angebot einholen", "Fischfutter holen",
        "Einkaufsliste schreiben", "Einkaufen gehen", "Kauf der Wohnung besprechen", "Kaufvertrag unterschreiben")),
    *((t, "en") for t in ("pick up the kids", "pick up laundry", "pick up Anna from school", "get a haircut", "get bus tickets", "make a shopping list")),
])
def test_stays_a_task(text, language):
    assert shopping_from_task(text, language, default_stores(language, "DE"), {"Anna": "person.anna"}, {}) == ""


def test_meta_roundtrip_and_display():
    m = {"n": "Äpfel", "q": "2 kg", "l": "Aldi/Netto", "p": "", "a": "Obst & Gemüse", "u": 0}
    d = write_meta(m)
    assert d.startswith('⚙ {"n":"Äpfel"')
    assert read_meta(d) == m
    assert read_meta("quelle:alexa") is None
    assert read_meta("⚙ kaputt") == {}
    assert display(m) == "Äpfel · 2 kg · Aldi/Netto"
    assert display({"n": "Milch", "q": "", "l": "Rewe/Edeka"}) == "Milch · Rewe/Edeka"


def test_default_stores_by_country():
    """Stores follow the country, department names the language; unknown countries get the language defaults."""
    de = default_stores("de", "DE")
    assert [s["n"] for s in de] == ["Rewe/Edeka", "Aldi/Netto", "dm/Rossmann", "Baumarkt", "Metro", "IKEA"]
    assert default_stores("de", None) == de and default_stores("de", "FR") == de
    en_de = default_stores("en", "DE")
    assert en_de[0]["n"] == "Rewe/Edeka" and en_de[0]["a"][0] == "Fruit & Vegetables"
    es = default_stores("de", "ES")
    assert es[0]["n"] == "Mercadona" and es[0]["a"][0] == "Obst & Gemüse"
    assert default_stores("en", "ES")[0]["a"][0] == "Fruit & Vegetables"
    assert default_stores("en", "GB")[0]["n"] == "Tesco/Sainsbury's"
    assert default_stores("en", "us")[1]["n"] == "Costco"
    assert default_stores("en", "NL")[0]["n"] == "Supermarket"
    for country in ("DE", "AT", "CH", "ES", "GB", "US", None):
        for lang in ("de", "en"):
            for s in default_stores(lang, country):
                assert s["a"][-1] in ("Sonstiges", "Other") and all(w == w.lower() for w in s["w"])


def test_mallorca_store_words():
    """Spanish chains in German: "bei Mercadona" picks the store, the department stays German."""
    stores = default_stores("de", "ES")
    got = parse_item("Milch bei Mercadona", "de", stores, default_store(stores, None))
    assert (got["n"], got["l"], got["a"]) == ("Milch", "Mercadona", "Milchprodukte")
    got = parse_item("Schrauben", "de", stores, default_store(stores, None))
    assert got["l"] == "Bricolaje"


@pytest.mark.parametrize(
    ("note", "text"),
    [
        ("", ""),
        ("Ordner im Büro", "Ordner im Büro"),
        ("**Abgabe Freitag** an *alle*", "Abgabe Freitag an alle"),
        ("***beides*** ++unter++ ~~durch~~", "beides unter durch"),
        ("- [x] erledigt\n- [ ] offen\n- Punkt\n1. eins", "☑ erledigt\n☐ offen\n• Punkt\n1. eins"),
        ("Siehe [Wiki](https://de.wikipedia.org/wiki/Bär_(Begriff)) und www.heise.de", "Siehe Wiki und www.heise.de"),
        ("5 \\* 3 = 15 und 2 * 4", "5 * 3 = 15 und 2 * 4"),
        ("C\\+\\+ und 1\\. FC", "C++ und 1. FC"),
    ],
)
def test_note_text(note, text):
    assert note_text(note) == text



def test_first_list_shown_in_the_language():
    assert [list_shown("Aufgaben", x) for x in ("de", "de-AT", "en", "fr")] == ["Aufgaben", "Aufgaben", "Tasks", "Tasks"]
    assert [list_shown("Ohne Liste", x) for x in ("de", "en")] == ["Ohne Liste", "No list"]
    assert list_shown("Garten", "en") == "Garten"


@pytest.mark.parametrize(("text", "language", "title", "target", "due"), [
    ("Ben anrufen", "de", "Ben anrufen", "", ""),
    ("Ben morgen anrufen", "de", "Ben anrufen", "", "2026-12-19"),
    ("Ben: anrufen", "de", "Anrufen", "person.ben", ""),
    ("Ben Reifen wechseln", "de", "Reifen wechseln", "person.ben", ""),
    ("heute Abend Müll rausbringen", "de", "Heute Abend Müll rausbringen", "", "2026-12-18"),
    ("jeden Montag Müll", "de", "Jeden Montag Müll", "", "2026-12-21"),
    ("Montag und Dienstag Sport", "de", "Montag und Dienstag Sport", "", "2026-12-21"),
    ("Steuer vor Freitag", "de", "Steuer vor Freitag", "", "2026-12-25"),
    ("morgen", "de", "Morgen", "", ""),
    ("Ben", "de", "Ben", "", ""),
    ("für Ben", "de", "Für Ben", "", ""),
    ("take out trash every monday", "en", "Take out trash every monday", "", "2026-12-21"),
    ("call mom tomorrow", "en", "Call mom", "", "2026-12-19"),
])
def test_task_titles_stay_whole(text, language, title, target, due) -> None:
    assert parse_task(text, language, [("Ben", "person.ben")], date(2026, 12, 18)) == {"n": title, "target": target, "d": due}


@pytest.mark.parametrize(("text", "language", "name", "quantity"), [
    ("Rewe", "de", "Rewe", ""), ("dringend", "de", "Dringend", ""), ("für Anna", "de", "Für Anna", ""),
    ("3,5 % Milch", "de", "3,5 % Milch", ""), ("3,5% Milch", "de", "3,5% Milch", ""), ("ein paar Äpfel", "de", "Äpfel", ""),
    ("ein Dutzend Eier", "de", "Eier", "12×"), ("a dozen eggs", "en", "Eggs", "12×"), ("urgent", "en", "Urgent", ""),
])
def test_item_always_has_a_name(text, language, name, quantity) -> None:
    d = parse_item(text, language, [{"n": "Supermarkt", "w": ["rewe"], "a": []}], "Supermarkt", {"Anna": "person.anna"})
    assert (d["n"], d["q"], d["l"], d["p"], d["u"]) == (name, quantity, "Supermarkt", "", 0)


@pytest.mark.parametrize(("text", "language", "name", "quantity", "department"), [
    ("2 Kilo Kartoffeln", "de", "Kartoffeln", "2 Kilo", "Obst & Gemüse"), ("1/2 kg Hack", "de", "Hack", "0,5 kg", "Fleisch & Wurst"),
    ("1 1/2 kg Mehl", "de", "Mehl", "1,5 kg", "Trockenware"), ("Bier 2 Kästen", "de", "Bier", "2 Kästen", "Getränke"),
    ("Orangensaft", "de", "Orangensaft", "", "Getränke"), ("Paradeiser", "de", "Paradeiser", "", "Obst & Gemüse"),
    ("Windeln", "de", "Windeln", "", "Drogerie"), ("Hundefutter", "de", "Hundefutter", "", "Haushalt"), ("2 Kopfhörer", "de", "Kopfhörer", "2×", "Sonstiges"),
    ("a gallon of milk", "en", "Milk", "1 gallon", "Dairy & Eggs"), ("2 dozen eggs", "en", "Eggs", "2 dozen", "Dairy & Eggs"),
    ("an avocado", "en", "Avocado", "1×", "Fruit & Vegetables"), ("6-pack coke", "en", "Coke", "6 pack", "Drinks"),
    ("orange juice", "en", "Orange juice", "", "Drinks"), ("½ lb ham", "en", "Ham", "0.5 lb", "Meat & Fish"),
])
def test_units_and_words(text, language, name, quantity, department) -> None:
    d = parse_item(text, language, [{"n": "Markt", "w": [], "a": []}], "Markt")
    assert (d["n"], d["q"], d["a"]) == (name, quantity, department)
