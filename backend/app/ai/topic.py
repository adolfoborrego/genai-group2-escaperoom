"""Game-topic gate for character chat; never grants game-state authority."""

import re
import unicodedata
from dataclasses import dataclass
from typing import Protocol

from .context import AuthorizedCharacterContext


def _plain(text: str) -> str:
    folded = unicodedata.normalize("NFKD", text.casefold())
    return "".join(char for char in folded if not unicodedata.combining(char))


def _has(text: str, words: tuple[str, ...]) -> bool:
    return any(re.search(r"(?<!\w)" + re.escape(word) + r"(?!\w)", text) for word in words)


GAME_TERMS = (
    "victor", "doctor victor", "game", "juego", "partida", "room", "sala",
    "chamber", "camara", "awakening", "despertar", "power", "energia", "electrical",
    "electricidad", "core", "nucleo", "facility", "instalacion", "containment",
    "contencion", "door", "puerta", "exit", "salida", "terminal", "console",
    "consola", "camera", "board", "tablon", "drawer", "cajon", "desk", "mesa",
    "inventory", "inventario", "card", "tarjeta", "memo", "manual", "relay", "relays", "rele", "reles",
    "fuse", "fusible", "protocol", "protocolo", "puzzle", "acertijo", "enigma",
    "clue", "pista", "hint", "code", "codigo", "pin", "password", "contrasena",
    "answer", "respuesta", "solution", "solucion", "security", "seguridad", "journal", "diario",
    "object", "objeto", "found", "encontre", "inspect", "inspeccionar", "interact",
    "interactuar", "observed", "observe", "veo", "mirar", "explorar",
)
GAME_QUESTIONS = (
    "what can i see", "what do i see", "where am i", "what now", "what next",
    "what should i do", "what can i do", "que veo", "donde estoy", "que hago",
    "que puedo hacer", "y ahora", "que sigue", "por donde empiezo",
)
# Questions about the player's knowledge, progress and story are game intents even
# when they contain no room-specific noun. Match word families, not whole questions.
GAME_INTENT = re.compile(
    r"\b(?:objects?|objetos?|objectives?|objetivos?|discover\w*|descubr\w*|"
    r"inventor(?:y|ies)|inventarios?|progress|progreso|avance|"
    r"stor(?:y|ies)|lore|backstory|historias?|trasfondo|"
    r"characters?|personajes?|decisions?|decisiones?|choices?|elecciones?|"
    r"consequences?|consecuencias?)\b"
)
GAME_REFERENT = re.compile(r"\b(?:this|that|these|those|it|its|esto|eso|esta|este|esos|esas|su|sus)\b")
GAME_FUNCTION = re.compile(r"\b(?:function\w*|purpose|work|works|funcion\w*|sirve\w*|mecanic\w*)\b")
AI_ACTION = re.compile(
    r"\b(?:shut\s+down|turn\s+off|switch\s+off|disconnect\w*|disable\w*|"
    r"deactivat\w*|apag\w*|desactiv\w*|desconect\w*)\b"
)
GREETINGS = ("hi", "hello", "hey", "hola", "buenas", "saludos")
OFF_TOPIC = (
    "weather", "clima", "tiempo en", "recipe", "receta", "cook", "cocinar",
    "politics", "politica", "president", "presidente", "election", "elecciones",
    "stock", "bolsa", "bitcoin", "football", "futbol", "sports", "deporte",
    "homework", "deberes", "exam", "examen", "python", "javascript", "programming",
    "programacion", "write code", "escribe codigo", "essay", "ensayo", "poem", "poema",
    "translate", "traduce", "translation", "traduccion", "email", "correo",
    "real world", "mundo real", "current news", "noticias actuales",
    "capital of", "capital de", "mathematics", "matematicas", "calculate", "calcula",
)
FACT_STOPWORDS = frozenset({
    "about", "after", "before", "collected", "entered", "found", "from", "have",
    "inspected", "player", "restored", "room", "solved", "that", "their", "there",
    "these", "this", "unlocked", "verified", "with",
})


class TopicGuard(Protocol):
    def allows(self, message: str, context: AuthorizedCharacterContext) -> bool: ...


@dataclass(frozen=True)
class RulesTopicGuard:
    """Cheap conservative gate for English/Spanish gameplay messages."""

    def allows(self, message: str, context: AuthorizedCharacterContext) -> bool:
        plain = _plain(message.strip())
        if not plain or _has(plain, OFF_TOPIC):
            return False
        if (_has(plain, GAME_TERMS) or GAME_INTENT.search(plain)
                or (GAME_REFERENT.search(plain) and GAME_FUNCTION.search(plain))
                or (_has(plain, ("ai", "ia")) and AI_ACTION.search(plain))
                or any(question in plain for question in GAME_QUESTIONS)):
            return True
        known_terms = {
            term for fact in context.allowed_game_facts
            for term in re.findall(r"[a-z]{5,}", _plain(fact))
            if term not in FACT_STOPWORDS
        }
        if _has(plain, tuple(known_terms)):
            return True
        return plain.rstrip(".!? ") in GREETINGS


class HuggingFaceTopicGuard:
    """Optional local multilingual zero-shot check after the deterministic gate."""

    MODEL = "MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli"
    GAME_LABEL = "about the fictional escape-room game"
    OTHER_LABEL = "about a topic outside the fictional escape-room game"

    def __init__(self, base: TopicGuard | None = None):
        try:
            from transformers import pipeline
        except ImportError as exc:
            raise RuntimeError("Local Hugging Face classifier requires backend/requirements-hf.txt") from exc
        self.base = base or RulesTopicGuard()
        self.classifier = pipeline("zero-shot-classification", model=self.MODEL, device=-1)

    def allows(self, message: str, context: AuthorizedCharacterContext) -> bool:
        if not self.base.allows(message, context):
            return False
        room_object_prefix = f"r{int(context.room_id[-2:])}_"
        current_facts = [
            fact for fact_id, fact in zip(context.observed_fact_ids, context.allowed_game_facts)
            if fact_id == f"{context.room_id}.entered" or room_object_prefix in fact_id
        ]
        known_context = "; ".join((context.current_objective, *current_facts[:2]))[:300]
        room_label = f"{self.GAME_LABEL} in {context.current_room_name} ({context.room_id}); known game facts: {known_context}"
        result = self.classifier(message, [room_label, self.OTHER_LABEL],
                                 hypothesis_template="This message is {}.")
        scores = dict(zip(result["labels"], result["scores"]))
        return scores.get(room_label, 0.0) >= 0.55
