"""Compatibility helpers; canonical context and provider live in separate modules."""

import json
from typing import Any

from .context import AuthorizedCharacterContext, authorized_context
from .providers import MockProvider


def mock_reply(_content: dict[str, Any], context: AuthorizedCharacterContext, player_message: str) -> str:
    return json.loads(MockProvider().generate("", player_message, context))["dialogue"]
