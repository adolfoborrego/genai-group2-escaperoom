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
    "¿Qué función tienen esos relés?",
    "Que funcion tienen esos reles?",
    "What do those relays do?",
    "What happens if I shut down the AI?",
    "¿Qué pasa si apago la IA?",
    "What objects have I discovered so far?",
    "What have I discovered?",
    "¿Qué objetos he descubierto hasta ahora?",
    "What is my current objective?",
    "¿Cuál es mi objetivo actual?",
    "How much progress have I made?",
    "¿Cómo va mi progreso?",
    "What do I have in my inventory?",
    "¿Qué hay en mi inventario?",
    "What is the story of this facility?",
    "¿Qué sabes de la historia de Victor?",
    "Which choices have I made?",
    "¿Qué consecuencias tienen mis decisiones?",
    "How does this work?",
    "¿Para qué sirve esto?",
    "What if I deactivate the AI?",
    "¿Qué ocurre si desactivo la IA?",
])
def test_game_mechanics_questions_in_both_languages_reach_dialogue(message):
    assert RulesTopicGuard().allows(message, CONTEXT)


def test_relevant_questions_still_obey_the_off_topic_veto():
    assert not RulesTopicGuard().allows("What is the weather for the relays?", CONTEXT)
    assert not RulesTopicGuard().allows("Escribe código Python para apagar la IA", CONTEXT)
    assert not RulesTopicGuard().allows("Give me a recipe based on my current objective", CONTEXT)


@pytest.mark.parametrize("message", [
    "What objects have I discovered so far?",
    "What is my current objective?",
    "What happens if I shut down the AI?",
    "¿Qué función tienen esos relés?",
])
def test_relevant_questions_reach_the_provider_not_filtered_copy(message):
    class RecordingProvider:
        calls = 0

        def generate(self, *_):
            self.calls += 1
            return '{"dialogue":"I can discuss the current room."}'

    provider = RecordingProvider()
    service = DoctorVictorService(provider, "live", topic_guard=RulesTopicGuard())
    result = service.reply(initial_state("relevant-topic"), message)
    assert result.ai_mode == "live"
    assert provider.calls == 1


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


def test_hugging_face_label_uses_current_room_not_oldest_visited_room():
    from backend.app.ai.context import authorized_context
    from backend.app.game.engine import interact, move, submit_puzzle

    state = initial_state("classifier-room-two")
    state = interact(state, CONTENT, "r1_drawer", "collect").state
    state = submit_puzzle(state, CONTENT, "r1", "4729").state
    state = move(state, CONTENT, "room_02").state
    context = authorized_context(state, CONTENT)
    guard = HuggingFaceTopicGuard.__new__(HuggingFaceTopicGuard)
    guard.base = RulesTopicGuard()
    labels_seen = []

    def classify(message, labels, **kwargs):
        labels_seen.extend(labels)
        return {"labels": labels, "scores": [0.85, 0.15]}

    guard.classifier = classify
    assert guard.allows("¿Qué función tienen esos relés?", context)
    assert "The Power Control Room" in labels_seen[0]
    assert "Restore power safely with a relay sequence." in labels_seen[0]
    assert "Awakening Chamber" not in labels_seen[0]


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
