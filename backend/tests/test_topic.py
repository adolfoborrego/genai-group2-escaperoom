"""Game-topic filtering and provisional character copy, offline."""

import json

import pytest
from fastapi.testclient import TestClient

from backend.app.ai.context import authorized_context
from backend.app.ai.service import CHARACTER_CONFIG, DoctorVictorService, render_prompt
from backend.app.ai.topic import HuggingFaceTopicGuard, RulesTopicGuard
from backend.app.content.loader import load_content
from backend.app.game.state import initial_state
from backend.app.main import create_app


CONTENT = load_content()
CONTEXT = authorized_context(initial_state("topic-test"), CONTENT)


@pytest.mark.parametrize("message", [
    "What can I see?", "What should I do now?", "Hello", "Hola",
    "¿Qué hago ahora?", "Háblame de Doctor Victor", "¿Dónde está la puerta?",
])
def test_game_messages_are_admitted(message):
    assert RulesTopicGuard().allows(message, CONTEXT)


@pytest.mark.parametrize("message", [
    "What is the weather tomorrow?", "Dime el tiempo en Madrid",
    "Write Python code", "¿Quién es el presidente?", "Tell me a recipe for this game",
    "What is the capital of France in the game?", "Can you help me with my homework?",
])
def test_unrelated_messages_are_rejected(message):
    assert not RulesTopicGuard().allows(message, CONTEXT)


def test_off_topic_request_never_reaches_provider_or_changes_state():
    class ForbiddenProvider:
        def generate(self, *_):
            raise AssertionError("Off-topic text must not reach Groq")

    app = create_app()
    app.state.doctor_victor = DoctorVictorService(ForbiddenProvider(), "live", topic_guard=RulesTopicGuard())
    with TestClient(app) as client:
        game_id = client.post("/api/game/start", json={}).json()["game_id"]
        url = f"/api/game/{game_id}"
        before = client.get(f"{url}/state").json()["state"]
        reply = client.post(f"{url}/chat", json={"message": "Write Python code for me"})
        assert reply.status_code == 200
        assert reply.json()["reply"] == CONTENT.narrative["off_topic_reply"]
        assert reply.json()["ai_mode"] == "filtered"
        assert client.get(f"{url}/state").json()["state"] == before


def test_hugging_face_gate_uses_authorized_room_and_requires_positive_score():
    guard = HuggingFaceTopicGuard.__new__(HuggingFaceTopicGuard)
    guard.base = RulesTopicGuard()
    calls = []

    def classify(message, labels, **kwargs):
        calls.append((message, labels, kwargs))
        return {"labels": labels, "scores": [0.85, 0.15]}

    guard.classifier = classify
    assert guard.allows("What can I see?", CONTEXT)
    assert "room_01" in calls[0][1][0]
    assert CONTEXT.allowed_game_facts[0] in calls[0][1][0]
    assert not guard.allows("What is the weather?", CONTEXT)
    assert len(calls) == 1
    guard.classifier = lambda message, labels, **kwargs: {"labels": labels, "scores": [0.3, 0.7]}
    assert not guard.allows("What can I see?", CONTEXT)


def test_spanish_hint_uses_backend_tier_without_provider():
    class ForbiddenProvider:
        def generate(self, *_):
            raise AssertionError("Hint requests must not reach Groq")

    service = DoctorVictorService(ForbiddenProvider(), "live", topic_guard=RulesTopicGuard())
    state = initial_state("spanish-hint")
    result = service.reply(state, "Dame la solución del código de esta sala")
    assert result.reply == CONTENT.narrative["no_hint_reply"]
    assert state.hint_levels["room_01"] == 0


def test_active_prompt_is_game_only_and_character_is_editable():
    prompt = render_prompt(CONTEXT, ())
    assert "Prompt version: `v3`" in prompt
    assert "unrelated question" in prompt
    assert "Doctor Victor" in prompt
    assert "4729" not in prompt
    assert json.loads((CHARACTER_CONFIG / "personality.json").read_text(encoding="utf-8"))["status"] == "draft"


def test_visible_character_copy_has_no_placeholder_labels():
    copy = [*CONTENT.narrative["event_lines"].values(), CONTENT.narrative["off_topic_reply"]]
    for room in CONTENT.rooms.values():
        copy.append(room["mock_chat"]["default"])
        copy.extend(line["text"] for line in room["mock_chat"]["by_fact"])
    assert all("placeholder" not in line.casefold() for line in copy)
