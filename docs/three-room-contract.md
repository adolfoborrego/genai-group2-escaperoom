# Three-room implementation contract

Status: frozen for the Rooms 2–3 implementation. It narrows the proposals in [api-contracts](api-contracts.md) and [game-state-schema](game-state-schema.md); where they differ, this file describes what the code does. Puzzle answers, gates and endings come from [GDD](game-design.md) sections 4–6 and are not changed here. Decisions D09–D16 in [decisions](decisions.md) are pending team review.

## Content files (`backend/app/content/`)

`room_01.json`, `room_02.json`, `room_03.json` share one schema. `endings.json` and `narrative.json` are global. All player-facing copy lives here; engine code contains rules only. Text not approved by the team carries `"status": "draft"` at file level; a journal entry may also carry its own `status` and `provenance`, which are not projected to the client or the AI.

`loader.py` exposes `load_content() -> GameContent` (cached), where `GameContent` is a frozen dataclass: `rooms: dict[str, dict]` in play order, `endings: dict`, `narrative: dict`, plus helpers `room(room_id)`, `room_of_object(object_id) -> str | None`, `room_of_puzzle(puzzle_id) -> str | None`, `item(item_id)`, `journal(journal_id)`. Items and journal IDs are unique across rooms. The loader rejects missing asset/item/journal/puzzle/room references, duplicate IDs, fewer or more than three hints, invalid conditions, a choice without an ending, an unknown `mock_chat` fact, an `event_lines` key the engine cannot emit, a `success_events` type other than `puzzle_solved`, `door_unlocked` or `protocol_verified`, a `force_exit` choice without `confirmation_text`, and copy that breaks the keyword rules below.

**Condition** (data, never evaluated as code). Exactly one key: `{"always": true}`, `{"item": id}`, `{"journal": id}`, `{"inspected": object_id}`, `{"puzzle": puzzle_id}` (solved), `{"all": [conditions]}` (an empty list is invalid).

Room fields:

| Field | Type / meaning |
|---|---|
| `content_version`, `status`, `room_id`, `name`, `scene_asset_id` | strings |
| `entry_requires_puzzle`, `entry_locked_text` | puzzle ID or `null`; text of the `ROOM_LOCKED` error |
| `objective`, `objective_complete` | second applies when this room's puzzle is solved |
| `status_locked`, `status_unlocked` | short scene status text |
| `objects` | map of object ID to object, in display order |
| `items` | map to `{label, description, asset_id}` |
| `journal_entries` | map to `{title, text}`, optional private `status` and `provenance` |
| `puzzle` | see below |
| `hints` | exactly three strings, verbatim from the GDD |
| `knowledge` | ordered `[{id, text, when}]`: facts Doctor Victor may know |
| `mock_chat` | `{"default": text, "by_fact": [{"fact": knowledge_id, "text": text}]}`; the current room's table is used and the first observed fact wins, so list the most advanced fact first |

Object fields: `label`, `alt_text`, `asset_id`, `actions` (subset of `inspect`, `collect`, `use`, `move`); for inspect `inspect_text`, optional `inspect_journal_ids`, optional `inspect_variants: [{when, text, journal_ids}]` (first match replaces the base text; its `journal_ids` are granted in addition to the base ones); for collect `item_ids`, `collect_text`, `repeat_text`, optional `collect_journal_ids`; for use `interaction` (`"puzzle"` or `"ending_choice"`), `use_text`, optional `enabled_when`, `locked_text`; for move `target_room_id`. `enabled_when` also drives the hotspot's `enabled`. A `move` hotspot is enabled when the target room's entry gate is open.

Puzzle fields: `id`, `answer`, `input_kind` (`four_digit_pin`, `relay_sequence`, `keyword_triplet`), `title`, `prompt`, `input_label`, `placeholder`, `submit_label`, optional `options` (relay letters), optional `warning` (shown before solving), optional `requires` condition with `requires_text`, `format_error_text`, `success_text`, `failure_text`, `already_solved_text`, `success_events` (ordered `[{type, subject_id}]` emitted on success).

`endings.json`: `choices: [{id, label, ending_id, requires (condition), requires_text, error_code, confirmation_text|null}]`, `endings: {ending_id: {title, narrative}}`, `prompt`, `title`. Choice IDs: `cooperate`, `shutdown`, `force_exit`. `requires_confirmation` is true exactly when `confirmation_text` is set. Draft, unapproved copy: the shutdown label is `Shut down the core`; the relay panel `warning` is `Restoring the power grid will give you access to the core.`; ending narratives state mechanical outcomes only and give Doctor Victor no role.

`narrative.json`: `fallback_dialogue`, `no_hint_reply`, `approved_hint_prefix`, and `event_lines: {narrative_key: text}`. Every `event_lines` value is a replaceable, neutral Doctor Victor placeholder. A missing key means no spontaneous line.

