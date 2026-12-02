"""Compatibility helper; canonical context and provider live in separate modules."""

import json

from backend.app.content.loader import GameContent

from .context import AuthorizedCharacterContext, authorized_context
from .providers import MockProvider

__all__ = ["authorized_context", "mock_reply"]


def mock_reply(content: GameContent, context: AuthorizedCharacterContext, player_message: str) -> str:
    return json.loads(MockProvider(content).generate("", player_message, context))["dialogue"]
