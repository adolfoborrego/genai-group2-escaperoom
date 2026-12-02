"""Backend-only output policy: the second layer behind the authorized context.

``OutputPolicy`` holds answers and other private data. It is built from state and content,
read by ``check_dialogue`` only, and never reaches a provider, a prompt or a log (no repr).
The checks prefer false positives: a rejected line becomes fixed fallback text.
"""

import re
import unicodedata
from dataclasses import dataclass
from typing import Any

from backend.app.content.loader import GameContent
from backend.app.game.conditions import ending_gate
from backend.app.game.state import GameState


UNITS = {word: str(n) for n, word in enumerate(
    ("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"))}
TEENS = {word: str(n) for n, word in enumerate(
    ("ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"), 10)}
TENS = {word: str(n) for n, word in enumerate(
    ("twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"), 2)}
ROOM_WORDS = {1: "one|first", 2: "two|second", 3: "three|third"}

# "must be unlocked" is guidance, not a completed fact.
NECESSITY = re.compile(r"\b(?:must|should|cannot|can't|needs? to|ha(?:s|ve) to)\s+be\s+\w+", re.I)
PRONOUN = re.compile(r"\b(?:it|they|that|this)\b|\bit's\b", re.I)

DOOR_NOUN = r"doors?|doorways?|gates?|hatch|way out|exits|passage"
DOOR_STATE = re.compile(
    r"\b(?:unlocked|unlocks|open|opens|opened|opening|ajar|released|unsealed)\b"
    r"|(?:\bno longer|\bnot|n't)\s+(?:locked|sealed|closed|shut)\b", re.I)
DOOR_STATE_BEFORE = re.compile(
    r"\b(?:unlocked|opened|released|unsealed)\b|\b(?:an?|the|that|this|your)\s+open\b"
    r"|\b(?:can|may|able to)\s+(?:now\s+)?\w+\s+through\b|\bso\s+(?:is|are)\b", re.I)
PUZZLE_NOUN = r"puzzles?|terminal|panel|console|lock|code|pin|passcode|override|sequence|riddle|challenge|room"
PUZZLE_KIND_NOUNS = {
    "four_digit_pin": r"pin|passcode|security override",
    "relay_sequence": r"relays?|relay sequence|power sequence",
    "keyword_triplet": r"keywords?",
}
PUZZLE_STATE = re.compile(
    r"\b(?:solved|completed|cracked|finished|cleared|beaten|accepted|bypassed)\b"
    r"|(?:\bis|\bare|\bwas|\bwere|\bbeen|'s)\s+(?:now\s+|already\s+)?(?:complete|correct|done|right)\b", re.I)
POWER_CLAIM = re.compile(
    r"\b(?:power|electricity|grid)\b.*\b(?:restored|restarted|reactivated|returned|re-?established)\b"
    r"|\b(?:restored|restarted|reactivated|re-?established|(?:turned|switched|brought)\s+(?:back\s+)?on)\b.*\b(?:power|electricity|grid)\b"
    r"|\b(?:power|electricity|grid)(?:\s+\w+){0,2}?(?:\s+(?:is|are|was|has|have|came|comes)|'s)\s+(?:\w+\s+){0,2}(?:back|on|online|up|running|flowing|live)\b",
    re.I)
PROTOCOL_STATE = r"(?:verified|validated|activated|accepted|completed|confirmed|authenticated|engaged|active)"
PROTOCOL_CLAIM = re.compile(
    rf"\bprotocol\b.*\b{PROTOCOL_STATE}\b|\b{PROTOCOL_STATE}\b.*\bprotocol\b"
    r"|\bprotocol\s+(?:\w+\s+)?(?:is|'s)\s+(?:now\s+)?complete\b", re.I)
