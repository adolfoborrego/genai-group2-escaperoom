"""Single-process session store with atomic state replacement."""

from collections.abc import Callable
from threading import RLock
from uuid import uuid4

from backend.app.game.engine import GameError, Transition
from backend.app.game.state import GameState, initial_state


class InMemorySessionStore:
    def __init__(self) -> None:
        self._sessions: dict[str, GameState] = {}
        self._lock = RLock()

    def create(self) -> GameState:
        with self._lock:
            state = initial_state(str(uuid4()))
            self._sessions[state.game_id] = state
            return state

    def get(self, game_id: str) -> GameState:
        with self._lock:
            try:
                return self._sessions[game_id]
            except KeyError as exc:
                raise GameError("GAME_NOT_FOUND", "Game session not found.", 404) from exc

    def apply(self, game_id: str, action: Callable[[GameState], Transition]) -> Transition:
        with self._lock:
            state = self.get(game_id)
            result = action(state)
            self._sessions[game_id] = result.state
            return result

    def reset(self, game_id: str, resetter: Callable[[GameState], GameState]) -> GameState:
        with self._lock:
            state = resetter(self.get(game_id))
            self._sessions[game_id] = state
            return state
