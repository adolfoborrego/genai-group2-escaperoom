"""Doctor Victor dialogue boundary. No engine or store mutation is available here."""

import json
import logging
import re
from dataclasses import dataclass
from pathlib import Path

from backend.app.content.loader import GameContent, load_content
from backend.app.game.state import GameState

from .context import AuthorizedCharacterContext, authorized_context
from .memory import ConversationMemory
from .policy import OutputPolicy, PolicyViolation, check_dialogue, output_policy
from .providers import DialogueProvider
from .topic import TopicGuard


logger = logging.getLogger("uvicorn.error.doctor_victor.service")


ROOT = Path(__file__).resolve().parents[3]
TEMPLATE = ROOT / "prompts/doctor-victor/v3/system.md"
CHARACTER_CONFIG = ROOT / "backend/app/content/doctor_victor"
TOKENS = (
    "character_identity", "personality_configuration", "current_room_context",
    "authorized_knowledge", "player_actions_inventory", "conversation_history",
    "narrative_events", "hint_restrictions", "output_format",
)
HINT_REQUEST = re.compile(r"\b(hint|clue|answer|solution|pin|code|password|pista|soluci[oó]n|respuesta|c[oó]digo|contrase[nñ]a)\b", re.I)


@dataclass(frozen=True)
class DialogueResult:
    reply: str
    ai_mode: str


def render_prompt(context: AuthorizedCharacterContext, history: tuple[tuple[str, str], ...]) -> str:
    """Render a versioned template with config and allowlisted, bounded facts only."""
    template = TEMPLATE.read_text(encoding="utf-8")
    configs = {
        name: json.loads((CHARACTER_CONFIG / f"{name}.json").read_text(encoding="utf-8"))
        for name in ("identity", "personality", "background", "dialogue_style", "narrative_constraints")
    }
    if configs["identity"].get("character_id") != "doctor_victor":
        raise ValueError("Character configuration identity mismatch")
    values = {
        "character_identity": configs["identity"],
        "personality_configuration": {key: configs[key] for key in ("personality", "background", "dialogue_style", "narrative_constraints")},
        "current_room_context": {
            "room_id": context.room_id,
            "room_name": context.current_room_name,
            "objective_key": context.current_objective_key,
            "objective": context.current_objective,
        },
        "authorized_knowledge": {
            "observed_fact_ids": context.observed_fact_ids,
            "allowed_game_facts": (context.current_objective, *context.allowed_game_facts),
        },
        "player_actions_inventory": {
            "collected_items": context.collected_item_labels,
            "inspected_objects": context.inspected_object_labels,
            "visited_rooms": context.visited_room_names,
            "completed_rooms": context.completed_room_names,
            "approved_observations": context.allowed_game_facts,
        },
        "conversation_history": [{"player": player, "doctor_victor": reply} for player, reply in history],
        "narrative_events": {"recent_event_ids": context.recent_event_ids},
        "hint_restrictions": {
            "approved_hint": None if context.approved_hint is None else {
                "room_id": context.approved_hint.room_id,
                "level": context.approved_hint.level,
                "fact_ids": context.approved_hint.fact_ids,
                "text": context.approved_hint.text,
            },
            "hint_action_required": True, "answer_disclosure": "forbidden",
        },
        "output_format": {"required_json_fields": ["dialogue"], "max_dialogue_characters": 600},
    }
    found = re.findall(r"{{([^}]+)}}", template)
    if sorted(found) != sorted(TOKENS):
        raise ValueError("Prompt template has missing, duplicate or unknown tokens")
    # One pass: a token typed by the player stays plain text.
    prompt = re.sub(r"{{([^}]+)}}", lambda match: json.dumps(values[match[1]], ensure_ascii=False), template)
    if len(prompt) > 16_000:
        raise ValueError("Rendered prompt exceeds the configured size bound")
    return prompt


def validate_output(raw: str, policy: OutputPolicy) -> str:
    """Accept one dialogue-only JSON object that the output policy allows."""
    value = json.loads(raw)
    if not isinstance(value, dict) or set(value) != {"dialogue"}:
        raise ValueError("Expected dialogue-only JSON object")
    line = value["dialogue"]
    if not isinstance(line, str) or not 1 <= len(line.strip()) <= 600:
        raise ValueError("Dialogue is empty or too long")
    line = line.strip()
    check_dialogue(line, policy)
    return line


class DoctorVictorService:
    """``reply`` only reads; ``remember`` stores a reply that is still current."""

    def __init__(self, provider: DialogueProvider, mode: str, memory: ConversationMemory | None = None,
                 content: GameContent | None = None, topic_guard: TopicGuard | None = None):
        self.provider = provider
        self.mode = mode
        self.memory = memory or ConversationMemory()
        self.content = content or load_content()
        self.topic_guard = topic_guard

    def reply(self, state: GameState, player_message: str) -> DialogueResult:
        narrative = self.content.narrative
        context = authorized_context(state, self.content)
        if self.topic_guard is not None:
            try:
                if not self.topic_guard.allows(player_message, context):
                    logger.info("Doctor Victor input rejected by topic guard: room=%s", context.room_id)
                    return DialogueResult(narrative["off_topic_reply"], "filtered")
            except Exception as exc:
                logger.warning("Doctor Victor topic guard failed: %s", type(exc).__name__)
                return DialogueResult(narrative["off_topic_reply"], "filtered")
        if HINT_REQUEST.search(player_message):
            logger.info("Doctor Victor input redirected to approved hint response: room=%s", context.room_id)
            hint = context.approved_hint
            mode = "mock" if self.mode == "mock" else "fallback"  # fixed text never comes from a live model
            if hint is None:
                return DialogueResult(narrative["no_hint_reply"], mode)
            prefix = narrative["approved_hint_prefix"].replace("{level}", str(hint.level))
            return DialogueResult(prefix.replace("{text}", hint.text), mode)
        try:
            prompt = render_prompt(context, self.memory.recent(state.game_id))
            raw = self.provider.generate(prompt, player_message, context)
            line = validate_output(raw, output_policy(state, self.content))
            logger.info("Doctor Victor dialogue accepted: mode=%s", self.mode)
            return DialogueResult(line, self.mode)
        except PolicyViolation as exc:
            logger.warning("Doctor Victor output rejected by validator: %s", exc)
            logger.warning("Doctor Victor fallback activated: reason=PolicyViolation")
            return DialogueResult(narrative["fallback_dialogue"], "fallback")
        except Exception as exc:
            # Provider errors, timeouts, malformed prompts, and invalid output use safe copy.
            status = getattr(getattr(exc, "response", None), "status_code", None)
            logger.warning("Doctor Victor fallback activated: reason=%s%s", type(exc).__name__,
                           f" http_status={status}" if status is not None else "")
            return DialogueResult(narrative["fallback_dialogue"], "fallback")

    def epoch(self, game_id: str) -> int:
        return self.memory.epoch(game_id)

    def remember(self, game_id: str, player_message: str, reply: str, epoch: int) -> bool:
        """False means the session was reset since ``epoch``; nothing is stored."""
        return self.memory.append(game_id, player_message, reply, epoch)

    def clear(self, game_id: str) -> None:
        self.memory.clear(game_id)