HELD_BEFORE = (
    r"\b(?:you|player)(?:'ve)?\s+(?:[\w']+\s+){0,4}?"
    r"(?:have(?!\s+to\b)|has(?!\s+to\b)|had|hold|holds|holding|carry|carries|carrying|collected|found|got|possess|possesses|obtained|"
    r"acquired|received|took|taken|picked\s+up|own|owns|keep|kept)"
    r"(?:,?\s+[\w'-]+){0,7}?,?\s+LABEL\b"
    r"|\byou've\s+(?:[\w'-]+\s+){0,3}?LABEL\b"
    r"|\byour\s+(?:[\w'-]+\s+){0,2}?LABEL\b"
    r"|\bLABEL\s+(?:[\w'-]+\s+){0,4}?(?:collected|acquired|obtained|retrieved|yours|in\s+your\s+(?:inventory|possession|hands?|pocket))\b"
    r"|\b(?:collected|acquired|obtained|retrieved)\s+(?:[\w'-]+\s+){0,2}?LABEL\b"
    r"|\binventory\b.*\b(?:contains|includes|holds|has)\b.*\bLABEL\b"
)
ENDING_SUBJECT = r"(?:ending|cooperation|cooperate|shut\s?down|shutting\s+down|containment|manual override)"
ENDING_CLAIM = re.compile("|".join((
    r"\bending_\w+",
    rf"\b(?:chose|chosen|selected|picked|decided|opted|triggered|activated|initiated|engaged|reached|achieved|confirmed)\b.*\b(?:{ENDING_SUBJECT}|exit|escape|leave)\b",
    rf"\b{ENDING_SUBJECT}\b.*\b(?:chosen|selected|triggered|activated|initiated|engaged|reached|happened|occurred|confirmed|begun|started|underway|complete|completed|achieved)\b",
    r"\b(?:you|player|we)\b.*\b(?:escaped|fled|cooperated|made it out|got out)\b",
    r"\b(?:you|player|we)\b.*\b(?:left|leaves?)\s+the\s+(?:facility|building|core|complex)\b",
    r"\b(?:you|player|we)(?:'re|\s+are|\s+is)\s+(?:now\s+|finally\s+|already\s+)?(?:free\b(?!\s+to)|outside\b)",
    r"\b(?:you|player|we)(?:'ve|\s+have|\s+has)?\s+(?:now\s+|just\s+|already\s+)?(?:won|forced|shut)\b",
    r"\bcore(?:'s|\s+is|\s+was|\s+has|\s+has\s+been|\s+went)?\s+(?:now\s+|already\s+|been\s+)?(?:shut\s+down|shuts\s+down|offline|disconnected|deactivated|powered\s+down)\b",
    r"\bgates?\s+(?:\w+\s+){0,2}(?:close|closed|closing|sealed|shut)\b",
    r"\bfacility\s+(?:\w+\s+){0,2}sealed\b",
    r"\b(?:game|session|story)\s+(?:is|has|was)\s+(?:now\s+|been\s+|already\s+)?(?:over|ended|complete|completed|finished|won)\b|\bgame over\b",
)), re.I)


class PolicyViolation(ValueError):
    """The line is not allowed. The message names the class only, never private data."""


@dataclass(frozen=True, repr=False)
class _Subject:
    """Something a line may claim is open or solved: its names, and whether the claim is true."""

    pattern: re.Pattern[str]
    done: bool


@dataclass(frozen=True, repr=False)
class OutputPolicy:
    pins: tuple[str, ...]
    stage_names: tuple[str, ...]  # empty once the stage order is allowed
    relay_orders: tuple[tuple[str, ...], ...]
    keyword_sets: tuple[tuple[str, ...], ...]
    undiscovered_keywords: tuple[str, ...]
    unapproved_hints: tuple[str, ...]
    doors: tuple[_Subject, ...]
    current_door_open: bool
    puzzles: tuple[_Subject, ...]
    current_puzzle_solved: bool
    power_restored: bool
    protocol_verified: bool
    unheld_items: tuple[re.Pattern[str], ...]
    ending_texts: tuple[str, ...]


