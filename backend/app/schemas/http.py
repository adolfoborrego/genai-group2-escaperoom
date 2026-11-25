"""Public Room 1 REST DTOs. No canonical state model is exposed here."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class StrictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EmptyRequest(StrictRequest):
    pass


class InteractRequest(StrictRequest):
    object_id: str = Field(min_length=1, max_length=80)
    action: Literal["inspect", "collect", "use"]


class PuzzleRequest(StrictRequest):
    puzzle_id: str = Field(min_length=1, max_length=80)
    answer: str = Field(min_length=1, max_length=64)


class MoveRequest(StrictRequest):
    room_id: str = Field(min_length=1, max_length=80)


class HintRequest(StrictRequest):
    room_id: str = Field(min_length=1, max_length=80)


class ChatRequest(StrictRequest):
    message: str = Field(min_length=1, max_length=500)


class InventoryView(BaseModel):
    id: str
    label: str
    description: str
    asset_id: str | None


class JournalView(BaseModel):
    id: str
    title: str
    text: str


class PublicState(BaseModel):
    game_id: str
    status: Literal["playing", "completed"]
    current_room: str
    visited_rooms: list[str]
    inventory: list[InventoryView]
    journal_entries: list[JournalView]
    puzzles: dict[str, bool]
    hint_level: int
    objective: str
    ending_id: str | None


class HotspotView(BaseModel):
    id: str
    label: str
    alt_text: str
    actions: list[Literal["inspect", "collect", "use", "move"]]
    enabled: bool
    asset_id: str | None
    target_room_id: str | None = None


class Scene(BaseModel):
    room_id: str
    background_asset_id: str
    hotspots: list[HotspotView]
    available_ending_choices: list[dict[str, str | bool]]


class PublicEvent(BaseModel):
    type: str
    subject_id: str | None


class InteractionView(BaseModel):
    kind: Literal["puzzle"]
    puzzle_id: str
    input_kind: Literal["four_digit_pin"]
    prompt: str


class StartResponse(BaseModel):
    game_id: str
    state: PublicState
    scene: Scene


class StateResponse(BaseModel):
    state: PublicState
    scene: Scene


class InteractResponse(BaseModel):
    state: PublicState
    feedback: str
    interaction: InteractionView | None = None
    journal_entry: JournalView | None = None
    events: list[PublicEvent] | None = None


class PuzzleResponse(BaseModel):
    correct: bool
    feedback: str
    state: PublicState
    events: list[PublicEvent] | None = None


class HintResponse(BaseModel):
    hint_level: int
    hint_text: str
    state: PublicState


class ChatResponse(BaseModel):
    reply: str
    ai_mode: Literal["mock", "live", "fallback"] = "mock"
