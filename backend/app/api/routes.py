"""REST routes. The game engine owns all progress changes."""

import logging

from typing import Any

from fastapi import APIRouter, Depends, Request

from backend.app.ai.service import DoctorVictorService
from backend.app.content.loader import load_content
from backend.app.game import engine
from backend.app.game.projection import character_lines, ending_view, journal_views, public_events, public_state, scene
from backend.app.game.state import GameState
from backend.app.schemas.http import (
    ChatRequest,
    ChatResponse,
    EmptyRequest,
    EndingRequest,
    EndingResponse,
    GameViewResponse,
    HintRequest,
    HintResponse,
    InteractRequest,
    InteractResponse,
    MoveRequest,
    MoveResponse,
    PuzzleRequest,
    PuzzleResponse,
    StartResponse,
    StateResponse,
)
from backend.app.storage.memory import InMemorySessionStore


router = APIRouter(prefix="/api/game", tags=["game"])
logger = logging.getLogger("uvicorn.error.doctor_victor.api")


def sessions(request: Request) -> InMemorySessionStore:
    return request.app.state.sessions


def character_service(request: Request) -> DoctorVictorService:
    return request.app.state.doctor_victor


def _view(state: GameState) -> dict[str, Any]:
    content = load_content()
    return {"state": public_state(state, content), "scene": scene(state, content)}


def _opening(state: GameState) -> dict[str, Any]:
    return {**_view(state), "character_lines": character_lines(load_content(), state.events) or None}


def _committed(result: engine.Transition) -> dict[str, Any]:
    lines = character_lines(load_content(), result.events, result.first_visit)
    return {**_view(result.state), "character_lines": lines or None}


@router.post("/start", response_model=StartResponse, response_model_exclude_none=True, status_code=201)
def start(_: EmptyRequest, store: InMemorySessionStore = Depends(sessions)) -> StartResponse:
    state = store.create()
    return StartResponse(game_id=state.game_id, **_opening(state))


@router.get("/{game_id}/state", response_model=StateResponse, response_model_exclude_none=True)
def get_state(game_id: str, store: InMemorySessionStore = Depends(sessions)) -> StateResponse:
    return StateResponse(**_view(store.get(game_id)))


@router.post("/{game_id}/interact", response_model=InteractResponse, response_model_exclude_none=True)
def interact(game_id: str, body: InteractRequest, store: InMemorySessionStore = Depends(sessions)) -> InteractResponse:
    content = load_content()
    result = store.apply(game_id, lambda state: engine.interact(state, content, body.object_id, body.action))
    return InteractResponse(
        feedback=result.feedback,
        interaction=result.interaction,
        journal_entries=journal_views(content, result.journal_entry_ids) or None,
        events=public_events(result.events) or None,
        **_committed(result),
    )


@router.post("/{game_id}/puzzle/submit", response_model=PuzzleResponse, response_model_exclude_none=True)
def submit_puzzle(game_id: str, body: PuzzleRequest, store: InMemorySessionStore = Depends(sessions)) -> PuzzleResponse:
    content = load_content()
    result = store.apply(game_id, lambda state: engine.submit_puzzle(state, content, body.puzzle_id, body.answer))
    assert result.correct is not None
    return PuzzleResponse(
        correct=result.correct,
        feedback=result.feedback,
        events=public_events(result.events) or None,
        **_committed(result),
    )


@router.post("/{game_id}/move", response_model=MoveResponse, response_model_exclude_none=True)
def move(game_id: str, body: MoveRequest, store: InMemorySessionStore = Depends(sessions)) -> MoveResponse:
    content = load_content()
    result = store.apply(game_id, lambda state: engine.move(state, content, body.room_id))
    return MoveResponse(events=public_events(result.events) or None, **_committed(result))


@router.post("/{game_id}/hint", response_model=HintResponse, response_model_exclude_none=True)
def hint(game_id: str, body: HintRequest, store: InMemorySessionStore = Depends(sessions)) -> HintResponse:
    content = load_content()
    result = store.apply(game_id, lambda state: engine.request_hint(state, content, body.room_id))
    assert result.hint_text is not None
    return HintResponse(
        hint_level=result.state.hint_levels[body.room_id],
        hint_text=result.hint_text,
        state=public_state(result.state, content),
    )


@router.post("/{game_id}/ending", response_model=EndingResponse, response_model_exclude_none=True)
def ending(game_id: str, body: EndingRequest, store: InMemorySessionStore = Depends(sessions)) -> EndingResponse:
    content = load_content()
    result = store.apply(game_id, lambda state: engine.choose_ending(state, content, body.choice))
    view = ending_view(result.state, content)
    assert view is not None
    return EndingResponse(ending=view, **_committed(result))


@router.post("/{game_id}/chat", response_model=ChatResponse)
def chat(game_id: str, body: ChatRequest, store: InMemorySessionStore = Depends(sessions),
         character: DoctorVictorService = Depends(character_service)) -> ChatResponse:
    logger.info("Doctor Victor chat received: game_id=%s message_length=%d", game_id, len(body.message))
    epoch = character.epoch(game_id)  # before the state, so a reset in between makes the reply stale
    state = store.get(game_id)
    engine.ensure_playing(state)
    result = character.reply(state, body.message)  # no session lock while the provider works

    def remember(current: GameState) -> None:
        engine.ensure_playing(current)
        if not character.remember(game_id, body.message, result.reply, epoch):
            raise engine.GameError("SESSION_RESET", "The game was reset before the reply arrived.", 409)

    store.read(game_id, remember)  # no reset or ending can land between the check and the append
    return ChatResponse(reply=result.reply, ai_mode=result.ai_mode)


@router.post("/{game_id}/reset", response_model=GameViewResponse, response_model_exclude_none=True)
def reset(game_id: str, _: EmptyRequest, store: InMemorySessionStore = Depends(sessions),
          character: DoctorVictorService = Depends(character_service)) -> GameViewResponse:
    content = load_content()

    def restart(state: GameState) -> GameState:
        character.clear(game_id)
        return engine.reset(state, content)

    return GameViewResponse(**_opening(store.reset(game_id, restart)))