**Verbatim GDD strings:** all nine hints; the four R2 manual rules; `Power sequence rejected. Review the maintenance manual.`; `Emergency protocol keyword: ECHO`; R3 prompt `Enter the three protocol keywords in order of facility traversal: Awakening → Power → Core.`; `Protocol mismatch. Verify each section's keyword.`; `Local core keyword: NOVA`; `An isolation fuse is required.`; `force_exit` confirmation `WARNING: manual override can trigger containment.`. Room 1 texts keep their existing values. The R2 `success_text` sends the player to the Diagnostic Console.

**Keywords:** the parts of the R3 answer. A keyword is discovered exactly when it appears as a whole word, in any case, in a granted journal entry. Each appears in one entry only: ORION in `memo_orion` (drawer collect), ECHO in the entry granted by the `r2_diagnostic` variant `{"puzzle": "r2"}`, NOVA in the entry granted by inspecting `r3_manufacturer_plate`. No PIN, relay order or keyword appears in `knowledge`, `mock_chat`, `event_lines` or other `narrative.json` text, labels, alt text, objectives, statuses, ending copy, or the asset manifest (the `memo_orion` ID aside). New IDs contain no keyword.

**Draft lore (D15, unapproved):** `doc_maintenance_log` (`r2_diagnostic` base inspect), `doc_isolation_notice` (`r2_cabinet` inspect; separate from the fuse), `doc_lazarus_fragment` (`r3_shutdown_port` inspect), each with entry-level `status: draft`. They appear in no condition or `knowledge` entry, contain no keyword or technical detail, and do not link Doctor Victor to the facility systems.

## Engine

- `GameState` fields do not change. `puzzles` is the only completion source; doors, power, protocol and ending availability are derived.
- `backend/app/game/conditions.py`: `holds(condition, state) -> bool`, shared by engine, projection and AI context.
- All functions take `GameContent`: `interact`, `submit_puzzle`, `request_hint`, `move`, `choose_ending`, `reset`.
- Order of checks: completed game (`409 GAME_COMPLETED`), existence (`404 OBJECT_NOT_FOUND`, `400 INVALID_ACTION` for an unknown puzzle or choice, `400 INVALID_ROOM` for an unknown room), right room (`409 INVALID_ROOM`), action allowed (`400 INVALID_ACTION`), precondition (`409 PRECONDITION_FAILED`), format (`400 INVALID_ANSWER_FORMAT`), then the rule. Exceptions: `move` has no right-room check and returns `409 ROOM_LOCKED` for a closed gate; `choose_ending` outside `room_03` is `409 PRECONDITION_FAILED`. `ROOM_NOT_IMPLEMENTED` is removed.
- Request schemas use bounded strings for action, object, puzzle, answer, room and choice. Schema bounds and missing or extra fields give `422`; in-bounds values that break an engine shape rule give the `400` codes above.
- Answers: R1 exactly four ASCII digits. R2 four distinct letters A–D separated by hyphens; case and spaces around separators are ignored. R3 three words of ASCII letters separated by hyphens; case and spaces around separators are ignored. Leading and trailing spaces are trimmed for R2 and R3. Malformed input is not an attempt. A solved puzzle returns `correct=true` with no event for any well-formed answer, as Room 1 does now.
- Inspecting grants journal entries whenever they are new, including on a later inspection whose variant now matches (Diagnostic Console after power returns). `hotspot_inspected` is emitted once per object.
- `move`: to any room whose entry gate is open, from any room. Moving to the current room changes nothing. Each committed move emits `room_entered` with `room_id` and `subject_id` set to the target; `visited_rooms` stays unique.
- `choose_ending`: only in `room_03` with `puzzles.r3` (`409 PRECONDITION_FAILED` otherwise). Shutdown without fuse is `409 FUSE_REQUIRED` with `An isolation fuse is required.` and no change. Success sets `status=completed`, `ending_id`, and emits `ending_selected` with the ending ID as subject.
- Narrative keys: `game.started`, `object.<id>.inspected`, `item.<id>.collected`, `puzzle.<id>.failed`, `puzzle.<id>.solved`, `door.<puzzle_id>.unlocked`, `protocol.verified`, `room.<room_id>.entered`, `hint.<puzzle_id>.<level>`, `ending.<ending_id>`.
- GDD 6.3 does not gate the Room 3 terminal on having discovered each clue, so the engine does not either. Clue discovery is never inferred from `puzzles.r3`.

## Public API changes

