"""Bounded per-session dialogue memory, separate from canonical GameState."""

from collections import deque
from threading import RLock


class ConversationMemory:
    def __init__(self, max_turns: int = 8):
        if not 1 <= max_turns <= 16:
            raise ValueError("max_turns outside supported bounds")
        self._turns: dict[str, deque[tuple[str, str]]] = {}
        self._epochs: dict[str, int] = {}
        self._max_turns = max_turns
        self._lock = RLock()

    def recent(self, game_id: str) -> tuple[tuple[str, str], ...]:
        with self._lock:
            return tuple(self._turns.get(game_id, ()))

    def epoch(self, game_id: str) -> int:
        """Changes on every ``clear``; a turn prepared in an older epoch is stale."""
        with self._lock:
            return self._epochs.get(game_id, 0)

    def append(self, game_id: str, player: str, dialogue: str, epoch: int) -> bool:
        """Store a turn unless the memory was cleared since ``epoch`` was read."""
        with self._lock:
            if epoch != self._epochs.get(game_id, 0):
                return False
            turns = self._turns.setdefault(game_id, deque(maxlen=self._max_turns))
            turns.append((player[:500], dialogue[:600]))
            return True

    def clear(self, game_id: str) -> None:
        with self._lock:
            self._turns.pop(game_id, None)
            self._epochs[game_id] = self._epochs.get(game_id, 0) + 1
