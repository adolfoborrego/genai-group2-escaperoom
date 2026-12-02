"""Conditions and gates derived from state and trusted content.

Shared by the engine, the public projection and the character context. Nothing here is
stored: doors, power, protocol and ending availability all follow from ``state.puzzles``.
"""

from typing import Any

from backend.app.content.loader import GameContent

from .state import GameState


def holds(condition: dict[str, Any], state: GameState) -> bool:
    """Evaluate one content condition. Unknown kinds are an error, never true."""
    if len(condition) != 1:
        raise ValueError("A condition has exactly one key")
    ((kind, operand),) = condition.items()
    if kind == "always":
        return operand is True
    if kind == "item":
        return operand in state.inventory
    if kind == "journal":
        return operand in state.journal_entries
    if kind == "inspected":
        return operand in state.inspected_hotspots
    if kind == "puzzle":
        return state.puzzles[operand]
    if kind == "all":
        return bool(operand) and all(holds(nested, state) for nested in operand)
    raise ValueError(f"Unknown condition: {kind!r}")


def room_open(room_id: str, state: GameState, content: GameContent) -> bool:
    gate = content.room(room_id)["entry_requires_puzzle"]
    return gate is None or state.puzzles[gate]


def room_solved(room_id: str, state: GameState, content: GameContent) -> bool:
    return state.puzzles[content.room(room_id)["puzzle"]["id"]]


def ending_gate(content: GameContent) -> tuple[str, dict[str, Any]]:
    """The room that offers the ending choice, and the object that opens it."""
    for room_id, room in content.rooms.items():
        for obj in room["objects"].values():
            if obj.get("interaction") == "ending_choice":
                return room_id, obj
    raise ValueError("No object opens the ending choice")


def endings_available(state: GameState, content: GameContent) -> bool:
    room_id, _ = ending_gate(content)
    return state.status == "playing" and state.current_room == room_id and room_solved(room_id, state, content)
