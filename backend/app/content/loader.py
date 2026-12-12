"""Load and strictly validate the versioned game content.

Conditions are plain data. This module checks their shape and references only;
``backend.app.game.conditions`` decides whether they hold for a state.
"""

import json
import re
from collections.abc import Iterable, Iterator
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any


CONTENT_DIR = Path(__file__).parent
ROOM_FILES = ("room_01.json", "room_02.json", "room_03.json")
# Journal entry holding each protocol keyword, in the order of the keyword answer.
KEYWORD_ENTRIES = ("memo_orion", "r2_protocol_keyword", "r3_protocol_keyword")
# Granted only by this object, and only through a variant with this condition.
GATED_KEYWORD = ("r2_protocol_keyword", "r2_diagnostic", {"puzzle": "r2"})
# GDD IDs that contain a keyword. They become public only once the item is collected.
KEYWORD_ID_EXCEPTIONS = frozenset({"memo_orion", "item.memo_orion", "item.memo_orion.collected"})
JOURNAL_STATUSES = ("gdd", "draft")
CHOICE_IDS = ("cooperate", "shutdown", "force_exit")
ANSWER_FORMATS = {
    "four_digit_pin": re.compile(r"[0-9]{4}"),
    "relay_sequence": re.compile(r"[A-Z](-[A-Z])+"),
    "keyword_triplet": re.compile(r"[A-Z]+-[A-Z]+-[A-Z]+"),
}

ROOM_FIELDS = frozenset({
    "content_version", "status", "room_id", "name", "scene_asset_id", "entry_requires_puzzle",
    "entry_locked_text", "objective", "objective_complete", "status_locked", "status_unlocked",
    "objects", "items", "journal_entries", "puzzle", "hints", "knowledge", "mock_chat",
})
OBJECT_FIELDS = frozenset({"label", "alt_text", "asset_id", "actions"})
# Per action: (required fields, optional fields).
ACTION_FIELDS: dict[str, tuple[frozenset[str], frozenset[str]]] = {
    "inspect": (frozenset({"inspect_text"}), frozenset({"inspect_journal_ids", "inspect_variants"})),
    "collect": (frozenset({"item_ids", "collect_text", "repeat_text"}), frozenset({"collect_journal_ids"})),
    "use": (frozenset({"interaction", "use_text"}), frozenset({"enabled_when", "locked_text"})),
    "move": (frozenset({"target_room_id"}), frozenset()),
}
PUZZLE_TEXTS = frozenset({
    "title", "prompt", "input_label", "placeholder", "submit_label",
    "format_error_text", "success_text", "failure_text", "already_solved_text",
})
PUZZLE_FIELDS = PUZZLE_TEXTS | {"id", "answer", "input_kind", "success_events"}
PUZZLE_OPTIONAL = frozenset({"options", "warning", "requires", "requires_text"})
CHOICE_FIELDS = frozenset({"id", "label", "ending_id", "requires", "requires_text", "error_code", "confirmation_text"})


class ContentError(ValueError):
    """The content files are inconsistent; the application must not start."""


@dataclass(frozen=True)
class GameContent:
    """Trusted content. ``room``, ``item`` and ``journal`` raise ``KeyError`` for an unknown ID."""

    rooms: dict[str, dict[str, Any]]
    endings: dict[str, Any]
    narrative: dict[str, Any]

    def room(self, room_id: str) -> dict[str, Any]:
        return self.rooms[room_id]

    def room_of_object(self, object_id: str) -> str | None:
        return next((room_id for room_id, room in self.rooms.items() if object_id in room["objects"]), None)

    def room_of_puzzle(self, puzzle_id: str) -> str | None:
        return next((room_id for room_id, room in self.rooms.items() if room["puzzle"]["id"] == puzzle_id), None)

    def item(self, item_id: str) -> dict[str, Any]:
        return self._find("items", item_id)

    def journal(self, journal_id: str) -> dict[str, Any]:
        return self._find("journal_entries", journal_id)

    def _find(self, kind: str, entry_id: str) -> dict[str, Any]:
        for room in self.rooms.values():
            if entry_id in room[kind]:
                return room[kind][entry_id]
        raise KeyError(entry_id)


@dataclass(frozen=True)
class _Ids:
    """Every ID that content may reference."""

    rooms: frozenset[str]
    objects: frozenset[str]
    items: frozenset[str]
    journal: frozenset[str]
    puzzles: frozenset[str]
    assets: frozenset[str]


