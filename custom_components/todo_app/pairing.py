"""Getting to know another household by an invitation link, and the encryption between the two.

The link carries a mailbox of the service (cloud/sync) and, behind the # where browsers keep it to themselves, a secret
the service never gets. With it the two agree on a lasting key and a new access token. No Home Assistant imports.
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import secrets
from typing import Any

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import ChaCha20Poly1305
from cryptography.hazmat.primitives.hashes import SHA256
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

CODE = re.compile(r"[A-Za-z0-9_-]{43}")
LINK = re.compile(r"/e#([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])")

# Role of the household that invites, and of the one that accepts
INVITER, JOINER = "a", "b"


def other(role: str) -> str:
    return JOINER if role == INVITER else INVITER


def new_token() -> str:
    """Access token for a mailbox; the service only gets its hash."""
    return secrets.token_urlsafe(32)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def new_secret() -> bytes:
    return os.urandom(16)


def link_code(box: str, secret: bytes) -> str:
    """What stands behind the # of an invitation link: the mailbox and the secret."""
    return base64.urlsafe_b64encode(bytes.fromhex(box) + secret).decode().rstrip("=")


def split_link(text: str) -> tuple[str, bytes] | None:
    """(mailbox, secret) of an invitation as people paste it: the link, the whole message or only the last part."""
    found = LINK.findall(text) or ([text.strip()] if CODE.fullmatch(text.strip()) else [])
    if not found:
        return None
    raw = base64.urlsafe_b64decode(found[-1] + "=")
    return raw[:16].hex(), raw[16:]


def _derive(key: bytes, box: str, purpose: str) -> bytes:
    return HKDF(algorithm=SHA256(), length=32, salt=box.encode(), info=f"todobear household {purpose}".encode()).derive(key)


def link_token(secret: bytes) -> str:
    """Access token of whoever has the link, until the two are connected."""
    return _derive(secret, "", "link token").hex()


def link_key(box: str, secret: bytes) -> str:
    """Key for the first messages, known to whoever has the link."""
    return _derive(secret, box, "link").hex()


class Exchange:
    """Agreeing on the lasting key. It does not follow from the link, so that finding the link later opens nothing."""

    def __init__(self, box: str, secret: bytes) -> None:
        self._box, self._secret = box, secret
        self._own = X25519PrivateKey.generate()
        self.public = self._own.public_key().public_bytes_raw().hex()

    def key(self, public: Any) -> str | None:
        """The key with the household this public key came from (sealed with the link's key), None if it is none."""
        try:
            shared = self._own.exchange(X25519PublicKey.from_public_bytes(bytes.fromhex(public)))
        except (ValueError, TypeError):
            return None
        return _derive(shared + self._secret, self._box, "key").hex()


class Cipher:
    """Seals messages to the other household and opens those from it. Each direction has a key of its own."""

    def __init__(self, role: str, box: str, key: str) -> None:
        raw = bytes.fromhex(key)
        self._out = ChaCha20Poly1305(_derive(raw, box, f"from {role}"))
        self._in = ChaCha20Poly1305(_derive(raw, box, f"from {other(role)}"))

    def seal(self, data: dict[str, Any]) -> str:
        nonce = os.urandom(12)
        return base64.b64encode(nonce + self._out.encrypt(nonce, json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode(), None)).decode()

    def open(self, text: Any) -> dict[str, Any] | None:
        """Content of a message, None if it is not from the other household."""
        try:
            raw = base64.b64decode(text, validate=True)
            plain = self._in.decrypt(raw[:12], raw[12:], None).decode()
            data = json.loads(plain)
            if "\\u" in plain:
                # Half a character (a lone surrogate): Home Assistant could not store it, nor anything else in that file
                json.dumps(data, ensure_ascii=False).encode()
        except (InvalidTag, ValueError, TypeError, RecursionError):
            return None
        return data if isinstance(data, dict) else None

