"""Shared learning: send this installation's department corrections, fetch what all installations taught.

The service is cloud/worker.js. Only item names (short, letters only) with a department ID, the language, the
country and a random installation ID are sent. Failures never surface: the app keeps working with what it has.
"""

from __future__ import annotations

import logging
import re
import unicodedata
from typing import Any

import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import CLOUD_URL
from .lexicon import DEPARTMENTS, lang_of
from .parser import split_chilled

_LOGGER = logging.getLogger(__name__)

WORD = re.compile(r"^[^\W\d_]+(?:[ '\-][^\W\d_]+){0,2}$")
BATCH = 100
MAX_WORDS = 20000
TIMEOUT = aiohttp.ClientTimeout(total=20)
HEADERS = {"User-Agent": "TodoBear (+https://github.com/milanreen8-stack/todobear)"}


def normalize(word: Any) -> str:
    return " ".join(unicodedata.normalize("NFC", str(word or "")).lower().split())


def valid_word(word: str) -> bool:
    return 2 <= len(word) <= 30 and bool(WORD.match(word))


def dept_id(name: str, language: str | None) -> str | None:
    """Department ID of a department name in the app's language; None for departments of the user's own making."""
    lang = lang_of(language)
    return next((i for i, names in DEPARTMENTS.items() if names[lang] == name), None)


def dept_name(dept: str, language: str | None) -> str | None:
    names = DEPARTMENTS.get(dept)
    return names[lang_of(language)] if names else None


def shareable(word: Any, department: str, language: str | None) -> tuple[str, str] | None:
    """(word, department ID) if this correction may be shared, else None."""
    w, d = normalize(word), dept_id(department, language)
    return (w, d) if d and valid_word(w) else None


def split_shared(words: dict[str, str], language: str | None) -> dict[str, str]:
    """Until 0.31 "chilled" stood for the whole fridge, and most votes are from then: what the dictionary knows to be
    from the deli counter goes there."""
    return {w: split_chilled(w, language or "en") if d == "chilled" else d for w, d in words.items()}


def region(hass: HomeAssistant) -> tuple[str, str]:
    """Language (two letters, as Home Assistant is set) and country of this installation."""
    lang = (hass.config.language or "en").split("-")[0].lower()[:2]
    country = (hass.config.country or "").upper()
    return (lang if re.fullmatch(r"[a-z]{2}", lang) else "en"), (country if re.fullmatch(r"[A-Z]{2}", country) else "")


async def async_exchange(
    hass: HomeAssistant, install_id: str, outbox: dict[str, str]
) -> tuple[dict[str, str], dict[str, str] | None]:
    """Send the outbox, then fetch the shared words. Returns (words handed over, shared words or None on failure)."""
    session = async_get_clientsession(hass)
    lang, country = region(hass)
    handed: dict[str, str] = {}
    items = list(outbox.items())
    for start in range(0, len(items), BATCH):
        chunk = items[start : start + BATCH]
        body = {"id": install_id, "lang": lang, "country": country, "items": [{"w": w, "a": a} for w, a in chunk]}
        try:
            async with session.post(f"{CLOUD_URL}/v1/contribute", json=body, timeout=TIMEOUT, headers=HEADERS) as res:
                if res.status == 429 or res.status >= 500:
                    break
                # Accepted, or refused for good (4xx): either way these words are done with
                handed.update(chunk)
        except (aiohttp.ClientError, TimeoutError):
            _LOGGER.debug("Shared learning: could not send", exc_info=True)
            break
    params = {"lang": lang, **({"country": country} if country else {})}
    try:
        async with session.get(f"{CLOUD_URL}/v1/lexicon", params=params, timeout=TIMEOUT, headers=HEADERS) as res:
            if res.status != 200:
                return handed, None
            data = await res.json(content_type=None)
    except (aiohttp.ClientError, TimeoutError, ValueError):
        _LOGGER.debug("Shared learning: could not fetch", exc_info=True)
        return handed, None
    words: dict[str, str] = {}
    for w, d in (data.get("words") or {}).items() if isinstance(data, dict) else ():
        w = normalize(w)
        if isinstance(d, str) and d in DEPARTMENTS and valid_word(w):
            words[w] = d
            if len(words) >= MAX_WORDS:
                break
    return handed, split_shared(words, lang)
