"""Explicit, read-only projection of Room 1 facts for Doctor Victor."""

from dataclasses import dataclass

from backend.app.content.loader import room_one
from backend.app.game.state import GameState


@dataclass(frozen=True)
class ApprovedHint:
    room_id: str
    level: int
    fact_ids: tuple[str, ...]
    text: str


@dataclass(frozen=True)
class AuthorizedCharacterContext:
    character_id: str
    room_id: str
    current_objective_key: str
    observed_fact_ids: tuple[str, ...]
    allowed_game_facts: tuple[str, ...]
    recent_event_ids: tuple[str, ...]
    approved_hint: ApprovedHint | None = None
    ending_id: None = None


def authorized_context(state: GameState) -> AuthorizedCharacterContext:
    """Never send a GameState, private content, or client claims to a provider."""
    facts = ["room_01.entered"]
    descriptions = ["The player is in the Awakening Chamber."]
    if "security_card" in state.inventory:
        facts.append("item.security_card.collected")
        descriptions.append("The player has collected a security card.")
    if "memo_orion" in state.inventory:
        facts.append("item.memo_orion.collected")
        descriptions.append("The player has collected a handover memo.")
    if "r1_shift_board" in state.inspected_hotspots:
        facts.append("object.r1_shift_board.inspected")
        descriptions.append("The player has inspected the shift log board.")
    if state.puzzles["r1"]:
        facts.append("puzzle.r1.solved")
        descriptions.append("The Room 1 puzzle is solved and the security door is unlocked.")
    allowed_events = {
        "game_started", "hotspot_inspected", "item_collected", "puzzle_failed",
        "puzzle_solved", "door_unlocked", "hint_requested",
    }
    event_ids = tuple(
        event.narrative_key for event in state.events
        if event.room_id == "room_01" and event.type in allowed_events
    )[-8:]
    level = state.hint_levels["room_01"]
    approved_hint = ApprovedHint("room_01", level, (f"hint.r1.{level}",), room_one()["hints"][level - 1]) if level else None
    return AuthorizedCharacterContext(
        "doctor_victor", state.current_room, "room.01.objective",
        tuple(facts), tuple(descriptions), event_ids, approved_hint,
    )
