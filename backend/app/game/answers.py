"""Answer shapes. A malformed answer is an input error, not a puzzle attempt."""

import re
from typing import Any


def _pin(answer: str, puzzle: dict[str, Any]) -> str | None:
    return answer if re.fullmatch(r"[0-9]+", answer) and len(answer) == len(puzzle["answer"]) else None


def _words(answer: str) -> list[str] | None:
    """Uppercase hyphen-separated words. ASCII is checked first: some other letters uppercase to ASCII."""
    parts = [part.strip(" ") for part in answer.split("-")]
    return [part.upper() for part in parts] if all(re.fullmatch(r"[A-Za-z]+", part) for part in parts) else None


def _relays(answer: str, puzzle: dict[str, Any]) -> str | None:
    letters = _words(answer)
    return "-".join(letters) if letters and sorted(letters) == sorted(puzzle["options"]) else None


def _keywords(answer: str, puzzle: dict[str, Any]) -> str | None:
    words = _words(answer)
    return "-".join(words) if words and len(words) == len(puzzle["answer"].split("-")) else None


_NORMALIZERS = {"four_digit_pin": _pin, "relay_sequence": _relays, "keyword_triplet": _keywords}


def normalize(answer: str, puzzle: dict[str, Any]) -> str | None:
    """Return the canonical form of a well-formed answer, or ``None``."""
    return _NORMALIZERS[puzzle["input_kind"]](answer, puzzle)
