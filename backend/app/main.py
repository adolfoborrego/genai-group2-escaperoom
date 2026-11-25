"""FastAPI entry point for the Room 1 MVP."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.app.ai.service import DoctorVictorService
from backend.app.ai.settings import AISettings
from backend.app.api.routes import router
from backend.app.game.engine import GameError
from backend.app.storage.memory import InMemorySessionStore


def create_app() -> FastAPI:
    app = FastAPI(title="AI Containment — Room 1 MVP", version="0.1.0")
    app.state.sessions = InMemorySessionStore()
    settings = AISettings.from_env()
    app.state.doctor_victor = DoctorVictorService(settings.make_provider(), "mock" if settings.provider == "mock" else "live")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    @app.exception_handler(GameError)
    async def game_error(_: Request, exc: GameError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"error": {"code": exc.code, "message": exc.message}})

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(router)
    return app


app = create_app()
