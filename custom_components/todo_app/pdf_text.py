"""Prints the text of a PDF. files.py runs this file as a program of its own: reading a damaged or hostile PDF can take
endless time and memory, and here that ends with this process and not with Home Assistant.

Exit codes: 0 text (maybe empty, as in a scan) on stdout, 3 pypdf is missing, anything else: not readable."""

import re
import sys

MAX_TEXT = 1_000_000  # characters, some 400 full pages
MAX_MEMORY = 1024 * 1024 * 1024
MAX_SECONDS = 60


def main(path: str) -> int:
    try:
        import os
        import resource

        os.nice(10)
        resource.setrlimit(resource.RLIMIT_CPU, (MAX_SECONDS, MAX_SECONDS))
        resource.setrlimit(resource.RLIMIT_AS, (MAX_MEMORY, MAX_MEMORY))
    except (ImportError, OSError, ValueError):
        pass
    try:
        from pypdf import PdfReader
    except ImportError:
        return 3
    parts: list[str] = []
    size = 0
    for page in PdfReader(path).pages:
        try:
            text = page.extract_text() or ""
        except Exception:  # noqa: BLE001 - one broken page, the others may be fine
            continue
        # A word split at the end of a line is one word for the search
        text = re.sub(r"\s+", " ", re.sub(r"(?<=\w)[-\u00ad]\n(?=[a-zß-ÿ])", "", text)).strip()
        parts.append(text)
        size += len(text) + 1
        if size > MAX_TEXT:
            break
    sys.stdout.buffer.write(" ".join(parts)[:MAX_TEXT].encode("utf-8", "replace"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
