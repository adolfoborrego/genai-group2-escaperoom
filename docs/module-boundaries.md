# Module boundaries and integration data

Status: proposed v1 interface map. [Game-state-schema](game-state-schema.md) defines authoritative and content data; [API contracts](api-contracts.md) defines the public HTTP surface; [integration checklist](integration-checklist.md) lists freeze criteria. Module ownership follows [development-roadmap](development-roadmap.md). These contracts let teams work against fixtures before implementations exist.

Three-room update (D09, team review pending): [three-room-contract](three-room-contract.md) takes precedence where it differs; it defines the implemented AI context, output policy and event-line binding.

## Ownership and direction of calls

| Module | Owns | Consumes | Must not do |
|---|---|---|---|
| `backend/app/game/` | Pure transitions, gate checks, derived status, public state projection, event emission | Trusted content definitions and typed actions | Call an LLM, render dialogue, or depend on FastAPI. |
| `backend/app/storage/` | Session lookup and replacement behind a small interface | Canonical `GameState` | Decide puzzle validity. |
| `backend/app/api/` and `schemas/` | Typed HTTP input/output, session orchestration, errors, OpenAPI | Engine, store, AI service | Duplicate puzzle logic or serialize hidden state. |
| `backend/app/content/` | Versioned room, item, puzzle, hint, narrative, and asset manifest data | Approved GDD decisions | Execute code from content or expose answer fields publicly. |
| `backend/app/ai/` | Context projection, bounded memory, provider adapter, output validation, mock/fallback | Read-only authorized facts, approved prompts/content | Invoke state transitions or return action commands. |
| `prompts/doctor-victor/` | Versioned prompt templates after content approval | Authorized context schema and approved character config | Define mechanical rules or hidden state. |
| `frontend/src/services/` and `types/` | Typed HTTP client and contract types | OpenAPI and fixtures | Invent authoritative state. |
| `frontend/src/rooms/` and `components/` | Scene, hotspot, inventory, journal, chat, hint, puzzle, and ending UI | Public state/scene, manifest, media | Validate answers or unlock rooms locally. |
| `assets/` and `frontend/public/` | Source/provenance and exported optional runtime media | Stable asset IDs | Gate gameplay on media presence. |

Call direction: React → FastAPI → engine/store; FastAPI → AI service for dialogue or narrative phrasing; AI service → provider/mock/fallback. The engine never calls the provider. Backend content may be read by engine and AI projection with **different views**: rules can see private puzzle solutions, AI receives only explicitly permitted discovered facts.

## Contract surfaces

- **Content → engine:** stable room/object/item/puzzle IDs, trusted effect IDs, prerequisites, solutions and normalizers, and feedback keys. Changing a stable ID requires API fixture and UI/test updates.
- **Engine → API:** typed transition result `(new_state, events, feedback_key)` or typed rejection; public projection uses the same state after a committed action. An invalid action yields no event and no state mutation.
- **API → frontend:** `PublicState`, `Scene`, errors, and route-specific result fields in [API contracts](api-contracts.md). TypeScript types should derive from or be checked against OpenAPI; fixtures should cover initial, failed, partial, and completed states.
- **Engine/API → AI:** immutable `AuthorizedCharacterContext`, constructed after a confirmed event. No `GameState` reference, mutable store handle, or puzzle solution table crosses this boundary.
- **Content/prompts → AI:** approved character configuration, hint tier facts, narrative templates, and versioned prompt. Provider selection is independent of those files.
- **Content/assets → frontend:** manifest of stable asset IDs and optional runtime paths; labels and alternative text are resolved content, not encoded in image filenames.

## Doctor Victor authorized context

Context is assembled server side from an explicit allowlist. A field exists only if its source fact is visible or explicitly approved for that scene. The projection is narrower than both canonical state and the public API view: not every UI datum is automatically useful for the character. The character's role, personality, backstory, voice, and final dialogue are team-owned future configuration, not assumed by this contract.

```json
{
  "character_id": "doctor_victor",
  "room_id": "room_02",
  "current_objective_key": "room.02.objective",
  "observed_fact_ids": ["room_02.entered", "item.security_card.collected", "puzzle.r1.solved"],
  "allowed_game_facts": ["The player entered the power control room.", "The player has a security card."],
  "recent_event_ids": ["room_entered"],
  "approved_hint": null,
  "ending_id": null,
  "recent_dialogue": []
}
```

