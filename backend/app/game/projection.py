"""Explicit public projections from canonical state and trusted content."""

from typing import Any

from backend.app.game.state import GameEvent, GameState
from backend.app.schemas.http import HotspotView, InventoryView, JournalView, PublicEvent, PublicState, Scene


def journal_view(content: dict[str, Any], journal_id: str) -> JournalView:
    entry = content["journal_entries"][journal_id]
    return JournalView(id=journal_id, title=entry["title"], text=entry["text"])


def public_state(state: GameState, content: dict[str, Any]) -> PublicState:
    inventory = [InventoryView(id=item_id, **content["items"][item_id]) for item_id in state.inventory]
    journal = [journal_view(content, entry_id) for entry_id in state.journal_entries]
    return PublicState(
        game_id=state.game_id,
        status=state.status,
        current_room=state.current_room,
        visited_rooms=list(state.visited_rooms),
        inventory=inventory,
        journal_entries=journal,
        puzzles=dict(state.puzzles),
        hint_level=state.hint_levels[state.current_room],
        objective=content["objective_complete"] if state.puzzles["r1"] else content["objective"],
        ending_id=state.ending_id,
    )


def scene(state: GameState, content: dict[str, Any]) -> Scene:
    hotspots = []
    for object_id, obj in content["objects"].items():
        enabled = True
        if object_id == "r1_terminal":
            enabled = "security_card" in state.inventory
        elif object_id == "r1_door":
            enabled = state.puzzles["r1"]
        hotspots.append(
            HotspotView(
                id=object_id,
                label=obj["label"],
                alt_text=obj["alt_text"],
                actions=obj["actions"],
                enabled=enabled,
                asset_id=obj["asset_id"],
                target_room_id=obj.get("target_room_id"),
            )
        )
    return Scene(room_id="room_01", background_asset_id=content["scene_asset_id"], hotspots=hotspots, available_ending_choices=[])


def public_events(events: tuple[GameEvent, ...]) -> list[PublicEvent]:
    return [PublicEvent(type=event.type, subject_id=event.subject_id) for event in events]
