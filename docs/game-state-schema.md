# Game state and content schemas

Status: proposed v1 implementation contract, pending the decisions in [integration checklist](integration-checklist.md). This document defines server-owned data; [API contracts](api-contracts.md) define the smaller public projection. Read the preserved [GDD](game-design.md) for puzzle details and [decisions](decisions.md) for character supersession. All IDs and examples here are candidates from the GDD until the team freezes content IDs.

Three-room update (D09, team review pending): [three-room-contract](three-room-contract.md) takes precedence where it differs; it defines the implemented content schema and leaves `GameState` fields unchanged.

## Canonical `GameState`

Only the backend stores and mutates this object. Sets are shown as JSON arrays with unique IDs. `puzzles` and `attempts` use the fixed puzzle IDs `r1`, `r2`, `r3`; `hint_levels` uses the fixed room IDs. Events and journal entries are append-only within one session. Conversation memory is stored separately by the AI service and is **not** a source of game progress.

| Field | Type | Meaning / invariant |
|---|---|---|
| `game_id` | UUID string | Opaque session key; never selected by the client. |
| `status` | `playing` or `completed` | A completed game accepts reset only. |
| `current_room` | `room_01` / `room_02` / `room_03` | Must be entered legally; does not imply the room's puzzle is solved. |
| `visited_rooms` | unique room ID array | Contains `current_room` and starts with `room_01`. |
| `inventory` | unique item ID array | Critical items cannot be consumed or lost in v1. |
| `inspected_hotspots` | unique object ID array | Records server-confirmed inspections for clue access. |
| `journal_entries` | unique content ID array | Records discovered documents and facts independently of chat. |
| `puzzles` | `{r1:boolean,r2:boolean,r3:boolean}` | Single writable source of puzzle completion. |
| `attempts` | `{r1:integer,r2:integer,r3:integer}` | Nonnegative; increments on a submitted incorrect answer only. |
| `hint_levels` | `{room_01:integer,room_02:integer,room_03:integer}` | Each value 0–3; only dedicated hint action advances it. |
| `events` | `GameEvent[]` | Backend-confirmed events; no raw LLM text. |
| `ending_id` | ending ID or `null` | Non-null exactly when `status=completed`. |

Example of a newly started canonical session:

```json
{
  "game_id": "11111111-1111-4111-8111-111111111111",
  "status": "playing",
  "current_room": "room_01",
  "visited_rooms": ["room_01"],
  "inventory": [],
  "inspected_hotspots": [],
  "journal_entries": [],
  "puzzles": {"r1": false, "r2": false, "r3": false},
  "attempts": {"r1": 0, "r2": 0, "r3": 0},
  "hint_levels": {"room_01": 0, "room_02": 0, "room_03": 0},
  "events": [{"event_id": "evt-1", "type": "game_started", "room_id": "room_01", "subject_id": null, "narrative_key": "game.started"}],
  "ending_id": null
}
```

`door_r1_unlocked = puzzles.r1`, `power_restored = door_r2_unlocked = puzzles.r2`, and `protocol_verified = puzzles.r3` are **derived**; do not store separately writable flags. `exit_choices_available` derives from `puzzles.r3` while status is `playing`. The public state projects only discovered information and does not serialize the canonical object wholesale.

## Content definitions

Content is versioned data, separate from engine code. Conditions are named backend predicates or structured prerequisites interpreted by trusted rules; do not evaluate arbitrary expressions from content. Public scene data is explicitly projected from these private definitions.

| Schema | Required fields | Boundary |
|---|---|---|
| `Room` | `id`, `display_name_key`, `objective_key`, `object_ids`, `puzzle_id`, `entry_condition`, `completion_condition`, `scene_asset_id` | Entry and completion conditions reference backend predicates, not generated prose. |
| `InteractiveObject` | `id`, `room_id`, `label_key`, `actions`, `asset_id`, `alt_text_key`, `visible_when`, `enabled_when`, `effect_id` | `actions` is a subset of `inspect`, `collect`, `use`, `move`; `move` routes to the destination room through `/move`. Server validates room and condition. `effect_id` maps to trusted behavior. |
| `InventoryItem` | `id`, `label_key`, `description_key`, `asset_id`, `critical`, `consumable` | Critical GDD items have `consumable=false`. `memo_orion` also grants a journal entry. |
| `Puzzle` | `id`, `room_id`, `input_kind`, `prerequisites`, `answer`, `normalizer_id`, `success_event`, `failure_feedback_key`, `hint_keys` | **Backend-only** `answer` and normalizer. Public views expose input shape and discovered instructions, not solution. |
| `GameEvent` | `event_id`, `type`, `room_id`, `subject_id`, `narrative_key` | Immutable fact emitted after a confirmed transition. `narrative_key` selects replaceable copy; it is not dialogue. |

`GameEvent.event_id` is an opaque string unique within one session; clients must not parse or construct it. `type` is one of `game_started`, `hotspot_inspected`, `item_collected`, `puzzle_failed`, `puzzle_solved`, `door_unlocked`, `room_entered`, `hint_requested`, `protocol_verified`, `ending_selected`. `room_id` is one of the three room IDs; `subject_id` is a stable object/item/puzzle/ending ID or `null`; `narrative_key` is a content key string. Add a new event type only with content, AI projection, API fixture, and QA review. Public API events are reduced records defined in [API contracts](api-contracts.md), not this canonical event object.

