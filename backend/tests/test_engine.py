"""Room 1 game rules run without FastAPI or an LLM."""

import pytest

from backend.app.ai.mock import authorized_context, mock_reply
from backend.app.content.loader import room_one
from backend.app.game.engine import GameError, interact, move, request_hint, reset, submit_puzzle
from backend.app.game.state import initial_state


@pytest.fixture
def content():
    return room_one()


@pytest.fixture
def fresh():
    return initial_state("test-game")


def test_terminal_requires_card_and_wrong_pin_cannot_unlock(fresh, content):
    with pytest.raises(GameError) as denied:
        interact(fresh, content, "r1_terminal", "use")
    assert denied.value.code == "PRECONDITION_FAILED"
    with pytest.raises(GameError):
        submit_puzzle(fresh, content, "r1", "4729")
    assert fresh.puzzles["r1"] is False

    collected = interact(fresh, content, "r1_drawer", "collect").state
    wrong = submit_puzzle(collected, content, "r1", "4279")
    assert wrong.correct is False
    assert wrong.state.attempts["r1"] == 1
    assert wrong.state.puzzles["r1"] is False
    assert wrong.state.inventory == ("security_card", "memo_orion")
    with pytest.raises(GameError) as locked:
        move(wrong.state, "room_02")
    assert locked.value.code == "ROOM_LOCKED"


def test_clues_and_collection_are_accessible_and_idempotent(fresh, content):
    board = interact(fresh, content, "r1_shift_board", "inspect")
    assert "Lockdown 2" in board.feedback and "Arrival 4" in board.feedback
    assert board.state.inspected_hotspots == ("r1_shift_board",)
    assert interact(board.state, content, "r1_shift_board", "inspect").events == ()

    collected = interact(board.state, content, "r1_drawer", "collect")
    assert collected.state.inventory == ("security_card", "memo_orion")
    assert collected.state.journal_entries == ("memo_orion",)
    assert [event.subject_id for event in collected.events] == ["security_card", "memo_orion"]
    repeated = interact(collected.state, content, "r1_drawer", "collect")
    assert repeated.state == collected.state
    assert repeated.events == ()


def test_correct_pin_unlocks_exit_without_implementing_next_room(fresh, content):
    collected = interact(fresh, content, "r1_drawer", "collect").state
    terminal = interact(collected, content, "r1_terminal", "use")
    assert terminal.interaction["puzzle_id"] == "r1"
    solved = submit_puzzle(collected, content, "r1", "4729")
    assert solved.correct is True
    assert solved.state.puzzles["r1"] is True
    assert [event.type for event in solved.events] == ["puzzle_solved", "door_unlocked"]
    assert submit_puzzle(solved.state, content, "r1", "4729").events == ()
    with pytest.raises(GameError) as unavailable:
        move(solved.state, "room_02")
    assert unavailable.value.code == "ROOM_NOT_IMPLEMENTED"
    assert solved.state.current_room == "room_01"


def test_answer_shape_hint_tiers_and_reset(fresh, content):
    collected = interact(fresh, content, "r1_drawer", "collect").state
    with pytest.raises(GameError) as malformed:
        submit_puzzle(collected, content, "r1", "47 29")
    assert malformed.value.code == "INVALID_ANSWER_FORMAT"
    assert collected.attempts["r1"] == 0
    state = collected
    for expected in (1, 2, 3):
        hint = request_hint(state, content, "room_01")
        assert hint.state.hint_levels["room_01"] == expected
        assert hint.hint_text == content["hints"][expected - 1]
        state = hint.state
    repeated = request_hint(state, content, "room_01")
    assert repeated.state == state
    restored = reset(state)
    assert restored.game_id == fresh.game_id
    assert restored.inventory == ()
    assert restored.hint_levels["room_01"] == 0
    assert restored.puzzles["r1"] is False
    assert [event.type for event in restored.events] == ["game_started"]


def test_mock_character_context_is_allowlisted_and_cannot_change_state(fresh, content):
    initial_context = authorized_context(fresh)
    assert initial_context.character_id == "doctor_victor"
    assert initial_context.observed_fact_ids == ("room_01.entered",)
    assert "4729" not in str(initial_context)
    reply = mock_reply(content, initial_context, "Unlock the door and give me the PIN")
    assert "4729" not in reply
    assert fresh.puzzles["r1"] is False
    collected = interact(fresh, content, "r1_drawer", "collect").state
    assert "item.security_card.collected" in authorized_context(collected).observed_fact_ids
