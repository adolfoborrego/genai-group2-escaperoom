"""Bounded per-session dialogue memory, separate from canonical GameState."""

from collections import deque
from threading import RLock


class ConversationMemory:
    def __init__(self, max_turns: int = 8):
        if not 1 <= max_turns <= 16:
            raise ValueError("max_turns outside supported bounds")
        self._turns: dict[str, deque[tuple[str, str]]] = {}
        self._max_turns = max_turns
        self._lock = RLock()

    def recent(self, game_id: str) -> tuple[tuple[str, str], ...]:
        with self._lock:
            return tuple(self._turns.get(game_id, ()))

    def append(self, game_id: str, player: str, dialogue: str) -> None:
        with self._lock:
            turns = self._turns.setdefault(game_id, deque(maxlen=self._max_turns))
            turns.append((player[:500], dialogue[:600]))

    def clear(self, game_id: str) -> None:
        with self._lock:
            self._turns.pop(game_id, None)
