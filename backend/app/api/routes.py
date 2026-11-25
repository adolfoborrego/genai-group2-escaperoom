"""Room 1 REST routes. The game engine owns all progress changes."""

from fastapi import APIRouter, Depends, Request

from backend.app.ai.service import DoctorVictorService
from backend.app.content.loader import room_one
from backend.app.game import engine
from backend.app.game.projection import journal_view, public_events, public_state, scene
from backend.app.schemas.http import (
    ChatRequest,
    ChatResponse,
    EmptyRequest,
    HintRequest,
    HintResponse,
    InteractRequest,
    InteractResponse,
    MoveRequest,
    PuzzleRequest,
    PuzzleResponse,
    StartResponse,
    StateResponse,
)
from backend.app.storage.memory import InMemorySessionStore


router = APIRouter(prefix="/api/game", tags=["game"])


def sessions(request: Request) -> InMemorySessionStore:
    return request.app.state.sessions


def character_service(request: Request) -> DoctorVictorService:
    return request.app.state.doctor_victor


@router.post("/start", response_model=StartResponse, response_model_exclude_none=True, status_code=201)
def start(_: EmptyRequest, store: InMemorySessionStore = Depends(sessions)) -> StartResponse:
    state = store.create()
    content = room_one()
    return StartResponse(game_id=state.game_id, state=public_state(state, content), scene=scene(state, content))


@router.get("/{game_id}/state", response_model=StateResponse, response_model_exclude_none=True)
def get_state(game_id: str, store: InMemorySessionStore = Depends(sessions)) -> StateResponse:
    state = store.get(game_id)
    content = room_one()
    return StateResponse(state=public_state(state, content), scene=scene(state, content))


@router.post("/{game_id}/interact", response_model=InteractResponse, response_model_exclude_none=True)
def interact(game_id: str, body: InteractRequest, store: InMemorySessionStore = Depends(sessions)) -> InteractResponse:
    content = room_one()
    result = store.apply(game_id, lambda state: engine.interact(state, content, body.object_id, body.action))
    return InteractResponse(
        state=public_state(result.state, content),
        feedback=result.feedback,
        interaction=result.interaction,
        journal_entry=journal_view(content, result.journal_entry_id) if result.journal_entry_id else None,
        events=public_events(result.events) if result.events else None,
    )


@router.post("/{game_id}/puzzle/submit", response_model=PuzzleResponse, response_model_exclude_none=True)
def submit_puzzle(game_id: str, body: PuzzleRequest, store: InMemorySessionStore = Depends(sessions)) -> PuzzleResponse:
    content = room_one()
    result = store.apply(game_id, lambda state: engine.submit_puzzle(state, content, body.puzzle_id, body.answer))
    assert result.correct is not None
    return PuzzleResponse(
        correct=result.correct,
        feedback=result.feedback,
        state=public_state(result.state, content),
        events=public_events(result.events) if result.events else None,
    )


@router.post("/{game_id}/move", response_model=StateResponse, response_model_exclude_none=True)
def move(game_id: str, body: MoveRequest, store: InMemorySessionStore = Depends(sessions)) -> StateResponse:
    content = room_one()
    result = store.apply(game_id, lambda state: engine.move(state, body.room_id))
    return StateResponse(state=public_state(result.state, content), scene=scene(result.state, content))


@router.post("/{game_id}/hint", response_model=HintResponse, response_model_exclude_none=True)
def hint(game_id: str, body: HintRequest, store: InMemorySessionStore = Depends(sessions)) -> HintResponse:
    content = room_one()
    result = store.apply(game_id, lambda state: engine.request_hint(state, content, body.room_id))
    assert result.hint_text is not None
    return HintResponse(hint_level=result.state.hint_levels["room_01"], hint_text=result.hint_text, state=public_state(result.state, content))


@router.post("/{game_id}/chat", response_model=ChatResponse)
def chat(game_id: str, body: ChatRequest, store: InMemorySessionStore = Depends(sessions),
         character: DoctorVictorService = Depends(character_service)) -> ChatResponse:
    state = store.get(game_id)
    result = character.chat(state, body.message)
    return ChatResponse(reply=result.reply, ai_mode=result.ai_mode)


@router.post("/{game_id}/reset", response_model=StateResponse, response_model_exclude_none=True)
def reset(game_id: str, _: EmptyRequest, store: InMemorySessionStore = Depends(sessions),
          character: DoctorVictorService = Depends(character_service)) -> StateResponse:
    state = store.reset(game_id, engine.reset)
    character.clear(game_id)
    content = room_one()
    return StateResponse(state=public_state(state, content), scene=scene(state, content))
