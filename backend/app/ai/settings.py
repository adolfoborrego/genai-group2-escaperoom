"""Small environment configuration for the character runtime."""

import os
from dataclasses import dataclass

from .providers import DialogueProvider, MockProvider, OpenAICompatibleProvider


GROQ_CHAT_COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_DEFAULT_MODEL = "openai/gpt-oss-20b"


@dataclass(frozen=True)
class AISettings:
    provider: str = "mock"
    model: str = ""
    endpoint: str = ""
    api_key: str = ""
    timeout_seconds: float = 5.0
    max_output_tokens: int = 160
    topic_classifier: str = "rules"

    @classmethod
    def from_env(cls) -> "AISettings":
        # A local Groq key enables live chat unless the operator explicitly selects mock.
        provider = os.getenv("DOCTOR_VICTOR_PROVIDER", "groq" if os.getenv("GROQ_API_KEY") else "mock").strip().lower()
        if provider not in {"mock", "openai_compatible", "groq"}:
            raise ValueError("DOCTOR_VICTOR_PROVIDER must be mock, groq, or openai_compatible")
        timeout = float(os.getenv("DOCTOR_VICTOR_TIMEOUT_SECONDS", "15" if provider == "groq" else "5"))
        tokens = int(os.getenv("DOCTOR_VICTOR_MAX_OUTPUT_TOKENS", "384" if provider == "groq" else "160"))
        if not 0.1 <= timeout <= 30 or not 32 <= tokens <= 512:
            raise ValueError("Doctor Victor timeout or token limit is outside supported bounds")
        topic_classifier = os.getenv("DOCTOR_VICTOR_TOPIC_CLASSIFIER", "rules").strip().lower()
        if topic_classifier not in {"rules", "huggingface"}:
            raise ValueError("DOCTOR_VICTOR_TOPIC_CLASSIFIER must be rules or huggingface")
        if provider == "groq":
            return cls(provider, os.getenv("DOCTOR_VICTOR_MODEL", GROQ_DEFAULT_MODEL),
                       GROQ_CHAT_COMPLETIONS_URL, os.getenv("GROQ_API_KEY", ""), timeout, tokens, topic_classifier)
        return cls(provider, os.getenv("DOCTOR_VICTOR_MODEL", ""),
                   os.getenv("DOCTOR_VICTOR_API_URL", ""),
                   os.getenv("DOCTOR_VICTOR_API_KEY", ""), timeout, tokens, topic_classifier)

    def make_provider(self) -> DialogueProvider:
        if self.provider == "mock":
            return MockProvider()
        if not self.model or not self.endpoint or not self.api_key:
            required = "GROQ_API_KEY" if self.provider == "groq" else "model, URL, and API key"
            raise ValueError(f"Live Doctor Victor provider requires {required}")
        if not self.endpoint.startswith("https://") and not self.endpoint.startswith("http://localhost:") and not self.endpoint.startswith("http://127.0.0.1:"):
            raise ValueError("Live provider URL must use HTTPS or loopback HTTP")
        groq_reasoning = self.provider == "groq" and self.model in {
            "openai/gpt-oss-20b", "openai/gpt-oss-120b"
        }
        return OpenAICompatibleProvider(self.endpoint, self.model, self.api_key,
                                        self.timeout_seconds, self.max_output_tokens,
                                        reasoning_effort="low" if groq_reasoning else None)