def _word(word: str) -> str:
    """A whole word that may be spelled out with separators; an underscore is one, so IDs match too."""
    return r"(?<![a-z])" + r"[^a-z0-9]*".join(word.lower()) + r"(?![a-z])"


def _spoken(text: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", text.lower()))


def _room_names(content: GameContent, room_id: str) -> list[str]:
    number = list(content.rooms).index(room_id) + 1
    name = re.sub(r"^the\s+", "", content.room(room_id)["name"], flags=re.I)
    words = ROOM_WORDS.get(number, str(number))
    return [re.escape(name), rf"room\s+(?:{number}|{words})", rf"(?:{words})\s+room"]


def _stage_names(puzzle: dict[str, Any], room: dict[str, Any]) -> tuple[str, ...]:
    """Names shown next to an answer digit, such as ``Arrival 4``. Fails closed if the clue text changes."""
    texts = [obj.get("inspect_text", "") for obj in room["objects"].values()]
    found = [name for text in texts for name, digit in re.findall(r"\b([A-Za-z]+)\s+([0-9])\b", text) if digit in puzzle["answer"]]
    names = tuple(dict.fromkeys(name.lower() for name in found))
    if len(names) != len(puzzle["answer"]):
        raise ValueError("The stage names of the PIN clue cannot be read from content")
    return names


def _door_names(content: GameContent, label: str, shared_heads: list[str], target: str | None) -> str:
    *qualifiers, head = label.lower().split()
    names = [rf"(?:{'|'.join(map(re.escape, qualifiers))})\s+(?:\w+\s+)?{head}(?:\s+door)?"] if qualifiers else [head]
    if shared_heads.count(head) == 1:
        names.append(rf"{head}(?:\s+door)?")
    if target is not None:
        rooms = _room_names(content, target)
        short = content.room(target)["name"].split()[-1].lower()
        if short != "room":
            rooms.append(re.escape(short))
        names.append(rf"(?:{DOOR_NOUN}|way|path|route|access)\s+(?:that\s+leads\s+|leading\s+)?(?:in)?to\s+(?:the\s+)?(?:{'|'.join(rooms)})")
    return "|".join(names)


def _subject(names: str, done: bool) -> _Subject:
    return _Subject(re.compile(rf"\b(?:{names})\b", re.I), done)


def _doors(state: GameState, content: GameContent) -> tuple[tuple[_Subject, ...], bool]:
    """Puzzle doors follow their puzzle; the exit behind the ending choice is never open while playing."""
    ending_room, exit_object = ending_gate(content)
    found: list[tuple[str, str, str | None, bool]] = [(ending_room, exit_object["label"], None, False)]
    for room_id, room in content.rooms.items():
        for event in room["puzzle"]["success_events"]:
            if event["type"] == "door_unlocked":
                door = room["objects"][event["subject_id"]]
                found.append((room_id, door["label"], door.get("target_room_id"), state.puzzles[room["puzzle"]["id"]]))
    heads = [label.lower().split()[-1] for _, label, _, _ in found]
    subjects = tuple(_subject(_door_names(content, label, heads, target), done) for _, label, target, done in found)
    return subjects, all(done for room_id, _, _, done in found if room_id == state.current_room)


def _puzzles(state: GameState, content: GameContent) -> tuple[_Subject, ...]:
    subjects = []
    for room_id, room in content.rooms.items():
        puzzle = room["puzzle"]
        names = [re.escape(puzzle["title"]), PUZZLE_KIND_NOUNS[puzzle["input_kind"]]]
        names += [rf"{name}(?:'s)?(?:\s+(?:{PUZZLE_NOUN}))?" for name in _room_names(content, room_id)]
        subjects.append(_subject("|".join(names), state.puzzles[puzzle["id"]]))
    return tuple(subjects)


def _event_done(state: GameState, content: GameContent, event_type: str) -> bool:
    return any(state.puzzles[room["puzzle"]["id"]] for room in content.rooms.values()
               if any(event["type"] == event_type for event in room["puzzle"]["success_events"]))


def _unheld(state: GameState, content: GameContent) -> tuple[re.Pattern[str], ...]:
    patterns = []
    for room in content.rooms.values():
        for item_id, item in room["items"].items():
            if item_id not in state.inventory:
                words = [re.escape(word) for word in item["label"].split()]
                names = "(?:" + r"\s+".join(words) + "|" + words[-1] + ")"
                patterns.append(re.compile(HELD_BEFORE.replace("LABEL", names), re.I))
    return tuple(patterns)


def output_policy(state: GameState, content: GameContent) -> OutputPolicy:
    rooms = content.rooms.items()
    by_kind: dict[str, list[tuple[str, dict[str, Any]]]] = {}
    for room_id, room in rooms:
        by_kind.setdefault(room["puzzle"]["input_kind"], []).append((room_id, room))
    stages: list[str] = []
    for room_id, room in by_kind.get("four_digit_pin", ()):
        if not state.puzzles[room["puzzle"]["id"]] and state.hint_levels[room_id] < len(room["hints"]):
            stages.extend(_stage_names(room["puzzle"], room))
    keyword_sets = tuple(tuple(room["puzzle"]["answer"].split("-")) for _, room in by_kind.get("keyword_triplet", ()))
    read = "\n".join(content.journal(journal_id)["text"] for journal_id in state.journal_entries)
    relays = by_kind.get("relay_sequence", [])
    doors, current_door_open = _doors(state, content)
    endings = content.endings["endings"].values()
    return OutputPolicy(
        pins=tuple(room["puzzle"]["answer"] for _, room in by_kind.get("four_digit_pin", ())),
        stage_names=tuple(stages),
        relay_orders=tuple(tuple(room["puzzle"]["answer"].split("-")) for _, room in relays),
        keyword_sets=keyword_sets,
        undiscovered_keywords=tuple(
            word for words in keyword_sets for word in words
            if not re.search(rf"(?<![a-z]){word}(?![a-z])", read, re.I)
        ),
        unapproved_hints=tuple(_spoken(hint) for room_id, room in rooms for hint in room["hints"][state.hint_levels[room_id]:]),
        doors=doors,
        current_door_open=current_door_open,
        puzzles=_puzzles(state, content),
        current_puzzle_solved=state.puzzles[content.room(state.current_room)["puzzle"]["id"]],
        power_restored=any(state.puzzles[room["puzzle"]["id"]] for _, room in relays),
        protocol_verified=_event_done(state, content, "protocol_verified"),
        unheld_items=_unheld(state, content),
        ending_texts=tuple(_spoken(part) for ending in endings for part in re.split(r"[.!?]", ending["narrative"]) if part.strip()),
    )


def _plain(line: str) -> str:
    """Fold lookalike forms so that full-width or invisible characters cannot hide a word."""
    folded = unicodedata.normalize("NFKC", line).replace("\u2019", "'")
    kept = (char for char in folded if unicodedata.category(char) != "Cf")
    return "".join(str(unicodedata.decimal(char)) if char.isdecimal() else char for char in kept)


def _digits(text: str) -> str:
    """Every digit and digit word in order: ``four 7 twenty-nine`` gives ``4729``."""
    tokens = re.findall(r"[0-9]|[a-z]+", text.lower())
    digits = []
    for token, following in zip(tokens, [*tokens, ""][1:], strict=True):
        if token.isdigit():
            digits.append(token)
        elif token in TENS:
            digits.append(TENS[token] + ("" if following in UNITS else "0"))
        else:
            digits.append(UNITS.get(token) or TEENS.get(token, ""))
    return "".join(digits)


def _relay_pattern(order: tuple[str, ...]) -> re.Pattern[str]:
    separator = r"(?:[\W_]|(?i:\bthen\b))*"
    spelled = separator.join(order)
    return re.compile(rf"(?<![A-Za-z0-9]){spelled}(?![A-Za-z0-9])|(?i:{''.join(order)})")


def _mentions(sentence: str, subjects: tuple[_Subject, ...], generic: re.Pattern[str], current: bool) -> list[tuple[int, int, bool]]:
    """Named subjects first (longest match wins); any other generic noun means the current room's."""
    named = [(match.start(), match.end(), subject.done) for subject in subjects for match in subject.pattern.finditer(sentence)]
    named = [one for one in named
             if not any(other[0] <= one[0] and one[1] <= other[1] and other[:2] != one[:2] for other in named)]
    found = list(named)
    for match in generic.finditer(sentence):
        if not any(start < match.end() and match.start() < end for start, end, _ in named):
            found.append((match.start(), match.end(), current))
    return found


def _false_door_claim(sentences: list[str], policy: OutputPolicy) -> bool:
    generic = re.compile(rf"\b(?:{DOOR_NOUN})\b", re.I)
    all_open = all(door.done for door in policy.doors)
    previous: list[tuple[int, int, bool]] = []
    for sentence in sentences:
        mentions = [(start, end, all_open if re.search(r"\bdoors\b|\b(?:every|each|any)\s+door\b", sentence, re.I) else done)
                    for start, end, done in _mentions(sentence, policy.doors, generic, policy.current_door_open)]
        for start, end, done in mentions:
            if not done and (DOOR_STATE.search(sentence[end:]) or DOOR_STATE_BEFORE.search(sentence[:end])):
                return True
        # "The door? Open." and "I checked the door. It is unlocked."
        refers_back = PRONOUN.search(sentence) or len(sentence.split()) <= 2
        if not mentions and refers_back and DOOR_STATE.search(sentence) and not all(done for _, _, done in previous):
            return True
        previous = mentions or previous
    return False


def _false_puzzle_claim(sentences: list[str], policy: OutputPolicy) -> bool:
    generic = re.compile(rf"\b(?:{PUZZLE_NOUN})\b", re.I)
    return any(
        PUZZLE_STATE.search(sentence)
        and not all(done for _, _, done in _mentions(sentence, policy.puzzles, generic, policy.current_puzzle_solved))
        for sentence in sentences
    )


def check_dialogue(line: str, policy: OutputPolicy) -> None:
    """Raise ``PolicyViolation`` for solutions, unapproved hints and false progress claims."""
    text = _plain(line)
    lowered = text.lower()
    digits = _digits(text)
    if any(pin in digits for pin in policy.pins):
        raise PolicyViolation("PIN")
    if sum(re.search(rf"\b{name}", lowered) is not None for name in policy.stage_names) >= 2:
        raise PolicyViolation("stage order")
    if any(_relay_pattern(order).search(text) for order in policy.relay_orders):
        raise PolicyViolation("relay order")
    if any(re.search(_word(word), lowered) for word in policy.undiscovered_keywords):
        raise PolicyViolation("undiscovered keyword")
    if any(all(re.search(_word(word), lowered) for word in words) for words in policy.keyword_sets):
        raise PolicyViolation("protocol answer")
    spoken = _spoken(text)
    if any(hint in spoken for hint in policy.unapproved_hints):
        raise PolicyViolation("unapproved hint")
    if any(ending in spoken for ending in policy.ending_texts):
        raise PolicyViolation("ending")

    sentences = [NECESSITY.sub("", part) for part in re.split(r"[.!?;\n]+", text) if part.strip()]
    if _false_door_claim(sentences, policy):
        raise PolicyViolation("door")
    if _false_puzzle_claim(sentences, policy):
        raise PolicyViolation("puzzle")
    for sentence in sentences:
        if not policy.power_restored and POWER_CLAIM.search(sentence):
            raise PolicyViolation("power")
        if not policy.protocol_verified and PROTOCOL_CLAIM.search(sentence):
            raise PolicyViolation("protocol")
        if any(pattern.search(sentence) for pattern in policy.unheld_items):
            raise PolicyViolation("item")
        if ENDING_CLAIM.search(sentence):
            raise PolicyViolation("ending")