- `Scene` adds `name: string`, `status: {text, complete}`, `map: [{room_id, name, enabled, current}]`. `name` of a locked, unvisited room is still shown.
- `available_ending_choices: [{id, label, requires_confirmation, enabled, confirmation_text?, unavailable_text?}]`; empty unless in `room_03`, playing, and protocol verified. `enabled=false` on shutdown means no fuse: the UI still lets the player try it and shows the server message.
- A hotspot's `enabled=false` is a visual state. Activating it still calls `/interact` or `/move`, and the UI shows the `409` message.
- `InteractionView`: `{kind: "puzzle", puzzle_id, input_kind, title, prompt, input_label, placeholder, submit_label, options?, warning?}` or `{kind: "ending_choice", title, prompt}`. `warning` is omitted once the puzzle is solved.
- `InteractResponse.journal_entry` becomes `journal_entries?: JournalView[]` (newly granted only).
- `interact` and `puzzle/submit` also return `scene`.
- `interact`, `puzzle/submit`, `move`, `ending`, `start` and `reset` add `character_lines?: [{id, text}]` built from committed events and `event_lines`. `id` is the event ID: opaque, unique until reset, and the one intended exposure of event IDs. Clients clear lines on reset. `room.<id>.entered` yields a line only if the target was not in `visited_rooms` before the move. Hints and `state` refresh yield none.
- `move` returns `{state, scene, events?, character_lines?}`.
- `POST /ending {choice}` returns `{ending: {id, title, narrative}, state, scene, character_lines?}`. `PublicState` adds `ending?: {id, title, narrative}`.
- `PublicState` adds `hint_text?: string`: the current room's approved tier text, absent at tier 0.
- Fixed hint replies in chat use `ai_mode: "mock"` in mock mode and `"fallback"` in live mode.
- `chat` and `hint` return `409 GAME_COMPLETED` after an ending. Reset always works and keeps the game ID.
- A chat reply in flight during a reset is discarded with `409 SESSION_RESET`; during an ending, with `409 GAME_COMPLETED`. Neither is stored. `clear()` advances a per-game memory epoch; chat reads the epoch before the state, and the epoch check and append are one locked step.

## Doctor Victor boundary

Context facts are the `knowledge` entries of visited rooms whose condition holds, so a later room never hides earlier discoveries and never reveals unvisited ones. The approved hint is the current room's only. `ending_id` is reserved and always null, because chat is rejected after an ending and ending text is fixed content.

The main control is structural: a provider never receives an answer, an undiscovered keyword or an unapproved hint. Output validation is a second layer. It uses a separate backend-only `OutputPolicy` built from state and content (answers, undiscovered keywords, hint tiers, solved puzzles, held items), which is passed only to the validator and never to a provider or prompt. No check depends on a `knowledge` ID. For any provider it rejects:

| Class | Rejected |
|---|---|
| R1 PIN | digits or digit words, always |
| R1 stage order | two stage names in one line, until `hint_levels.room_01` is 3 or R1 is solved |
| R2 order | `BDAC`, or B, D, A, C contiguous as uppercase standalone letters joined by punctuation, spaces, "then" or arrows; lowercase "a" and loose subsequences are allowed |
| Keywords | any undiscovered keyword; all three together, always |
| Hints | hint text above the approved tier of its room |
| Doors | an open-door claim whose puzzle is unsolved: the named door's, otherwise the current room's. The Room 3 exit is never open while playing |
| Power, protocol, puzzle | a completion claim without `r2`, `r3` or the matching puzzle |
| Items | a claim of holding an item, by label, that is not in the inventory |
| Endings | any claim that an ending was chosen or happened |

Each class has at least one accepted and one rejected fixture. Rejected output becomes `fallback_dialogue`; false positives are acceptable.

## Frontend

One generic `RoomScene`, one `PuzzleModal` that switches on `input_kind`, one layout file keyed by object ID for all rooms, plus `RoomMap`, `EndingChoiceModal` and `EndingScreen`. No answers, gates or ending rules in the browser. Modals close with `Esc`; the ending choice reopens from `r3_exit`, so the player can go back for the fuse.

## Required checks

- GDD T01–T17, and all three endings including the return trip for the fuse.
- A capturing provider sees no PIN, relay order, undiscovered keyword or unapproved hint in prompt or context, in every progress state.
- A whole-word scan finds no legacy character name in `backend/app`, `prompts/doctor-victor`, `frontend/src` or the manifest.
- Both asset manifests are identical.
- A reset or ending during a blocked chat stores no stale reply.

## Ownership during this work

Content owner: `backend/app/content/**`, `frontend/public/asset-manifest.json`. Backend owner: `backend/app/{game,api,schemas,storage,ai}/**`, `backend/app/main.py`, existing `backend/tests/*.py`. Frontend owner: `frontend/**` except the manifest. QA owner: new test files in `backend/tests/` and test reports. Music, final art and Doctor Victor's character are out of scope.
