"""The rules of the bears of the month (bears.py), which the cards follow as well."""

from __future__ import annotations

from custom_components.todo_app import bears


def person(pid: str, done: list[tuple[str, float | None]] = (), shop: list[str] = ()) -> dict:
    return {"id": pid, "name": pid.title(), "done": [[d, 12, h, 0, ""] for d, h in done], "shop": list(shop)}


def test_titles_ties_and_too_few_for_speed() -> None:
    a = person("anna", [("2026-11-03", 2.0)] * 4 + [("2026-12-01", 1.0)], ["2026-11-05"] * 3)
    b = person("ben", [("2026-11-04", 30.0)] * 4, ["2026-11-06"] * 3)
    won = bears.titles([a, b], "2026-11", "de")
    assert won["busy"] == (["anna", "ben"], 4) and won["shop"] == (["anna", "ben"], 3)
    assert won["speed"] is None  # nobody has 5 tasks done in November
    title, text = bears.message(won, {"anna": "Anna", "ben": "Ben"}, "2026-11", "de")
    assert title == "Die Bären des Novembers"
    assert text == "🏆 Fleißbär: Anna und Ben, je 4 Aufgaben\n🛒 Einkaufsbär: Anna und Ben, je 3 Einkäufe\n⚡ Speed-Bär: noch frei"


def test_speed_median_and_equal_as_shown() -> None:
    a = person("anna", [("2027-02-01", h) for h in (1.0, 2.0, 3.0, 50.0, 60.0)])
    b = person("ben", [("2027-02-02", h) for h in (2.6, 2.8, 3.2, 3.4, None, 70.0)])
    c = person("cleo", [("2027-02-03", h) for h in (0.2,) * 5])
    won = bears.titles([a, b], "2027-02", "en")
    # Anna's median 3 h, Ben's 3.2 h: both show "3 h", so they share it
    assert won["speed"][0] == ["anna", "ben"]
    title, text = bears.message(bears.titles([a, b, c], "2027-02", "en"), {"ben": "Ben", "cleo": "Cleo"}, "2027-02", "en")
    assert title == "Bears of February"
    assert text.splitlines() == ["🏆 Busy Bear: Ben, 6 tasks", "🛒 Shopping Bear: still open", "⚡ Speedy Bear: Cleo, typically 12 min"]


def test_duration_like_the_cards() -> None:
    assert [bears.duration(h, "de") for h in (0.01, 0.5, 1.4, 23.4, 24, 36, 239, 300)] == [
        "1 Min.", "30 Min.", "1 Std.", "23 Std.", "1 Tag", "1,5 Tage", "10 Tage", "13 Tage"]
    assert bears.duration(36, "en") == "1.5 days"


def test_empty_month() -> None:
    won = bears.titles([person("anna"), person("ben")], "2026-10")
    assert won == {"busy": None, "shop": None, "speed": None}