def _require(valid: bool, message: str) -> None:
    if not valid:
        raise ContentError(message)


def _is_text(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def _texts(value: dict[str, Any], names: Iterable[str], where: str) -> None:
    for name in names:
        _require(_is_text(value[name]), f"{where}.{name} must be non-empty text")


def _fields(value: Any, required: frozenset[str], where: str, optional: frozenset[str] = frozenset()) -> None:
    _require(isinstance(value, dict), f"{where} must be an object")
    missing, unknown = required - set(value), set(value) - required - optional
    _require(not missing, f"{where} is missing fields: {sorted(missing)}")
    _require(not unknown, f"{where} has unknown fields: {sorted(unknown)}")


def _ref(value: Any, known: Iterable[str], where: str) -> None:
    _require(isinstance(value, str) and value in known, f"{where} references a missing ID: {value!r}")


def _refs(values: Any, known: frozenset[str], where: str) -> None:
    _require(isinstance(values, list), f"{where} must be a list of IDs")
    for value in values:
        _ref(value, known, where)
    _require(len(set(values)) == len(values), f"{where} contains duplicate IDs")


def _unique(values: list[str], what: str) -> frozenset[str]:
    _require(all(_is_text(value) for value in values), f"{what} IDs must be non-empty text")
    duplicates = sorted({value for value in values if values.count(value) > 1})
    _require(not duplicates, f"Duplicate {what} IDs: {duplicates}")
    return frozenset(values)


def _condition(value: Any, ids: _Ids, where: str) -> None:
    _require(isinstance(value, dict) and len(value) == 1, f"{where} must have exactly one condition key")
    ((kind, operand),) = value.items()
    if kind == "always":
        _require(operand is True, f"{where}.always must be true")
    elif kind == "all":
        _require(isinstance(operand, list) and bool(operand), f"{where}.all must be a non-empty list")
        for index, nested in enumerate(operand):
            _condition(nested, ids, f"{where}.all[{index}]")
    else:
        known = {"item": ids.items, "journal": ids.journal, "inspected": ids.objects, "puzzle": ids.puzzles}
        _require(kind in known, f"{where} has an unknown condition: {kind!r}")
        _ref(operand, known[kind], f"{where}.{kind}")


def _paired(value: dict[str, Any], condition: str, text: str, ids: _Ids, where: str) -> None:
    """A gate needs the message shown when it is closed, and the other way round."""
    _require((condition in value) == (text in value), f"{where} needs both {condition} and {text}, or neither")
    if condition in value:
        _condition(value[condition], ids, f"{where}.{condition}")
        _texts(value, (text,), where)


def _object(obj: Any, ids: _Ids, where: str) -> None:
    _require(isinstance(obj, dict) and isinstance(obj.get("actions"), list) and bool(obj["actions"]),
             f"{where}.actions must be a non-empty list")
    actions = obj["actions"]
    _require(all(isinstance(action, str) and action in ACTION_FIELDS for action in actions)
             and len(set(actions)) == len(actions), f"{where} has unknown or duplicate actions")
    required = OBJECT_FIELDS.union(*(ACTION_FIELDS[action][0] for action in actions))
    optional = frozenset().union(*(ACTION_FIELDS[action][1] for action in actions))
    _fields(obj, required, where, optional)
    _texts(obj, ("label", "alt_text"), where)
    _ref(obj["asset_id"], ids.assets, f"{where}.asset_id")
    if "inspect" in actions:
        _texts(obj, ("inspect_text",), where)
        _refs(obj.get("inspect_journal_ids", []), ids.journal, f"{where}.inspect_journal_ids")
        variants = obj.get("inspect_variants", [])
        _require(isinstance(variants, list), f"{where}.inspect_variants must be a list")
        for index, variant in enumerate(variants):
            at = f"{where}.inspect_variants[{index}]"
            _fields(variant, frozenset({"when", "text", "journal_ids"}), at)
            _condition(variant["when"], ids, f"{at}.when")
            _texts(variant, ("text",), at)
            _refs(variant["journal_ids"], ids.journal, f"{at}.journal_ids")
    if "collect" in actions:
        _texts(obj, ("collect_text", "repeat_text"), where)
        _refs(obj["item_ids"], ids.items, f"{where}.item_ids")
        _require(bool(obj["item_ids"]), f"{where}.item_ids must not be empty")
        _refs(obj.get("collect_journal_ids", []), ids.journal, f"{where}.collect_journal_ids")
    if "use" in actions:
        _require(obj["interaction"] in ("puzzle", "ending_choice"), f"{where}.interaction is unknown")
        _texts(obj, ("use_text",), where)
        _paired(obj, "enabled_when", "locked_text", ids, where)
    if "move" in actions:
        _ref(obj["target_room_id"], ids.rooms, f"{where}.target_room_id")


def _puzzle(puzzle: dict[str, Any], objects: dict[str, Any], ids: _Ids, where: str) -> None:
    _texts(puzzle, PUZZLE_TEXTS, where)
    kind, answer = puzzle["input_kind"], puzzle["answer"]
    _ref(kind, ANSWER_FORMATS, f"{where}.input_kind")
    _require(isinstance(answer, str) and ANSWER_FORMATS[kind].fullmatch(answer) is not None,
             f"{where}.answer does not match {kind}")
    _require(("options" in puzzle) == (kind == "relay_sequence"), f"{where}.options is required only for relay_sequence")
    if kind == "relay_sequence":
        letters = answer.split("-")
        _refs(puzzle["options"], frozenset(letters), f"{where}.options")
        _require(sorted(puzzle["options"]) == sorted(letters), f"{where}.options must be the distinct answer letters")
    if "warning" in puzzle:
        _texts(puzzle, ("warning",), where)
    _paired(puzzle, "requires", "requires_text", ids, where)

    events = puzzle["success_events"]
    _require(isinstance(events, list), f"{where}.success_events must be a list")
    subjects = {"puzzle_solved": (puzzle["id"],), "protocol_verified": (puzzle["id"],), "door_unlocked": tuple(objects)}
    for index, event in enumerate(events):
        at = f"{where}.success_events[{index}]"
        _fields(event, frozenset({"type", "subject_id"}), at)
        _ref(event["type"], subjects, f"{at}.type")
        _ref(event["subject_id"], subjects[event["type"]], f"{at}.subject_id")
    _require([event["type"] for event in events].count("puzzle_solved") == 1,
             f"{where}.success_events needs exactly one puzzle_solved")


def _room(room: dict[str, Any], ids: _Ids) -> None:
    where = room["room_id"]
    _texts(room, ("content_version", "status", "name", "objective", "objective_complete", "status_locked", "status_unlocked"), where)
    _ref(room["scene_asset_id"], ids.assets, f"{where}.scene_asset_id")
    if room["entry_requires_puzzle"] is None:
        _require(room["entry_locked_text"] is None, f"{where} has a locked text without an entry gate")
    else:
        _ref(room["entry_requires_puzzle"], ids.puzzles, f"{where}.entry_requires_puzzle")
        _texts(room, ("entry_locked_text",), where)

    for object_id, obj in room["objects"].items():
        _object(obj, ids, f"{where}.{object_id}")
    _require(sum(obj.get("interaction") == "puzzle" for obj in room["objects"].values()) == 1,
             f"{where} needs exactly one puzzle object")
    for item_id, item in room["items"].items():
        at = f"{where}.items.{item_id}"
        _fields(item, frozenset({"label", "description", "asset_id"}), at)
        _texts(item, ("label", "description"), at)
        _ref(item["asset_id"], ids.assets, f"{at}.asset_id")
    for journal_id, entry in room["journal_entries"].items():
        at = f"{where}.journal_entries.{journal_id}"
        _fields(entry, frozenset({"status", "title", "text"}), at, frozenset({"provenance"}))
        _texts(entry, entry, at)
        _require(entry["status"] in JOURNAL_STATUSES, f"{at}.status must be one of {list(JOURNAL_STATUSES)}")
    _puzzle(room["puzzle"], room["objects"], ids, f"{where}.puzzle")

    hints = room["hints"]
    _require(isinstance(hints, list) and len(hints) == 3 and all(_is_text(hint) for hint in hints),
             f"{where} requires exactly three hint tiers")
    for fact in room["knowledge"]:
        at = f"{where}.knowledge.{fact['id']}"
        _texts(fact, ("text",), at)
        _condition(fact["when"], ids, f"{at}.when")
    fact_ids = frozenset(fact["id"] for fact in room["knowledge"])
    _texts(room["mock_chat"], ("default",), f"{where}.mock_chat")
    _require(isinstance(room["mock_chat"]["by_fact"], list), f"{where}.mock_chat.by_fact must be a list")
    for index, line in enumerate(room["mock_chat"]["by_fact"]):
        at = f"{where}.mock_chat.by_fact[{index}]"
        _fields(line, frozenset({"fact", "text"}), at)
        _ref(line["fact"], fact_ids, f"{at}.fact")
        _texts(line, ("text",), at)


def _obtainable(rooms: dict[str, dict[str, Any]], ids: _Ids) -> None:
    """Every item and journal entry must be granted by some object."""
    items: set[str] = set()
    journal: set[str] = set()
    for obj in (obj for room in rooms.values() for obj in room["objects"].values()):
        items.update(obj.get("item_ids", ()))
        journal.update(obj.get("inspect_journal_ids", ()), obj.get("collect_journal_ids", ()))
        for variant in obj.get("inspect_variants", ()):
            journal.update(variant["journal_ids"])
    missing = sorted((ids.items - items) | (ids.journal - journal))
    _require(not missing, f"Items or journal entries that no object grants: {missing}")


def _endings(endings: Any, rooms: dict[str, dict[str, Any]], ids: _Ids) -> None:
    texts = frozenset({"content_version", "status", "title", "prompt"})
    _fields(endings, texts | {"choices", "endings"}, "endings")
    _texts(endings, texts, "endings")
    _require(isinstance(endings["endings"], dict), "endings.endings must be an object")
    for ending_id, ending in endings["endings"].items():
        _fields(ending, frozenset({"title", "narrative"}), f"endings.{ending_id}")
        _texts(ending, ("title", "narrative"), f"endings.{ending_id}")
    choices = endings["choices"]
    _require(isinstance(choices, list), "endings.choices must be a list")
    for index, choice in enumerate(choices):
        at = f"endings.choices[{index}]"
        _fields(choice, CHOICE_FIELDS, at)
        _texts(choice, ("id", "label", "requires_text", "error_code"), at)
        _ref(choice["ending_id"], endings["endings"], f"{at}.ending_id")
        _condition(choice["requires"], ids, f"{at}.requires")
        _require(choice["confirmation_text"] is None or _is_text(choice["confirmation_text"]),
                 f"{at}.confirmation_text must be null or non-empty text")
        _require(choice["id"] != "force_exit" or choice["confirmation_text"] is not None,
                 "The force_exit choice needs a confirmation_text")
    _require(_unique([choice["id"] for choice in choices], "choice") == set(CHOICE_IDS),
             f"endings.choices must be exactly {list(CHOICE_IDS)}")
    _require(_unique([choice["ending_id"] for choice in choices], "choice ending") == set(endings["endings"]),
             "Every ending needs a choice")
    _require(any(obj.get("interaction") == "ending_choice" for room in rooms.values() for obj in room["objects"].values()),
             "No object opens the ending choice")


def _narrative_keys(rooms: dict[str, dict[str, Any]], endings: dict[str, Any], ids: _Ids) -> set[str]:
    keys = {"game.started", "protocol.verified"}
    keys.update(f"object.{object_id}.inspected" for object_id in ids.objects)
    keys.update(f"item.{item_id}.collected" for item_id in ids.items)
    keys.update(f"room.{room_id}.entered" for room_id in ids.rooms)
    keys.update(f"ending.{ending_id}" for ending_id in endings["endings"])
    for puzzle in (room["puzzle"] for room in rooms.values()):
        keys.update(f"puzzle.{puzzle['id']}.{result}" for result in ("failed", "solved"))
        keys.update(f"hint.{puzzle['id']}.{level}" for level in (1, 2, 3))
        if any(event["type"] == "door_unlocked" for event in puzzle["success_events"]):
            keys.add(f"door.{puzzle['id']}.unlocked")
    return keys


def _narrative(narrative: Any, rooms: dict[str, dict[str, Any]], endings: dict[str, Any], ids: _Ids) -> None:
    texts = frozenset({"content_version", "status", "fallback_dialogue", "off_topic_reply", "no_hint_reply", "approved_hint_prefix"})
    _fields(narrative, texts | {"event_lines"}, "narrative")
    _texts(narrative, texts, "narrative")
    _require(sorted(re.findall(r"{[^}]*}", narrative["approved_hint_prefix"])) == ["{level}", "{text}"],
             "narrative.approved_hint_prefix needs {level} and {text} exactly once")
    lines = narrative["event_lines"]
    _require(isinstance(lines, dict), "narrative.event_lines must be an object")
    _texts(lines, lines, "narrative.event_lines")
    unknown = sorted(set(lines) - _narrative_keys(rooms, endings, ids))
    _require(not unknown, f"narrative.event_lines has unknown keys: {unknown}")


def _strings(value: Any, path: tuple[Any, ...] = ()) -> Iterator[tuple[tuple[Any, ...], str]]:
    """Yield every key and text with its path; a key has the path of its container."""
    if isinstance(value, str):
        yield path, value
    elif isinstance(value, list):
        for index, nested in enumerate(value):
            yield from _strings(nested, (*path, index))
    elif isinstance(value, dict):
        for key, nested in value.items():
            yield path, key
            yield from _strings(nested, (*path, key))


def _keyword_paths(rooms: dict[str, dict[str, Any]], entry_id: str) -> set[tuple[Any, ...]]:
    """Where one keyword may be written: its journal entry and the inspections that grant it."""
    paths: set[tuple[Any, ...]] = set()
    for room_id, room in rooms.items():
        if entry_id in room["journal_entries"]:
            paths.add(("rooms", room_id, "journal_entries", entry_id, "text"))
        for object_id, obj in room["objects"].items():
            at = ("rooms", room_id, "objects", object_id)
            if entry_id in obj.get("inspect_journal_ids", ()):
                paths.add((*at, "inspect_text"))
            paths.update((*at, "inspect_variants", index, "text")
                         for index, variant in enumerate(obj.get("inspect_variants", ())) if entry_id in variant["journal_ids"])
    return paths


def _secrets(rooms: dict[str, dict[str, Any]], endings: Any, narrative: Any, manifest: Any) -> None:
    """Answers and keywords may appear only where the player is meant to discover them."""
    strings = list(_strings({"rooms": rooms, "endings": endings, "narrative": narrative, "manifest": manifest}))
    answer_paths: set[tuple[Any, ...]] = {("rooms", room_id, "puzzle", "answer") for room_id in rooms}

    def absent(pattern: str, allowed: set[tuple[Any, ...]], what: str) -> None:
        for path, text in strings:
            if path not in allowed and text not in KEYWORD_ID_EXCEPTIONS:
                _require(re.search(pattern, text, re.I) is None, f"{what} appears in {'.'.join(map(str, path))}")

    for room in rooms.values():
        puzzle = room["puzzle"]
        if puzzle["input_kind"] != "keyword_triplet":
            characters = r"[^a-z0-9]*".join(char for char in puzzle["answer"] if char.isalnum())
            absent(rf"(?<![a-z0-9]){characters}(?![a-z0-9])", answer_paths, f"The {puzzle['id']} answer")
            continue
        keywords = puzzle["answer"].split("-")
        _require(len(set(keywords)) == len(keywords), f"{puzzle['id']} needs distinct keywords")
        for keyword, entry_id in zip(keywords, KEYWORD_ENTRIES, strict=True):
            pattern = rf"(?<![a-z]){keyword}(?![a-z])"
            entry = next((other["journal_entries"][entry_id] for other in rooms.values() if entry_id in other["journal_entries"]), None)
            _require(entry is not None and re.search(pattern, entry["text"], re.I) is not None,
                     f"Journal entry {entry_id} must contain its protocol keyword")
            absent(pattern, answer_paths | _keyword_paths(rooms, entry_id), f"The keyword of {entry_id}")

    gated_id, gated_object, gate = GATED_KEYWORD
    for room in rooms.values():
        for object_id, obj in room["objects"].items():
            grants = [*obj.get("inspect_journal_ids", ()), *obj.get("collect_journal_ids", ())]
            for variant in obj.get("inspect_variants", ()):
                if object_id != gated_object or variant["when"] != gate:
                    grants.extend(variant["journal_ids"])
            _require(gated_id not in grants, f"{object_id} grants {gated_id} without its gate")


def _journal_references(condition: dict[str, Any]) -> set[str]:
    found = {condition["journal"]} if "journal" in condition else set()
    return found.union(*(_journal_references(nested) for nested in condition.get("all", ())))


def _words(text: str) -> str:
    """Lowercase words with padding, so a phrase matches only whole words in any punctuation."""
    return f" {' '.join(re.findall(r'[a-z0-9]+', text.lower()))} "


def _no_drafts_in_knowledge(rooms: dict[str, dict[str, Any]]) -> None:
    """Unapproved lore never reaches Doctor Victor as a fact.

    Only sentences and clauses of three words or more count, so ordinary names such as an item's never match.
    """
    drafts = {entry_id: [phrase for separators in (r"[.!?]", r"[.!?:—]")
                         for phrase in map(_words, re.split(separators, entry["text"])) if len(phrase.split()) >= 3]
              for room in rooms.values() for entry_id, entry in room["journal_entries"].items() if entry["status"] == "draft"}
    for fact in (fact for room in rooms.values() for fact in room["knowledge"]):
        references, text = _journal_references(fact["when"]), _words(fact["text"])
        for entry_id, phrases in drafts.items():
            _require(entry_id not in references, f"Knowledge {fact['id']} depends on the draft document {entry_id}")
            _require(not any(phrase in text for phrase in phrases),
                     f"Knowledge {fact['id']} repeats text of the draft document {entry_id}")


def _room_shape(room: Any) -> None:
    """Check only what is needed to collect IDs safely."""
    _fields(room, ROOM_FIELDS, "room")
    _require(_is_text(room["room_id"]), "room.room_id must be non-empty text")
    where = room["room_id"]
    for name in ("objects", "items", "journal_entries"):
        _require(isinstance(room[name], dict), f"{where}.{name} must be an object")
    _fields(room["puzzle"], PUZZLE_FIELDS, f"{where}.puzzle", PUZZLE_OPTIONAL)
    _fields(room["mock_chat"], frozenset({"default", "by_fact"}), f"{where}.mock_chat")
    _require(isinstance(room["knowledge"], list), f"{where}.knowledge must be a list")
    for index, fact in enumerate(room["knowledge"]):
        _fields(fact, frozenset({"id", "text", "when"}), f"{where}.knowledge[{index}]")


def _manifest(manifest: Any) -> frozenset[str]:
    _fields(manifest, frozenset({"manifest_version", "assets"}), "asset manifest")
    _require(isinstance(manifest["assets"], dict), "asset manifest assets must be an object")
    for asset_id, asset in manifest["assets"].items():
        at = f"asset {asset_id}"
        _fields(asset, frozenset({"kind", "path", "placeholder_label", "alt_text"}), at)
        _texts(asset, ("kind", "placeholder_label", "alt_text"), at)
        _require(asset["path"] is None or _is_text(asset["path"]), f"{at}.path must be null or non-empty text")
    return frozenset(manifest["assets"])


def build_content(rooms: list[dict[str, Any]], endings: dict[str, Any], narrative: dict[str, Any],
                  manifest: dict[str, Any]) -> GameContent:
    """Validate parsed content, with rooms given in play order. Raises ``ContentError``."""
    _require(isinstance(rooms, list) and bool(rooms), "Content needs at least one room")
    for room in rooms:
        _room_shape(room)
    ids = _Ids(
        rooms=_unique([room["room_id"] for room in rooms], "room"),
        objects=_unique([key for room in rooms for key in room["objects"]], "object"),
        items=_unique([key for room in rooms for key in room["items"]], "item"),
        journal=_unique([key for room in rooms for key in room["journal_entries"]], "journal"),
        puzzles=_unique([room["puzzle"]["id"] for room in rooms], "puzzle"),
        assets=_manifest(manifest),
    )
    _unique([fact["id"] for room in rooms for fact in room["knowledge"]], "knowledge")
    for room in rooms:
        _room(room, ids)
    _require(rooms[0]["entry_requires_puzzle"] is None, "The first room must be open")
    in_order = {room["room_id"]: room for room in rooms}
    _obtainable(in_order, ids)
    _endings(endings, in_order, ids)
    _narrative(narrative, in_order, endings, ids)
    _secrets(in_order, endings, narrative, manifest)
    _no_drafts_in_knowledge(in_order)
    return GameContent(rooms=in_order, endings=endings, narrative=narrative)


def _no_duplicate_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    _unique([key for key, _ in pairs], "JSON key")
    return dict(pairs)


def _read(name: str) -> Any:
    return json.loads((CONTENT_DIR / name).read_text(encoding="utf-8"), object_pairs_hook=_no_duplicate_keys)


@lru_cache(maxsize=1)
def load_content() -> GameContent:
    content = build_content(
        [_read(name) for name in ROOM_FILES], _read("endings.json"), _read("narrative.json"), _read("asset-manifest.json"),
    )
    _require([f"{room_id}.json" for room_id in content.rooms] == list(ROOM_FILES), "Room IDs do not match the content files")
    return content