Illustrative private content fragment (solution data must never enter `/state`, scene, or AI context):

```json
{
  "room": {
    "id": "room_01", "display_name_key": "room.01.name", "objective_key": "room.01.objective",
    "object_ids": ["r1_camera", "r1_drawer", "r1_shift_board", "r1_terminal", "r1_door"],
    "puzzle_id": "r1", "entry_condition": "game_started", "completion_condition": "puzzle_r1_solved",
    "scene_asset_id": "scene.room_01"
  },
  "object": {
    "id": "r1_drawer", "room_id": "room_01", "label_key": "object.r1_drawer.label",
    "actions": ["inspect", "collect"], "asset_id": "object.r1_drawer",
    "alt_text_key": "object.r1_drawer.alt", "visible_when": "always", "enabled_when": "always",
    "effect_id": "collect_r1_drawer_contents"
  },
  "item": {
    "id": "security_card", "label_key": "item.security_card.label", "description_key": "item.security_card.description",
    "asset_id": "item.security_card", "critical": true, "consumable": false
  },
  "puzzle": {
    "id": "r1", "room_id": "room_01", "input_kind": "four_digit_pin",
    "prerequisites": ["has_security_card"], "answer": "4729", "normalizer_id": "exact_four_digits",
    "success_event": "puzzle_solved", "failure_feedback_key": "puzzle.r1.retry",
    "hint_keys": ["hint.r1.1", "hint.r1.2", "hint.r1.3"]
  }
}
```

Content IDs are stable join keys. Translated labels, assets, and narrative copy can change without changing IDs or engine rules. A content validation pass must reject missing object/item/puzzle/asset references before serving a room.

## Room gates and preserved puzzles

| Room | Entry | Completion and effect | Clue / item availability |
|---|---|---|---|
| `room_01` | Start/reset. | With `security_card`, submit exact PIN `4729`; set `puzzles.r1=true`, enabling `room_02`. | Drawer provides `security_card` and `memo_orion`; memo gives order and `ORION`, board gives digits. Terminal cannot accept the PIN before card collection. |
| `room_02` | `puzzles.r1=true` and a valid move. | Submit complete relay order `B-D-A-C`; set `puzzles.r2=true`, enabling `room_03`. | Manual gives ordering rules. Diagnostic reveals `ECHO` only after success. Cabinet offers recoverable optional `isolation_fuse` before or after R2. |
| `room_03` | `puzzles.r2=true` and a valid move. | Submit `ORION-ECHO-NOVA` in room order to set `puzzles.r3=true` and enable ending choice; the room/game completes only when a valid ending is selected. | R1 memo, R2 diagnostic after success, and R3 plate provide the three words. Input accepts case changes and spaces around separators. |

Accordingly, trusted `Room.entry_condition` IDs are `game_started`, `puzzle_r1_solved`, and `puzzle_r2_solved` for Rooms 1–3; `Room.completion_condition` IDs are `puzzle_r1_solved`, `puzzle_r2_solved`, and `ending_selected`. `puzzle_r3_solved` is a gate *within* Room 3, not completion of the game.

Wrong puzzle submissions increment the corresponding attempt count and emit `puzzle_failed`; they do not alter inventory, puzzle completion, or room access. Inputs with invalid shape are validation errors rather than puzzle attempts. No limit on retries. Prior rooms remain reachable once unlocked; critical clues remain inspectable. The GDD's Room 3 end state is a final choice, not a fourth room.

## Ending transitions

The client sends a choice only after `puzzles.r3=true` while in `room_03` and `status=playing`. The backend alone commits the ending. It then sets `status=completed`, `ending_id`, and appends `ending_selected`. Ending narration is selected from versioned content or generated **after** that event; it cannot change the ending.

| Choice ID | Extra precondition | Result |
|---|---|---|
| `cooperate` | None | `ending_cooperation` |
| `shutdown` | `isolation_fuse` in inventory | `ending_shutdown`; without fuse reject with `An isolation fuse is required.` and leave game playable. |
| `force_exit` | Explicit warning/confirmation in UI before submission | `ending_containment` |

The legacy GDD's character-specific ending labels and narration are not transferred to Doctor Victor. The three mechanical ending IDs and fuse gate remain provisional GDD specifications.

## Transition and event rules

The engine takes `(GameState, typed action, trusted content)` and returns `(new GameState, emitted events, feedback key)` or a typed rejection. Only committed transitions append events. A repeated collection is idempotent and does not duplicate an item or event. `inspect` adds the hotspot once and may append a journal entry. `request_hint` increments the current room's tier up to 3; a request at tier 3 returns tier 3 without further state change. `chat` does not call this transition function. `reset` replaces all mutable fields with start values; the proposed v1 contract retains the same `game_id` and clears chat memory (see [API contracts](api-contracts.md)).

Example event, with content resolved separately:

```json
{"event_id":"evt-7","type":"item_collected","room_id":"room_02","subject_id":"isolation_fuse","narrative_key":"item.isolation_fuse.collected"}
```

Event types include `game_started`, `hotspot_inspected`, `item_collected`, `puzzle_failed`, `puzzle_solved`, `door_unlocked`, `room_entered`, `hint_requested`, `protocol_verified`, and `ending_selected`. The engine emits semantic facts; content maps `narrative_key` to optional text/audio variants. No event contains a prewritten Doctor Victor line.
