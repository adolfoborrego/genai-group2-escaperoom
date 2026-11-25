"""Pure Room 1 transitions. No FastAPI, session store, or provider imports."""

from dataclasses import dataclass, replace
from typing import Any

from .state import GameEvent, GameState, initial_state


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
    journal_entry_id: str | None = None
    interaction: dict[str, str] | None = None
    correct: bool | None = None
    hint_text: str | None = None


def _event(state: GameState, event_type: str, subject_id: str | None, narrative_key: str) -> GameEvent:
    return GameEvent(f"evt-{len(state.events) + 1}", event_type, state.current_room, subject_id, narrative_key)


def _ensure_room_one(state: GameState) -> None:
    if state.status != "playing":
        raise GameError("GAME_COMPLETED", "This game is complete. Reset to play again.", 409)
    if state.current_room != "room_01":
        raise GameError("INVALID_ROOM", "This action is not available in the current room.", 409)


def interact(state: GameState, content: dict[str, Any], object_id: str, action: str) -> Transition:
    _ensure_room_one(state)
    objects = content["objects"]
    if object_id not in objects:
        raise GameError("OBJECT_NOT_FOUND", "Interactive object not found.", 404)
    obj = objects[object_id]
    if action not in ("inspect", "collect", "use") or action not in obj["actions"]:
        raise GameError("INVALID_ACTION", "This action is not available for that object.", 400)

    if action == "inspect":
        if object_id in state.inspected_hotspots:
            return Transition(state, obj["inspect_text"])
        event = _event(state, "hotspot_inspected", object_id, f"object.{object_id}.inspected")
        updated = replace(state, inspected_hotspots=state.inspected_hotspots + (object_id,), events=state.events + (event,))
        return Transition(updated, obj["inspect_text"], (event,))

    if action == "collect":
        item_ids: tuple[str, ...] = tuple(obj["item_ids"])
        new_items = tuple(item_id for item_id in item_ids if item_id not in state.inventory)
        if not new_items:
            return Transition(state, obj["repeat_text"])
        events = tuple(
            GameEvent(f"evt-{len(state.events) + index + 1}", "item_collected", state.current_room, item_id, f"item.{item_id}.collected")
            for index, item_id in enumerate(new_items)
        )
        journal_id = obj.get("journal_entry_id")
        journal = state.journal_entries
        if journal_id and journal_id not in journal:
            journal += (journal_id,)
        updated = replace(state, inventory=state.inventory + new_items, journal_entries=journal, events=state.events + events)
        return Transition(updated, obj["collect_text"], events, journal_entry_id=journal_id)

    required_item = obj.get("required_item_id")
    if required_item and required_item not in state.inventory:
        raise GameError("PRECONDITION_FAILED", "A security card is required to use the terminal.", 409)
    return Transition(
        state,
        obj["use_text"],
        interaction={"kind": "puzzle", "puzzle_id": content["puzzle"]["id"], "input_kind": content["puzzle"]["input_kind"], "prompt": content["puzzle"]["prompt"]},
    )


def submit_puzzle(state: GameState, content: dict[str, Any], puzzle_id: str, answer: str) -> Transition:
    _ensure_room_one(state)
    puzzle = content["puzzle"]
    if puzzle_id != puzzle["id"]:
        raise GameError("INVALID_ACTION", "This puzzle is not available.", 400)
    if "security_card" not in state.inventory:
        raise GameError("PRECONDITION_FAILED", "A security card is required to use the terminal.", 409)
    if len(answer) != 4 or not answer.isascii() or not answer.isdigit():
        raise GameError("INVALID_ANSWER_FORMAT", "Enter exactly four digits.", 400)
    if state.puzzles["r1"]:
        return Transition(state, puzzle["already_solved_text"], correct=True)
    if answer != puzzle["answer"]:
        attempts = {**state.attempts, "r1": state.attempts["r1"] + 1}
        event = _event(state, "puzzle_failed", "r1", "puzzle.r1.failed")
        updated = replace(state, attempts=attempts, events=state.events + (event,))
        return Transition(updated, puzzle["failure_text"], (event,), correct=False)
    puzzles = {**state.puzzles, "r1": True}
    events = (
        _event(state, "puzzle_solved", "r1", "puzzle.r1.solved"),
        GameEvent(f"evt-{len(state.events) + 2}", "door_unlocked", "room_01", "r1_door", "door.r1.unlocked"),
    )
    updated = replace(state, puzzles=puzzles, events=state.events + events)
    return Transition(updated, puzzle["success_text"], events, correct=True)


def request_hint(state: GameState, content: dict[str, Any], room_id: str) -> Transition:
    _ensure_room_one(state)
    if room_id != state.current_room:
        raise GameError("INVALID_ROOM", "Hints are only available for the current room.", 409)
    level = state.hint_levels[room_id]
    if level >= len(content["hints"]):
        return Transition(state, "Hint level 3 is already active.", hint_text=content["hints"][-1])
    next_level = level + 1
    event = _event(state, "hint_requested", room_id, f"hint.r1.{next_level}")
    updated = replace(state, hint_levels={**state.hint_levels, room_id: next_level}, events=state.events + (event,))
    return Transition(updated, "Hint available.", (event,), hint_text=content["hints"][level])


def move(state: GameState, room_id: str) -> Transition:
    _ensure_room_one(state)
    if room_id != "room_02":
        raise GameError("INVALID_ROOM", "That room is not available.", 400)
    if not state.puzzles["r1"]:
        raise GameError("ROOM_LOCKED", "The security door is locked.", 409)
    raise GameError("ROOM_NOT_IMPLEMENTED", "The security door is unlocked. Room 2 is not part of this MVP.", 409)


def reset(state: GameState) -> GameState:
    return initial_state(state.game_id)
