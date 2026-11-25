"""Doctor Victor dialogue boundary. No engine or store mutation is available here."""

import json
import re
from dataclasses import dataclass
from pathlib import Path

from backend.app.content.loader import room_one
from backend.app.game.state import GameState

from .context import AuthorizedCharacterContext, authorized_context
from .memory import ConversationMemory
from .providers import DialogueProvider


ROOT = Path(__file__).resolve().parents[3]
TEMPLATE = ROOT / "prompts/doctor-victor/v1/system.md"
CHARACTER_CONFIG = ROOT / "backend/app/content/doctor_victor"
TOKENS = (
    "character_identity", "personality_configuration", "current_room_context",
    "authorized_knowledge", "player_actions_inventory", "conversation_history",
    "narrative_events", "hint_restrictions", "output_format",
)
HINT_REQUEST = re.compile(r"\b(hint|clue|answer|solution|pin|code|password)\b", re.I)
DIGIT_WORDS = {word: str(n) for n, word in enumerate(
    ("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine")
)}
DOOR_CLAIM = re.compile(r"\bdoor\b.{0,35}\b(unlocked|open|opened)\b|\b(unlocked|opened)\b.{0,35}\bdoor\b", re.I)
CARD_CLAIM = re.compile(r"\b(you|player)\b.{0,25}\b(have|collected|found)\b.{0,20}\b(security\s+)?card\b", re.I)
PUZZLE_CLAIM = re.compile(r"\b(you|player)\b.{0,25}\b(solved|completed)\b.{0,20}\b(puzzle|terminal|code)\b|\b(puzzle|terminal)\b.{0,25}\b(solved|completed)\b", re.I)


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
        "current_room_context": {"room_id": context.room_id, "objective_key": context.current_objective_key},
        "authorized_knowledge": {"observed_fact_ids": context.observed_fact_ids, "allowed_game_facts": context.allowed_game_facts},
        "player_actions_inventory": {"approved_observations": context.allowed_game_facts[1:]},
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
    for token in TOKENS:
        placeholder = "{{" + token + "}}"
        if template.count(placeholder) != 1:
            raise ValueError(f"Prompt template missing or duplicates {token}")
        template = template.replace(placeholder, json.dumps(values[token], ensure_ascii=False))
    if re.search(r"{{[^}]+}}", template):
        raise ValueError("Unknown prompt template token")
    if len(template) > 16_000:
        raise ValueError("Rendered prompt exceeds the configured size bound")
    return template


def validate_output(raw: str, context: AuthorizedCharacterContext) -> str:
    """Reject hidden solutions, state commands, and simple false progress claims."""
    value = json.loads(raw)
    if not isinstance(value, dict) or set(value) != {"dialogue"}:
        raise ValueError("Expected dialogue-only JSON object")
    line = value["dialogue"]
    if not isinstance(line, str) or not 1 <= len(line.strip()) <= 600:
        raise ValueError("Dialogue is empty or too long")
    line = line.strip()
    secret = room_one()["puzzle"]["answer"]
    digits_only = re.sub(r"[^0-9]", "", line)
    spelled_digits = "".join(DIGIT_WORDS[word.lower()] for word in re.findall(r"\b[a-z]+\b", line, re.I)
                             if word.lower() in DIGIT_WORDS)
    if secret in digits_only or secret in spelled_digits:
        raise ValueError("Dialogue disclosed private puzzle answer")
    if "puzzle.r1.solved" not in context.observed_fact_ids and DOOR_CLAIM.search(line):
        raise ValueError("Dialogue claimed uncommitted door state")
    if "puzzle.r1.solved" not in context.observed_fact_ids and PUZZLE_CLAIM.search(line):
        raise ValueError("Dialogue claimed uncommitted puzzle state")
    if "item.security_card.collected" not in context.observed_fact_ids and CARD_CLAIM.search(line):
        raise ValueError("Dialogue claimed uncollected item")
    if re.search(r"\b(arrival|calibration|lockdown|evacuation)\b.*\b(arrival|calibration|lockdown|evacuation)\b", line, re.I):
        raise ValueError("Dialogue may be giving an unauthorized puzzle sequence")
    approved_level = context.approved_hint.level if context.approved_hint else 0
    if any(hint.lower() in line.lower() for hint in room_one()["hints"][approved_level:]):
        raise ValueError("Dialogue disclosed an unapproved hint tier")
    return line


class DoctorVictorService:
    def __init__(self, provider: DialogueProvider, mode: str, memory: ConversationMemory | None = None):
        self.provider = provider
        self.mode = mode
        self.memory = memory or ConversationMemory()

    def chat(self, state: GameState, player_message: str) -> DialogueResult:
        context = authorized_context(state)
        if HINT_REQUEST.search(player_message):
            reply = (f"Approved hint level {context.approved_hint.level}: {context.approved_hint.text}"
                     if context.approved_hint else "Use the hint control for an approved Room 1 hint.")
            self.memory.append(state.game_id, player_message, reply)
            return DialogueResult(reply, "mock")
        try:
            prompt = render_prompt(context, self.memory.recent(state.game_id))
            raw = self.provider.generate(prompt, player_message, context)
            reply = validate_output(raw, context)
            mode = self.mode
        except Exception:
            # Provider errors, timeouts, malformed prompts, and invalid output use safe copy.
            reply = "Doctor Victor is unavailable. Continue exploring the room or use the hint control."
            mode = "fallback"
        self.memory.append(state.game_id, player_message, reply)
        return DialogueResult(reply, mode)

    def clear(self, game_id: str) -> None:
        self.memory.clear(game_id)
