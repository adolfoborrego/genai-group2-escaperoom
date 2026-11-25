"""Small environment configuration for the character runtime."""

import os
from dataclasses import dataclass

from .providers import DialogueProvider, MockProvider, OpenAICompatibleProvider


@dataclass(frozen=True)
class AISettings:
    provider: str = "mock"
    model: str = ""
    endpoint: str = ""
    api_key: str = ""
    timeout_seconds: float = 5.0
    max_output_tokens: int = 160

    @classmethod
    def from_env(cls) -> "AISettings":
        provider = os.getenv("DOCTOR_VICTOR_PROVIDER", "mock").strip().lower()
        if provider not in {"mock", "openai_compatible"}:
            raise ValueError("DOCTOR_VICTOR_PROVIDER must be mock or openai_compatible")
        timeout = float(os.getenv("DOCTOR_VICTOR_TIMEOUT_SECONDS", "5"))
        tokens = int(os.getenv("DOCTOR_VICTOR_MAX_OUTPUT_TOKENS", "160"))
        if not 0.1 <= timeout <= 30 or not 32 <= tokens <= 512:
            raise ValueError("Doctor Victor timeout or token limit is outside supported bounds")
        return cls(provider, os.getenv("DOCTOR_VICTOR_MODEL", ""),
                   os.getenv("DOCTOR_VICTOR_API_URL", ""),
                   os.getenv("DOCTOR_VICTOR_API_KEY", ""), timeout, tokens)

    def make_provider(self) -> DialogueProvider:
        if self.provider == "mock":
            return MockProvider()
        if not self.model or not self.endpoint or not self.api_key:
            raise ValueError("Live Doctor Victor provider requires model, URL, and API key")
        if not self.endpoint.startswith("https://") and not self.endpoint.startswith("http://localhost:") and not self.endpoint.startswith("http://127.0.0.1:"):
            raise ValueError("Live provider URL must use HTTPS or loopback HTTP")
        return OpenAICompatibleProvider(self.endpoint, self.model, self.api_key,
                                        self.timeout_seconds, self.max_output_tokens)
