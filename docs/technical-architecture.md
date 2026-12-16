# Technical architecture

Status: proposed implementation contract for team review. The baseline GDD is [`game-design.md`](game-design.md); its earlier character specification is historical. The updated project decisions and [`decisions.md`](decisions.md) take precedence where they conflict.

Three-room update (D09, team review pending): [three-room-contract](three-room-contract.md) takes precedence where it differs; it changes the mutation and ending responses, `Scene`, `PublicState` and AI output validation.

## Scope and consistency with the GDD

The GDD already matches the desktop browser, 2D point and click format, React/TypeScript, FastAPI/Python, configurable LLM, three rooms, contextual chat, progressive hints, adaptive narrative, deterministic puzzles, fallback mode, and ten person team. Its room objects, puzzle logic, accessibility notes, test cases, and proposed endpoints are useful starting material, subject to content review.

The GDD conflicts with the current character decision in its name, facility role, motives, personality, appearance, voice, sample lines, prompts, UI component name, and asset names. None of those creative details transfer automatically to Doctor Victor. References in the legacy GDD to the old character remain historical text, not implementation requirements. The GDD also proposes exact puzzle answers and three endings; these can remain provisional mechanics, but their narrative wording and character reactions require team approval.

## Runtime shape

```text
React UI  -- typed HTTP requests -->  FastAPI routes
   |                                  |       |
   | confirmed public state           |       +--> AI service --> provider adapter
   | and scene view                    |                |                or mock
   +----------------------------------+                +--> fallback text
                                      |
                                deterministic game engine
                                      |
                                game session store
```

The game engine applies validated player actions to a session and emits a public state and events. FastAPI handles transport and session lookup. The AI service reads a separate, deliberately limited context projection. It returns text; its output has no path to the engine's state mutation methods. Adaptive narrative means choosing approved context and content variants based on confirmed events, then optionally asking a provider to phrase dialogue. It does not mean generated rules or generated puzzle outcomes.

For the first vertical slice, use a process local session store keyed by an opaque `game_id`. Keep a narrow store interface so persistence can change later. Process restart losing sessions and multiworker deployment are accepted limitations of this proposed demo mode; confirm persistence needs before implementation. Keep secrets in backend environment configuration. The backend loads `backend/.env` on startup without overriding process environment variables. `DOCTOR_VICTOR_PROVIDER=mock|groq|openai_compatible` selects a deterministic local implementation, the Groq preset, or a configured compatible provider. When unset, it selects `groq` if `GROQ_API_KEY` is present and `mock` otherwise. The Groq preset uses `GROQ_API_KEY` in the backend process, Groq's HTTPS chat-completions endpoint, and an overridable model ID. Provider/model, timeout, and credentials are server settings, not frontend settings.

## Proposed repository tree

This is a target layout, not a request to create empty scaffolding now.

```text
AGENTS.md
README.md                         # setup and run guide
docs/
  game-design.md                  # existing legacy GDD; preserve pending content review
  technical-architecture.md
  development-roadmap.md
  decisions.md
  api-contract.md                 # OpenAPI examples when contract is frozen
frontend/
  src/
    app/                          # startup and game session orchestration
    components/                   # shared UI, including DoctorVictorChat
    rooms/                        # scene renderers and hotspot layout
    services/                     # typed API client
    types/                        # generated or aligned public API types
  public/                         # approved images, audio, placeholder assets
backend/
  app/
    api/                          # FastAPI routes and error mapping
    schemas/                      # request and public response models
    game/                         # pure rules, state transitions, scene projection
    ai/                           # allowlisted context, adapters, validation, fallback
    content/                      # versioned room, hint, narrative and character data
    storage/                      # session store interface and implementation
  tests/                           # engine, API, AI boundary tests
prompts/
  doctor-victor/                  # versioned templates after creative approval
  experiments/                    # comparison fixtures and results
assets/                            # source assets and provenance; only approved files ship
```

The two asset locations have distinct jobs: `assets/` holds editable source and provenance; `frontend/public/` holds exported runtime files. A manifest in content maps stable asset IDs to runtime paths and text alternatives. Missing images render a labeled placeholder; missing audio remains silent with text always available.

## Game state and action contract

The server owns a canonical `GameState`: game ID, status, current room, visited rooms, inventory item IDs, inspected hotspot IDs, puzzle completion and attempt counts, hint levels, event history, and ending ID. Derived facts such as unlocked doors, restored power, and protocol availability must come from puzzle completion in one place. Do not keep independently writable duplicate flags. A transition receives `(state, action, content/rules)` and returns `(new_state, events, feedback)` or a typed rejection. Repeated collection is idempotent. A finished game accepts reset only.

