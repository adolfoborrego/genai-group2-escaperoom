"""Pure content-driven transitions. No FastAPI, session store, or provider imports."""

from collections.abc import Iterable
from dataclasses import dataclass, replace
from typing import Any

from backend.app.content.loader import GameContent

from .answers import normalize
from .conditions import ending_gate, holds, room_open, room_solved
from .state import GameEvent, GameState, initial_state


INTERACT_ACTIONS = ("inspect", "collect", "use")
PUZZLE_VIEW_FIELDS = ("input_kind", "title", "prompt", "input_label", "placeholder", "submit_label")


class GameError(Exception):
    def __init__(self, code: str, message: str, status_code: int):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


@dataclass(frozen=True)
class Transition:
    state: GameState
    feedback: str
    events: tuple[GameEvent, ...] = ()
    journal_entry_ids: tuple[str, ...] = ()  # newly granted only
    interaction: dict[str, Any] | None = None
    correct: bool | None = None
    hint_text: str | None = None
    first_visit: bool = False


def _events(state: GameState, room_id: str, facts: Iterable[tuple[str, str, str]]) -> tuple[GameEvent, ...]:
    """Number ``(type, subject_id, narrative_key)`` facts after the events already committed."""
    return tuple(
        GameEvent(f"evt-{number}", event_type, room_id, subject_id, narrative_key)
        for number, (event_type, subject_id, narrative_key) in enumerate(facts, len(state.events) + 1)
    )


def _new(candidates: Iterable[str], known: tuple[str, ...]) -> tuple[str, ...]:
    return tuple(entry for entry in dict.fromkeys(candidates) if entry not in known)


def ensure_playing(state: GameState) -> None:
    if state.status != "playing":
        raise GameError("GAME_COMPLETED", "This game is complete. Reset to play again.", 409)


def _ensure_room_exists(content: GameContent, room_id: str) -> None:
    if room_id not in content.rooms:
        raise GameError("INVALID_ROOM", "That room is not available.", 400)


def _ensure_current_room(state: GameState, room_id: str, message: str) -> None:
    if room_id != state.current_room:
        raise GameError("INVALID_ROOM", message, 409)


def interact(state: GameState, content: GameContent, object_id: str, action: str) -> Transition:
    ensure_playing(state)
    room_id = content.room_of_object(object_id)
    if room_id is None:
        raise GameError("OBJECT_NOT_FOUND", "Interactive object not found.", 404)
    _ensure_current_room(state, room_id, "This action is not available in the current room.")
    obj = content.room(room_id)["objects"][object_id]
    if action not in INTERACT_ACTIONS or action not in obj["actions"]:
        raise GameError("INVALID_ACTION", "This action is not available for that object.", 400)
    if action == "inspect":
        return _inspect(state, object_id, obj)
    if action == "collect":
        return _collect(state, obj)
    return _use(state, content, obj)


def _inspect(state: GameState, object_id: str, obj: dict[str, Any]) -> Transition:
    variant = next((item for item in obj.get("inspect_variants", ()) if holds(item["when"], state)), None)
    granted = [*obj.get("inspect_journal_ids", ()), *(variant["journal_ids"] if variant else ())]
    journal = _new(granted, state.journal_entries)
    inspected = _new([object_id], state.inspected_hotspots)
    events = _events(state, state.current_room,
                     [("hotspot_inspected", subject, f"object.{subject}.inspected") for subject in inspected])
    updated = replace(
        state,
        inspected_hotspots=state.inspected_hotspots + inspected,
        journal_entries=state.journal_entries + journal,
        events=state.events + events,
    )
    return Transition(updated, variant["text"] if variant else obj["inspect_text"], events, journal)


def _collect(state: GameState, obj: dict[str, Any]) -> Transition:
    items = _new(obj["item_ids"], state.inventory)
    journal = _new(obj.get("collect_journal_ids", ()), state.journal_entries)
    events = _events(state, state.current_room,
                     [("item_collected", item_id, f"item.{item_id}.collected") for item_id in items])
    updated = replace(
        state,
        inventory=state.inventory + items,
        journal_entries=state.journal_entries + journal,
        events=state.events + events,
    )
    return Transition(updated, obj["collect_text"] if items else obj["repeat_text"], events, journal)


def _use(state: GameState, content: GameContent, obj: dict[str, Any]) -> Transition:
    """Describe the input to open. Using an object never changes state."""
    if "enabled_when" in obj and not holds(obj["enabled_when"], state):
        raise GameError("PRECONDITION_FAILED", obj["locked_text"], 409)
    if obj["interaction"] == "ending_choice":
        interaction: dict[str, Any] = {"kind": "ending_choice", "title": content.endings["title"], "prompt": content.endings["prompt"]}
        return Transition(state, obj["use_text"], interaction=interaction)
    puzzle = content.room(state.current_room)["puzzle"]
    interaction = {"kind": "puzzle", "puzzle_id": puzzle["id"], **{name: puzzle[name] for name in PUZZLE_VIEW_FIELDS}}
    if "options" in puzzle:
        interaction["options"] = list(puzzle["options"])
    if "warning" in puzzle and not state.puzzles[puzzle["id"]]:
        interaction["warning"] = puzzle["warning"]
    return Transition(state, obj["use_text"], interaction=interaction)


