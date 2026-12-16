"""Provider adapters; neither accepts nor returns game-state mutations."""

import json
import logging
from dataclasses import dataclass
from typing import Protocol
from urllib.parse import urlsplit

import httpx

from backend.app.content.loader import GameContent, load_content

from .context import AuthorizedCharacterContext


logger = logging.getLogger("uvicorn.error.doctor_victor.provider")


class DialogueProvider(Protocol):
    def generate(self, system_prompt: str, player_message: str, context: AuthorizedCharacterContext) -> str: ...


@dataclass(frozen=True)
class MockProvider:
    """Deterministic lines from the current room's ``mock_chat`` table."""

    content: GameContent | None = None

    def generate(self, system_prompt: str, player_message: str, context: AuthorizedCharacterContext) -> str:
        table = (self.content or load_content()).room(context.room_id)["mock_chat"]
        line = next((entry["text"] for entry in table["by_fact"] if entry["fact"] in context.observed_fact_ids),
                    table["default"])
        return json.dumps({"dialogue": line})


@dataclass(frozen=True)
class OpenAICompatibleProvider:
    endpoint: str
    model: str
    api_key: str
    timeout_seconds: float
    max_output_tokens: int
    reasoning_effort: str | None = None

    def generate(self, system_prompt: str, player_message: str, context: AuthorizedCharacterContext) -> str:
        body = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": player_message},
            ],
            "max_tokens": self.max_output_tokens,
            "temperature": 0.4,
            "response_format": {"type": "json_object"},
        }
        if self.reasoning_effort is not None:
            body["reasoning_effort"] = self.reasoning_effort
        logger.info("LLM request sent: model=%s host=%s", self.model, urlsplit(self.endpoint).hostname)
        with httpx.Client(timeout=self.timeout_seconds) as client:
            response = client.post(
                self.endpoint,
                headers={"Authorization": f"Bearer {self.api_key}"},
                json=body,
            )
            logger.info("LLM HTTP response received: status=%d model=%s", response.status_code, self.model)
            response.raise_for_status()
            payload = response.json()
        answer = payload["choices"][0]["message"]["content"]
        if not isinstance(answer, str):
            raise ValueError("Provider returned non-text content")
        logger.info("LLM dialogue received: characters=%d model=%s", len(answer), self.model)
        return answer
