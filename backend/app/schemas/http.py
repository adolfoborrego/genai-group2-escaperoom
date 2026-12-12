"""Public REST DTOs. No canonical state model is exposed here."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field


RequestId = Annotated[str, Field(min_length=1, max_length=80)]


class StrictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EmptyRequest(StrictRequest):
    pass


class InteractRequest(StrictRequest):
    object_id: RequestId
    action: RequestId


class PuzzleRequest(StrictRequest):
    puzzle_id: RequestId
    answer: str = Field(min_length=1, max_length=64)


class MoveRequest(StrictRequest):
    room_id: RequestId


class HintRequest(StrictRequest):
    room_id: RequestId


class EndingRequest(StrictRequest):
    choice: RequestId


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


class EndingView(BaseModel):
    id: str
    title: str
    narrative: str


class CharacterLine(BaseModel):
    id: str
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
    hint_text: str | None = None
    objective: str
    ending_id: str | None
    ending: EndingView | None = None


class HotspotView(BaseModel):
    id: str
    label: str
    alt_text: str
    actions: list[Literal["inspect", "collect", "use", "move"]]
    enabled: bool
    asset_id: str | None
    target_room_id: str | None = None


class SceneStatus(BaseModel):
    text: str
    complete: bool


class MapRoomView(BaseModel):
    room_id: str
    name: str
    enabled: bool
    current: bool


class EndingChoiceView(BaseModel):
    id: Literal["cooperate", "shutdown", "force_exit"]
    label: str
    requires_confirmation: bool
    enabled: bool
    confirmation_text: str | None = None
    unavailable_text: str | None = None


class Scene(BaseModel):
    room_id: str
    name: str
    status: SceneStatus
    map: list[MapRoomView]
    background_asset_id: str
    hotspots: list[HotspotView]
    available_ending_choices: list[EndingChoiceView]


class PublicEvent(BaseModel):
    type: str
    subject_id: str | None


class PuzzleInteraction(BaseModel):
    kind: Literal["puzzle"]
    puzzle_id: str
    input_kind: Literal["four_digit_pin", "relay_sequence", "keyword_triplet"]
    title: str
    prompt: str
    input_label: str
    placeholder: str
    submit_label: str
    options: list[str] | None = None
    warning: str | None = None


class EndingChoiceInteraction(BaseModel):
    kind: Literal["ending_choice"]
    title: str
    prompt: str


InteractionView = Annotated[PuzzleInteraction | EndingChoiceInteraction, Field(discriminator="kind")]


class StateResponse(BaseModel):
    state: PublicState
    scene: Scene


class GameViewResponse(StateResponse):
    """A state change, with the fixed lines of its committed events."""

    character_lines: list[CharacterLine] | None = None


class StartResponse(GameViewResponse):
    game_id: str


class InteractResponse(GameViewResponse):
    feedback: str
    interaction: InteractionView | None = None
    journal_entries: list[JournalView] | None = None
    events: list[PublicEvent] | None = None


class PuzzleResponse(GameViewResponse):
    correct: bool
    feedback: str
    events: list[PublicEvent] | None = None


class MoveResponse(GameViewResponse):
    events: list[PublicEvent] | None = None


class EndingResponse(GameViewResponse):
    ending: EndingView


class HintResponse(BaseModel):
    hint_level: int
    hint_text: str
    state: PublicState


class ChatResponse(BaseModel):
    reply: str
    ai_mode: Literal["mock", "live", "fallback", "filtered"] = "mock"