def submit_puzzle(state: GameState, content: GameContent, puzzle_id: str, answer: str) -> Transition:
    ensure_playing(state)
    room_id = content.room_of_puzzle(puzzle_id)
    if room_id is None:
        raise GameError("INVALID_ACTION", "This puzzle is not available.", 400)
    _ensure_current_room(state, room_id, "This action is not available in the current room.")
    puzzle = content.room(room_id)["puzzle"]
    if "requires" in puzzle and not holds(puzzle["requires"], state):
        raise GameError("PRECONDITION_FAILED", puzzle["requires_text"], 409)
    normalized = normalize(answer, puzzle)
    if normalized is None:
        raise GameError("INVALID_ANSWER_FORMAT", puzzle["format_error_text"], 400)
    if state.puzzles[puzzle_id]:
        return Transition(state, puzzle["already_solved_text"], correct=True)
    if normalized != puzzle["answer"]:
        events = _events(state, room_id, [("puzzle_failed", puzzle_id, f"puzzle.{puzzle_id}.failed")])
        attempts = {**state.attempts, puzzle_id: state.attempts[puzzle_id] + 1}
        updated = replace(state, attempts=attempts, events=state.events + events)
        return Transition(updated, puzzle["failure_text"], events, correct=False)
    narrative_keys = {
        "puzzle_solved": f"puzzle.{puzzle_id}.solved",
        "door_unlocked": f"door.{puzzle_id}.unlocked",
        "protocol_verified": "protocol.verified",
    }
    events = _events(state, room_id, [(event["type"], event["subject_id"], narrative_keys[event["type"]])
                                      for event in puzzle["success_events"]])
    updated = replace(state, puzzles={**state.puzzles, puzzle_id: True}, events=state.events + events)
    return Transition(updated, puzzle["success_text"], events, correct=True)


def request_hint(state: GameState, content: GameContent, room_id: str) -> Transition:
    ensure_playing(state)
    _ensure_room_exists(content, room_id)
    _ensure_current_room(state, room_id, "Hints are only available for the current room.")
    room = content.room(room_id)
    hints, level = room["hints"], state.hint_levels[room_id]
    if level >= len(hints):
        return Transition(state, "Hint level 3 is already active.", hint_text=hints[-1])
    events = _events(state, room_id, [("hint_requested", room_id, f"hint.{room['puzzle']['id']}.{level + 1}")])
    updated = replace(state, hint_levels={**state.hint_levels, room_id: level + 1}, events=state.events + events)
    return Transition(updated, "Hint available.", events, hint_text=hints[level])


def move(state: GameState, content: GameContent, room_id: str) -> Transition:
    """Map travel: any room whose entry gate is open, from any room."""
    ensure_playing(state)
    _ensure_room_exists(content, room_id)
    room = content.room(room_id)
    if not room_open(room_id, state, content):
        raise GameError("ROOM_LOCKED", room["entry_locked_text"], 409)
    if room_id == state.current_room:
        return Transition(state, room["name"])
    first_visit = room_id not in state.visited_rooms
    events = _events(state, room_id, [("room_entered", room_id, f"room.{room_id}.entered")])
    updated = replace(
        state,
        current_room=room_id,
        visited_rooms=state.visited_rooms + _new([room_id], state.visited_rooms),
        events=state.events + events,
    )
    return Transition(updated, room["name"], events, first_visit=first_visit)


def choose_ending(state: GameState, content: GameContent, choice_id: str) -> Transition:
    ensure_playing(state)
    choice = next((item for item in content.endings["choices"] if item["id"] == choice_id), None)
    if choice is None:
        raise GameError("INVALID_ACTION", "This choice is not available.", 400)
    room_id, gate = ending_gate(content)
    if state.current_room != room_id:
        raise GameError("PRECONDITION_FAILED", "This choice is not available in the current room.", 409)
    if not room_solved(room_id, state, content):
        raise GameError("PRECONDITION_FAILED", gate.get("locked_text", "This choice is not available yet."), 409)
    if not holds(choice["requires"], state):
        raise GameError(choice["error_code"], choice["requires_text"], 409)
    ending_id = choice["ending_id"]
    events = _events(state, room_id, [("ending_selected", ending_id, f"ending.{ending_id}")])
    updated = replace(state, status="completed", ending_id=ending_id, events=state.events + events)
    return Transition(updated, content.endings["endings"][ending_id]["narrative"], events)


def reset(state: GameState, _content: GameContent) -> GameState:
    """Allowed in any status. The game ID is kept; everything else starts again."""
    return initial_state(state.game_id)
