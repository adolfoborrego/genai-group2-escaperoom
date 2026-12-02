"""Canonical server-side game state for one game session."""

from dataclasses import dataclass, field
from typing import Literal


@dataclass(frozen=True)
class GameEvent:
    event_id: str
    type: str
    room_id: str
    subject_id: str | None
    narrative_key: str


@dataclass(frozen=True)
class GameState:
    game_id: str
    status: Literal["playing", "completed"] = "playing"
    current_room: str = "room_01"
    visited_rooms: tuple[str, ...] = ("room_01",)
    inventory: tuple[str, ...] = ()
    inspected_hotspots: tuple[str, ...] = ()
    journal_entries: tuple[str, ...] = ()
    puzzles: dict[str, bool] = field(default_factory=lambda: {"r1": False, "r2": False, "r3": False})
    attempts: dict[str, int] = field(default_factory=lambda: {"r1": 0, "r2": 0, "r3": 0})
    hint_levels: dict[str, int] = field(default_factory=lambda: {"room_01": 0, "room_02": 0, "room_03": 0})
    events: tuple[GameEvent, ...] = ()
    ending_id: str | None = None


def initial_state(game_id: str) -> GameState:
    return GameState(
        game_id=game_id,
        events=(GameEvent("evt-1", "game_started", "room_01", None, "game.started"),),
    )