This example intentionally omits R2's solution and `ECHO`. `allowed_game_facts` are resolved from approved fact IDs and discovery conditions; they are not a dump of the engine or arbitrary client text. `recent_dialogue` contains a bounded number of prior player/character messages per game session, with a limit to be frozen. The player's current message is a separate untrusted input. `approved_hint` is either `null` or `{room_id, level, fact_ids, text}` supplied only after the backend hint action; the model may not choose a higher level. `ending_id` is non-null only after the backend commits an ending. Never send API keys, undiscovered answers, internal rule tables, full inventory, or hidden ending predicates. A mock provider and fixed fallback accept the same context.

Example approved hint fragment:

```json
{"room_id":"room_01","level":1,"fact_ids":["hint.r1.1"],"text":"The handover memo tells you what kind of order matters."}
```

The AI service accepts `(player_message, authorized_context, prompt_version, character_config_version)` and returns `{dialogue, ai_mode}` after validation. Unknown output fields are ignored; there is no state patch or tool route to gameplay mutation. Prompt injection resistance supplements this structural boundary rather than replacing it.

## Narrative events and content

The engine emits semantic `GameEvent` records after deterministic actions, for example `item_collected` with `subject_id=isolation_fuse` and `narrative_key=item.isolation_fuse.collected`. The content layer maps a key to replaceable display/fallback text and optional asset IDs; the AI service may receive an **approved** event fact for contextual dialogue. No event contains a hardcoded Doctor Victor line, and changing narrative copy does not alter the event ID or rule.

```json
{
  "narrative_key": "item.isolation_fuse.collected",
  "content_version": "draft-1",
  "text_key": "narrative.fuse.collected.placeholder",
  "audio_asset_id": null,
  "character_id": "doctor_victor"
}
```

This is a placeholder content binding, not an approved line or implication about Doctor Victor's reaction. Endings follow the same pattern: the engine selects `ending_id`, then content/fallback text or an AI phrasing variant is chosen for that ID. The fallback must exist even if live AI or audio fails. Event ordering follows committed transitions, and reset clears the session's prior events and dialogue memory.

## Asset manifest

Versioned manifest entries map semantic IDs to exported frontend paths. The content owner maintains the source manifest at `backend/app/content/asset-manifest.json` and publishes the same JSON at `frontend/public/asset-manifest.json` for the browser; build or CI checks must catch drift between them. These are proposed target paths, not files implemented by this contract. The manifest contains asset metadata only, with no puzzle answers or hidden clue text. A missing `path` is valid for an unapproved asset; the UI renders `placeholder_label` and `alt_text`. Source media and provenance live under `assets/`; only exported media referenced by the manifest ship under `frontend/public/`. Audio is optional and cannot carry an exclusive clue.

```json
{
  "manifest_version": "draft-1",
  "assets": {
    "scene.room_01": {
      "kind": "image", "path": null,
      "placeholder_label": "Room 1 scene", "alt_text": "Room 1 interactive scene"
    },
    "object.r1_drawer": {
      "kind": "image", "path": null,
      "placeholder_label": "Desk drawer", "alt_text": "Desk drawer hotspot"
    },
    "audio.room_01.ambient": {
      "kind": "audio", "path": null,
      "placeholder_label": "", "alt_text": ""
    }
  }
}
```

For a populated entry, `path` is a runtime URL under `frontend/public/` such as `/assets/rooms/room-01.webp`, not an absolute filesystem path. The frontend must handle a null or failed URL. Each visible hotspot has readable text and keyboard focus independently of its image. Audio controls and subtitles/text are presentation concerns; no puzzle progression waits for playback.

## Cross-team handoff

Game architect and content owner freeze IDs and preconditions first; backend publishes schemas/OpenAPI and fixtures; frontend consumes those fixtures without local rule duplication; AI engineer consumes only the allowlisted context shape; prompt owner evaluates against fixed contexts; QA checks engine, API, UI, and AI boundaries. Any schema or ID change must state affected producers/consumers and update examples in all four contract documents. The parent integration owner resolves conflicting edits before merging.
