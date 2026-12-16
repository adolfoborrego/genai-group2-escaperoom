"""Groq preset and HTTP contract tests without a live account or network."""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.app.ai.settings import AISettings, GROQ_CHAT_COMPLETIONS_URL, GROQ_DEFAULT_MODEL
from backend.app.main import create_app


def test_key_selects_groq_when_provider_not_set(monkeypatch):
    monkeypatch.delenv("DOCTOR_VICTOR_PROVIDER")
    monkeypatch.setenv("GROQ_API_KEY", "test-only-key")
    assert AISettings.from_env().provider == "groq"


def test_explicit_mock_overrides_local_key(monkeypatch):
    monkeypatch.setenv("DOCTOR_VICTOR_PROVIDER", "mock")
    monkeypatch.setenv("GROQ_API_KEY", "test-only-key")
    assert AISettings.from_env().provider == "mock"


def test_groq_preset_uses_backend_key_and_bounded_defaults(monkeypatch):
    monkeypatch.setenv("DOCTOR_VICTOR_PROVIDER", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "test-only-key")
    monkeypatch.delenv("DOCTOR_VICTOR_MODEL", raising=False)
    monkeypatch.setenv("DOCTOR_VICTOR_API_URL", "https://example.invalid/ignored")
    settings = AISettings.from_env()
    provider = settings.make_provider()
    assert settings.model == GROQ_DEFAULT_MODEL
    assert settings.endpoint == GROQ_CHAT_COMPLETIONS_URL
    assert provider.api_key == "test-only-key"
    assert provider.reasoning_effort == "low"
    assert settings.timeout_seconds == 15
    assert settings.max_output_tokens == 384


def test_groq_missing_key_fails_before_backend_starts(monkeypatch):
    monkeypatch.setenv("DOCTOR_VICTOR_PROVIDER", "groq")
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with pytest.raises(ValueError, match="GROQ_API_KEY"):
        AISettings.from_env().make_provider()


def test_groq_model_override_does_not_force_reasoning_on_other_models(monkeypatch):
    monkeypatch.setenv("DOCTOR_VICTOR_PROVIDER", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "test-only-key")
    monkeypatch.setenv("DOCTOR_VICTOR_MODEL", "qwen/qwen3.8-27b")
    provider = AISettings.from_env().make_provider()
    assert provider.model == "qwen/qwen3.8-27b"
    assert provider.reasoning_effort is None


@pytest.mark.parametrize("status,expected_mode", [(200, "live"), (429, "fallback")])
def test_groq_chat_contract_and_rate_limit_fallback(monkeypatch, status, expected_mode):
    monkeypatch.setenv("DOCTOR_VICTOR_PROVIDER", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "test-only-key")
    monkeypatch.delenv("DOCTOR_VICTOR_MODEL", raising=False)
    requests = []

    def handle(request):
        requests.append(request)
        assert str(request.url) == GROQ_CHAT_COMPLETIONS_URL
        assert request.headers["authorization"] == "Bearer test-only-key"
        body = json.loads(request.content)
        assert body["model"] == GROQ_DEFAULT_MODEL
        assert body["response_format"] == {"type": "json_object"}
        assert body["reasoning_effort"] == "low"
        assert body["max_tokens"] == 384
        assert body["messages"][1] == {"role": "user", "content": "What can I see?"}
        assert "4729" not in body["messages"][0]["content"]
        if status == 429:
            return httpx.Response(429, json={"error": {"message": "rate limit"}})
        return httpx.Response(200, json={"choices": [{"message": {"content": '{"dialogue":"The chamber is ready for inspection."}'}}]})

    original_client = httpx.Client
    monkeypatch.setattr("backend.app.ai.providers.httpx.Client",
                        lambda **kwargs: original_client(transport=httpx.MockTransport(handle), **kwargs))
    with TestClient(create_app()) as client:
        game_id = client.post("/api/game/start", json={}).json()["game_id"]
        state_url = f"/api/game/{game_id}/state"
        before = client.get(state_url).json()["state"]
        reply = client.post(f"/api/game/{game_id}/chat", json={"message": "What can I see?"})
        assert reply.status_code == 200
        assert reply.json()["ai_mode"] == expected_mode
        assert client.get(state_url).json()["state"] == before
    assert len(requests) == 1
