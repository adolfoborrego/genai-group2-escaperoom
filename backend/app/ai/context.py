"""Explicit, read-only projection of discovered facts for Doctor Victor."""

from dataclasses import dataclass

from backend.app.content.loader import GameContent
from backend.app.game.conditions import holds, room_solved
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
    current_room_name: str
    current_objective: str
    current_objective_key: str
    collected_item_labels: tuple[str, ...]
    inspected_object_labels: tuple[str, ...]
    visited_room_names: tuple[str, ...]
    completed_room_names: tuple[str, ...]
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
    room = content.room(state.current_room)
    solved = room_solved(state.current_room, state, content)
    objective = room["objective_complete"] if solved else room["objective"]
    facts = [
        fact
        for room_id, room in content.rooms.items() if room_id in state.visited_rooms
        for fact in room["knowledge"] if holds(fact["when"], state)
    ]
    events = [event.narrative_key for event in state.events if event.type in CONTEXT_EVENTS]
    inspected_labels = tuple(
        obj["label"]
        for room_id in state.visited_rooms
        for object_id, obj in content.room(room_id)["objects"].items()
        if object_id in state.inspected_hotspots
    )
    return AuthorizedCharacterContext(
        character_id="doctor_victor",
        room_id=state.current_room,
        current_room_name=room["name"],
        current_objective=objective,
        current_objective_key=f"{state.current_room.replace('_', '.')}.objective",
        collected_item_labels=tuple(content.item(item_id)["label"] for item_id in state.inventory),
        inspected_object_labels=inspected_labels,
        visited_room_names=tuple(content.room(room_id)["name"] for room_id in state.visited_rooms),
        completed_room_names=tuple(
            content.room(room_id)["name"] for room_id in state.visited_rooms
            if room_solved(room_id, state, content)
        ),
        observed_fact_ids=tuple(fact["id"] for fact in facts),
        allowed_game_facts=tuple(fact["text"] for fact in facts),
        recent_event_ids=tuple(events[-MAX_EVENTS:]),
        approved_hint=_approved_hint(state, content),
    )
