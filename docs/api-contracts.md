# REST API contracts

Status: proposed v1 contract for parallel React, FastAPI, and AI work. Implement these shapes in FastAPI/OpenAPI only after team review. The routes follow the [GDD](game-design.md); the public projection and response details below narrow its abbreviated examples. Canonical and content schemas live in [game-state-schema](game-state-schema.md), ownership in [module-boundaries](module-boundaries.md).

Three-room update (D09, team review pending): [three-room-contract](three-room-contract.md) takes precedence where it differs; it changes `Scene`, `PublicState.ending`, `InteractionView`, `journal_entries`, `character_lines`, `scene` in mutation responses, `/ending` and error codes.

## Common rules and DTOs

- Base path: `/api/game`. JSON request/response bodies; opaque UUID `game_id` in the path. No client-supplied progress flags, inventory arrays, door state, or hint level.
- `PublicState`: `game_id:string`, `status:"playing"|"completed"`, `current_room:RoomId`, `visited_rooms:RoomId[]`, `inventory:InventoryView[]`, `journal_entries:JournalView[]`, `puzzles:{r1:boolean,r2:boolean,r3:boolean}`, `hint_level:integer` (current room, 0–3), `objective:string`, and `ending_id:EndingId|null`. It contains no puzzle answers, undiscovered item data, private event history, or prompt context.
- `InventoryView`: `{id:string,label:string,description:string,asset_id:string|null}` for a discovered item. `JournalView`: `{id:string,title:string,text:string}` for a discovered document/fact. IDs are stable; text is resolved replaceable content.
- `Scene`: `{room_id:RoomId,background_asset_id:string,hotspots:HotspotView[],available_ending_choices:EndingChoiceView[]}`. `HotspotView`: `{id:string,label:string,alt_text:string,actions:("inspect"|"collect"|"use"|"move")[],enabled:boolean,asset_id:string|null,target_room_id?:RoomId}`; `target_room_id` is required for a `move` hotspot and absent otherwise. `EndingChoiceView`: `{id:"cooperate"|"shutdown"|"force_exit",label:string,requires_confirmation:boolean,enabled:boolean}`; the array is empty until R3 is verified. The frontend resolves asset IDs through the [manifest](module-boundaries.md#asset-manifest).
- `InteractionView` (optional after `use`): `{kind:"puzzle",puzzle_id:"r1"|"r2"|"r3",input_kind:"four_digit_pin"|"relay_sequence"|"keyword_triplet",prompt:string}`. It opens a UI input but never marks a puzzle solved. `PublicEvent` (optional in mutation response): `{type:string,subject_id:string|null}` drawn from committed `GameEvent` records and filtered to discovered facts; `type` uses the event enum in [game-state-schema](game-state-schema.md). Do not expose the canonical event ID or narrative key by default.
- `feedback` is resolved player-facing text from versioned content, not LLM output. `events` is `PublicEvent[]` when present. Absent optional values are omitted, not `null`.
- The server validates every interaction against the **current** room and state. On successful mutation, return the updated public state. Chat is the only route that returns dialogue without a game-state mutation.

Complete start example. UUID and display strings are illustrative; the structure is normative for this draft:

```http
POST /api/game/start
Content-Type: application/json

{}
```

```json
{
  "game_id": "11111111-1111-4111-8111-111111111111",
  "state": {
    "game_id": "11111111-1111-4111-8111-111111111111",
    "status": "playing",
    "current_room": "room_01",
    "visited_rooms": ["room_01"],
    "inventory": [],
    "journal_entries": [],
    "puzzles": {"r1": false, "r2": false, "r3": false},
    "hint_level": 0,
    "objective": "Find a way to open the security door.",
    "ending_id": null
  },
  "scene": {
    "room_id": "room_01",
    "background_asset_id": "scene.room_01",
    "hotspots": [
      {"id":"r1_camera","label":"Surveillance Camera","alt_text":"Ceiling camera","actions":["inspect"],"enabled":true,"asset_id":"object.r1_camera"},
      {"id":"r1_drawer","label":"Research Desk Drawer","alt_text":"Desk drawer","actions":["inspect","collect"],"enabled":true,"asset_id":"object.r1_drawer"},
      {"id":"r1_shift_board","label":"Shift Log Board","alt_text":"Board of shift logs","actions":["inspect"],"enabled":true,"asset_id":"object.r1_shift_board"},
      {"id":"r1_terminal","label":"Security Terminal","alt_text":"Security terminal","actions":["use"],"enabled":false,"asset_id":"object.r1_terminal"},
      {"id":"r1_door","label":"Security Door","alt_text":"Locked security door","actions":["move"],"enabled":false,"asset_id":"object.r1_door","target_room_id":"room_02"}
    ],
    "available_ending_choices": []
  }
}
```

The example lists all five Room 1 hotspots from the GDD. `enabled=false` on the terminal means the card prerequisite is not yet met; `enabled=false` on the door means R1 is unsolved. The backend still rejects forged `use`, submission, or `move` requests.

## Endpoints

| Method and path | Request | Success response | Notes |
|---|---|---|---|
| `POST /api/game/start` | `{}` | `201 {game_id, state: PublicState, scene: Scene}` | Creates a separate session. |
| `GET /api/game/{game_id}/state` | no body | `200 {state: PublicState, scene: Scene}` | Safe refresh; no hidden content. |
| `POST /api/game/{game_id}/interact` | `{object_id, action}` | `200 {state, feedback, interaction?, journal_entry?, events?}` | `action` is `inspect`, `collect`, or `use`. `interaction` can tell UI to open a puzzle input; it is not progress. Door hotspots use `/move` instead. |
| `POST /api/game/{game_id}/puzzle/submit` | `{puzzle_id, answer}` | `200 {correct, feedback, state, events?}` | A well-formed wrong answer returns `correct=false` and increments attempts privately. |
| `POST /api/game/{game_id}/move` | `{room_id}` | `200 {state, scene, events?}` | Invalid room or locked gate is an error; no optimistic move. |
| `POST /api/game/{game_id}/chat` | `{message}` | `200 {reply, ai_mode}` | `ai_mode` is `live`, `mock`, `fallback`, or `filtered`; `filtered` means a game-topic gate answered before the provider. No state patch. |
| `POST /api/game/{game_id}/hint` | `{room_id}` | `200 {hint_level, hint_text, state}` | Only current room accepted; tier 3 repeats without increasing. |
| `POST /api/game/{game_id}/ending` | `{choice}` | `200 {ending_id, narrative, state}` | Choice is `cooperate`, `shutdown`, or `force_exit`; ending ID is backend-selected. |
| `POST /api/game/{game_id}/reset` | `{}` | `200 {state, scene}` | Proposed: reuse game ID, reset all state and AI memory. |

`answer` is a string: R1 is exactly four digits, R2 is a complete relay sequence such as `B-D-A-C`, and R3 is three words separated by hyphens (case-insensitive, spaces around separators allowed). An invalid shape is `400`; a well-formed but incorrect solution is `200 correct=false`. Inputs are bounded, with exact length limits settled in OpenAPI. The frontend's R2 Undo/Reset controls edit its **local pending sequence** only; submission sends one complete answer.

## Action mapping and examples

| UI action | HTTP call | Backend effect |
|---|---|---|
| Click/focus and activate hotspot to inspect | `interact` with `inspect` | Confirm inspection; return discovered text/journal entry where applicable. |
| Collect card, memo, or fuse | `interact` with `collect` | Validate room/object; add item once, reveal associated entry. |
| Open terminal/panel | `interact` with `use` | Check prerequisites; return `interaction` metadata for local modal. |
| Submit puzzle modal | `puzzle/submit` | Validate answer and update only canonical puzzle state on success. |
| Select room on map or activate a door hotspot | `move` with destination `room_id` | Check gate and update `current_room`; the hotspot's `move` action is a UI affordance, not a different backend operation. |
| Send Doctor Victor chat | `chat` | Return dialogue only. |
| Press Ask for a hint | `hint` | Backend advances approved tier and returns text. |
| Confirm ending choice | `ending` | Validate R3 and fuse requirement, commit ending. |
| Press Reset game | `reset` | Replace session with initial state, clear chat history. |

The drawer collection below is a complete mutation response. Later examples focus on route-specific fields; production responses must include the full fields in the endpoint table.

```json
{"object_id":"r1_drawer","action":"collect"}
```

```json
{
  "state": {
    "game_id": "11111111-1111-4111-8111-111111111111",
    "status": "playing",
    "current_room": "room_01",
    "visited_rooms": ["room_01"],
    "inventory": [
      {"id":"security_card","label":"Security Card","description":"A researcher credential.","asset_id":"item.security_card"},
      {"id":"memo_orion","label":"Security Handover Memo","description":"A handover document.","asset_id":"item.memo_orion"}
    ],
    "journal_entries": [
      {"id":"memo_orion","title":"Security Handover Memo","text":"Security handover: access entries follow Arrival, Calibration, Lockdown, Evacuation. Emergency protocol keyword: ORION."}
    ],
    "puzzles": {"r1": false, "r2": false, "r3": false},
    "hint_level": 0,
    "objective": "Find a way to open the security door.",
    "ending_id": null
  },
  "feedback": "You found a security card and a handover memo.",
  "journal_entry": {"id":"memo_orion","title":"Security Handover Memo","text":"Security handover: access entries follow Arrival, Calibration, Lockdown, Evacuation. Emergency protocol keyword: ORION."},
  "events": [
    {"type":"item_collected","subject_id":"security_card"},
    {"type":"item_collected","subject_id":"memo_orion"}
  ]
}
```

Drawer collection grants `security_card` and `memo_orion` together as specified by the GDD; the public state lists both discovered items. The memo text is resolved through the journal projection, not generated by the LLM. Its exact prose remains content-owner editable while the clue facts and `ORION` stay preserved.

```json
{"puzzle_id":"r1","answer":"4729"}
```

```json
{"correct":true,"feedback":"Security override accepted. Door unlocked.","events":[{"type":"puzzle_solved","subject_id":"r1"}]}
```

The production response also includes `state.puzzles.r1=true`. For R2 send `{"puzzle_id":"r2","answer":"B-D-A-C"}`; for R3 send `{"puzzle_id":"r3","answer":"orion - echo - nova"}`. The R2 diagnostic exposes `ECHO` only after R2 success.

After collecting the card, `interact` with `{"object_id":"r1_terminal","action":"use"}` returns `interaction: {"kind":"puzzle","puzzle_id":"r1","input_kind":"four_digit_pin","prompt":"Enter the four-digit access PIN."}` alongside a full `state` and `feedback`. `interaction` is omitted for a simple inspection or collection.

```json
{"room_id":"room_02"}
```

On an allowed `move`, `state.current_room` and `scene.room_id` both become `room_02`. Before R1 is solved, the same request receives `409 ROOM_LOCKED` and leaves state unchanged.

```json
{"message":"Can you explain what I have found?"}
```

```json
{"reply":"Placeholder response based on the facts you have discovered.","ai_mode":"mock"}
```

The chat sample is explicitly placeholder copy, not Doctor Victor's final voice. A chat message asking for a hint does **not** advance hint level in this draft; the dedicated hint action does.

```json
{"room_id":"room_01"}
```

The first `hint` response has `hint_level=1`, approved `hint_text`, and the updated `state.hint_level=1`. The GDD's three fixed hint tiers remain the source of hint content; the model may only rephrase within the authorized tier when that behavior is approved.

```json
{"choice":"shutdown"}
```

With `puzzles.r3=true` and `isolation_fuse` held, the response has `ending_id="ending_shutdown"`, `state.status="completed"`, and a versioned/fallback `narrative` string. Without the fuse, it is a `409 FUSE_REQUIRED` error. `force_exit` requires a visible warning and confirmation in the frontend before this request; the backend still checks R3 and selects `ending_containment`.

## Errors and reset

Error body (no private state):

```json
{"error":{"code":"FUSE_REQUIRED","message":"An isolation fuse is required."}}
```

| HTTP | Code examples | Meaning |
|---|---|---|
| `400` | `INVALID_ACTION`, `INVALID_ANSWER_FORMAT`, `INVALID_ROOM` | Malformed or unsupported input; no transition. Framework validation may use `422` unless deliberately normalized—decide before OpenAPI freeze. |
| `404` | `GAME_NOT_FOUND`, `OBJECT_NOT_FOUND` | Unknown session or object. |
| `409` | `PRECONDITION_FAILED`, `ROOM_LOCKED`, `FUSE_REQUIRED`, `GAME_COMPLETED` | Valid input but state forbids the action; no transition. |
| `429` | `CHAT_RATE_LIMITED` | Chat protection only; deterministic play remains available. |
| `503` | `AI_UNAVAILABLE` | Use only if fallback cannot answer; normal provider failure returns `200 ai_mode=fallback`. |

Reset is always available, including after an ending. Proposed v1 behavior keeps `game_id`, clears inventory/journal/inspections/puzzles/attempts/hints/events and AI memory, returns to `room_01`, and emits a new `game_started` event. Starting a separate new game always issues a new ID. If persistence or shared hosting changes, revisit the session-store decision rather than changing client action semantics silently.
