"""Provider adapters; neither accepts nor returns game-state mutations."""

import json
from dataclasses import dataclass
from typing import Protocol

import httpx

from .context import AuthorizedCharacterContext


class DialogueProvider(Protocol):
    def generate(self, system_prompt: str, player_message: str, context: AuthorizedCharacterContext) -> str: ...


@dataclass(frozen=True)
class MockProvider:
    def generate(self, system_prompt: str, player_message: str, context: AuthorizedCharacterContext) -> str:
        if "puzzle.r1.solved" in context.observed_fact_ids:
            line = "Doctor Victor response placeholder. The security door is unlocked."
        elif "item.security_card.collected" in context.observed_fact_ids:
            line = "Doctor Victor response placeholder. You have a security card and a memo."
        else:
            line = "Doctor Victor response placeholder. Explore the room and inspect its objects."
        return json.dumps({"dialogue": line})


@dataclass(frozen=True)
class OpenAICompatibleProvider:
    endpoint: str
    model: str
    api_key: str
    timeout_seconds: float
    max_output_tokens: int

    def generate(self, system_prompt: str, player_message: str, context: AuthorizedCharacterContext) -> str:
        with httpx.Client(timeout=self.timeout_seconds) as client:
            response = client.post(
                self.endpoint,
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={
                    "model": self.model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": player_message},
                    ],
                    "max_tokens": self.max_output_tokens,
                    "temperature": 0.4,
                    "response_format": {"type": "json_object"},
                },
            )
            response.raise_for_status()
            payload = response.json()
        answer = payload["choices"][0]["message"]["content"]
        if not isinstance(answer, str):
            raise ValueError("Provider returned non-text content")
        return answer
