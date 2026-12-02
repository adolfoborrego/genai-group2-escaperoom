"""Explicit public projections from canonical state and trusted content."""

from collections.abc import Iterable

from backend.app.content.loader import GameContent
from backend.app.game.conditions import endings_available, holds, room_open, room_solved
from backend.app.game.state import GameEvent, GameState
from backend.app.schemas.http import (
    CharacterLine,
    EndingChoiceView,
    EndingView,
    HotspotView,
    InventoryView,
    JournalView,
    MapRoomView,
    PublicEvent,
    PublicState,
    Scene,
    SceneStatus,
)


def journal_views(content: GameContent, journal_ids: Iterable[str]) -> list[JournalView]:
    """Only these three fields are public; status and provenance stay private."""
    entries = [(journal_id, content.journal(journal_id)) for journal_id in journal_ids]
    return [JournalView(id=journal_id, title=entry["title"], text=entry["text"]) for journal_id, entry in entries]


def inventory_views(content: GameContent, item_ids: Iterable[str]) -> list[InventoryView]:
    items = [(item_id, content.item(item_id)) for item_id in item_ids]
    return [InventoryView(id=item_id, label=item["label"], description=item["description"], asset_id=item["asset_id"])
            for item_id, item in items]


def ending_view(state: GameState, content: GameContent) -> EndingView | None:
    if state.ending_id is None:
        return None
    ending = content.endings["endings"][state.ending_id]
    return EndingView(id=state.ending_id, title=ending["title"], narrative=ending["narrative"])


def public_state(state: GameState, content: GameContent) -> PublicState:
    room = content.room(state.current_room)
    solved = room_solved(state.current_room, state, content)
    hint_level = state.hint_levels[state.current_room]
    return PublicState(
        game_id=state.game_id,
        status=state.status,
        current_room=state.current_room,
        visited_rooms=list(state.visited_rooms),
        inventory=inventory_views(content, state.inventory),
        journal_entries=journal_views(content, state.journal_entries),
        puzzles=dict(state.puzzles),
        hint_level=hint_level,
        hint_text=room["hints"][hint_level - 1] if hint_level else None,
        objective=room["objective_complete"] if solved else room["objective"],
        ending_id=state.ending_id,
        ending=ending_view(state, content),
    )


def _hotspots(state: GameState, content: GameContent) -> list[HotspotView]:
    """``enabled`` is a visual state; the engine checks every action again."""
    hotspots = []
    for object_id, obj in content.room(state.current_room)["objects"].items():
        target = obj.get("target_room_id")
        enabled = "enabled_when" not in obj or holds(obj["enabled_when"], state)
        if target is not None:
            enabled = enabled and room_open(target, state, content)
        hotspots.append(HotspotView(
            id=object_id,
            label=obj["label"],
            alt_text=obj["alt_text"],
            actions=list(obj["actions"]),
            enabled=enabled,
            asset_id=obj["asset_id"],
            target_room_id=target,
        ))
    return hotspots


def _ending_choices(state: GameState, content: GameContent) -> list[EndingChoiceView]:
    if not endings_available(state, content):
        return []
    views = []
    for choice in content.endings["choices"]:
        enabled = holds(choice["requires"], state)
        views.append(EndingChoiceView(
            id=choice["id"],
            label=choice["label"],
            requires_confirmation=choice["confirmation_text"] is not None,
            enabled=enabled,
            confirmation_text=choice["confirmation_text"],
            unavailable_text=None if enabled else choice["requires_text"],
        ))
    return views


def scene(state: GameState, content: GameContent) -> Scene:
    room = content.room(state.current_room)
    complete = room_solved(state.current_room, state, content)
    return Scene(
        room_id=state.current_room,
        name=room["name"],
        status=SceneStatus(text=room["status_unlocked"] if complete else room["status_locked"], complete=complete),
        map=[
            MapRoomView(room_id=room_id, name=other["name"], enabled=room_open(room_id, state, content),
                        current=room_id == state.current_room)
            for room_id, other in content.rooms.items()
        ],
        background_asset_id=room["scene_asset_id"],
        hotspots=_hotspots(state, content),
        available_ending_choices=_ending_choices(state, content),
    )


def public_events(events: tuple[GameEvent, ...]) -> list[PublicEvent]:
    return [PublicEvent(type=event.type, subject_id=event.subject_id) for event in events]


def character_lines(content: GameContent, events: tuple[GameEvent, ...], first_visit: bool = False) -> list[CharacterLine]:
    """Fixed lines for committed events; returning to a room yields no arrival line."""
    texts = content.narrative["event_lines"]
    return [
        CharacterLine(id=event.event_id, text=texts[event.narrative_key])
        for event in events
        if event.narrative_key in texts and (event.type != "room_entered" or first_visit)
    ]