The API exposes a **public projection**, never the canonical object by default. It contains only discovered items/documents, current objective, available actions, visible scene and hotspots, public puzzle status, hint level, and recent feedback. It excludes puzzle answers, undiscovered content, hidden ending conditions, provider credentials, and private prompt fields. Content IDs (`room_01` through `room_03`, `r1` through `r3`, item and hotspot IDs) should be frozen with the first API contract. The legacy IDs are candidates; changes need frontend, backend, content, and test coordination.

Proposed routes, following the useful GDD draft: `POST /api/game/start`, `GET /api/game/{game_id}/state`, and POST routes for `interact`, `puzzle/submit`, `move`, `chat`, `hint`, `ending`, and `reset`. Define exact request and response schemas and error codes in OpenAPI during the contract milestone. Every mutation checks the session and preconditions server side. Incorrect puzzle attempts return feedback without changing progression. Client supplied room, item, or completion flags are ignored unless they are valid action inputs. A chat request cannot carry a state patch.

## AI boundary

1. The backend derives `AuthorizedCharacterContext` from discovered public facts plus explicitly approved event, objective, hint tier, and recent dialogue fields. Use a per field allowlist. Keep unrevealed solution strings and administrative data out of the context.
2. For hints, the engine advances at most one level up to the approved maximum. The AI service receives only that level's approved hint text or facts. A deterministic fallback can show the approved text verbatim.
3. The provider adapter takes a versioned prompt template, player message, and authorized context. Its output schema contains dialogue and optional presentation metadata only; any unknown action or state fields are discarded. Validate length and content shape, and fall back on timeout, malformed output, or provider failure.
4. Keep Doctor Victor's character configuration and narrative copy separate from the adapter and rules. Until the team approves creative details, use neutral draft copy and mark its content status as draft. The provider is configurable without changing gameplay code.

Prompt instructions are defense in depth; the structural separation above enforces game authority. Ordinary chat does not advance hint levels or reveal solutions. The dedicated hint action controls progressive disclosure. Narrative reactions to actions are requested only after the engine commits the event. Ending narration is requested only after the engine selects an ending ID from the player's valid choice.

The current chat path checks message relevance before calling a live provider. A local rule gate runs by default; `DOCTOR_VICTOR_TOPIC_CLASSIFIER=huggingface` adds an optional local multilingual zero-shot classifier after the rule gate. The rule gate normalizes accents and recognizes English and Spanish game entities plus word families for player objectives, discoveries, progress, story, characters, choices and consequences. Explicit unrelated topics take precedence. The optional classifier labels include the current room and its public objective. A rejected or classifier-failed message receives fixed game-only text and never reaches the provider. This is a conservative presentation guard, not a proof of semantic correctness. The backend authorizes the current room name, public objective, collected item labels, inspected object labels and visited/completed room names alongside discovered facts, but never undiscovered puzzle facts or outcomes, and validates every generated reply. The active versioned prompt is `prompts/doctor-victor/v3/system.md`; character style remains editable draft content.

## Frontend and media boundary

The frontend renders the latest server confirmed public state. Components may keep temporary form input, loading status, panel visibility, and animation state locally. They may not mark puzzles complete or open a door optimistically. `RoomScene` renders declarative hotspots and supports a text label, focus state, and keyboard activation for each. Inventory, journal, puzzle modal, objective, hint control, Doctor Victor chat, and ending screen consume typed API data. Provide loading, invalid action, provider fallback, and retry states.

Audio is a presentation adapter driven by optional events and asset IDs. Narrative text is always shown; audio playback cannot gate progression. Scene and character imagery use content manifest references with placeholder rendering when an asset is absent. Creative asset choices remain open.

## Verification and limits

Test pure transitions for all three rooms, invalid actions, return travel, repeat collection, puzzle normalization, hints, and three ending conditions with no LLM key. API tests check schema and public state filtering. AI boundary tests assert that hidden facts are excluded, fabricated model fields cannot mutate state, and timeout/malformed responses fall back. A browser smoke test covers the Room 1 vertical slice and keyboard access. Optional live provider evaluation compares prompt versions; it is not a prerequisite for deterministic tests.

Before implementation, settle the open items in [`decisions.md`](decisions.md): persistence, provider and budget, content ownership, exact API shapes, and creative approval. Avoid a database, event broker, WebSocket channel, or shared runtime package unless a demonstrated need arises.
