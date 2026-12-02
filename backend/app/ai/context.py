"""Explicit, read-only projection of discovered facts for Doctor Victor."""

from dataclasses import dataclass

from backend.app.content.loader import GameContent
from backend.app.game.conditions import holds
from backend.app.game.state import GameState


# Ending events are absent: chat is rejected after an ending.
CONTEXT_EVENTS = frozenset({
    "game_started", "hotspot_inspected", "item_collected", "puzzle_failed", "puzzle_solved",
    "door_unlocked", "room_entered", "hint_requested", "protocol_verified",
})
MAX_EVENTS = 8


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


def _approved_hint(state: GameState, content: GameContent) -> ApprovedHint | None:
    room = content.room(state.current_room)
    level = state.hint_levels[state.current_room]
    if not level:
        return None
    return ApprovedHint(state.current_room, level, (f"hint.{room['puzzle']['id']}.{level}",), room["hints"][level - 1])


def authorized_context(state: GameState, content: GameContent) -> AuthorizedCharacterContext:
    """Never send a GameState, private content, or client claims to a provider."""
    facts = [
        fact
        for room_id, room in content.rooms.items() if room_id in state.visited_rooms
        for fact in room["knowledge"] if holds(fact["when"], state)
    ]
    events = [event.narrative_key for event in state.events if event.type in CONTEXT_EVENTS]
    return AuthorizedCharacterContext(
        character_id="doctor_victor",
        room_id=state.current_room,
        current_objective_key=f"{state.current_room.replace('_', '.')}.objective",
        observed_fact_ids=tuple(fact["id"] for fact in facts),
        allowed_game_facts=tuple(fact["text"] for fact in facts),
        recent_event_ids=tuple(events[-MAX_EVENTS:]),
        approved_hint=_approved_hint(state, content),
    )
