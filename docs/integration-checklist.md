# Contract integration checklist

Status: review gate for the proposed [state/content schema](game-state-schema.md), [REST API](api-contracts.md), and [module boundaries](module-boundaries.md). This is a contract and handoff checklist, not implementation status. The [GDD](game-design.md) supplies provisional puzzle mechanics; [decisions](decisions.md) records approved and pending choices.

## Contract freeze before parallel modules

- [ ] Game architect, content, frontend, backend, AI, and QA owners review the same room/object/item/puzzle/ending IDs. Keep the GDD's three rooms and answers (`4729`, `B-D-A-C`, `ORION-ECHO-NOVA`) unless an explicit decision supersedes them.
- [ ] Freeze `GameState` fields, derived facts, action/rejection semantics, public projection, `Scene`, `GameEvent`, and content schema examples. No API field should expose private puzzle answers or undiscovered clues.
- [ ] Publish OpenAPI models and fixtures for start, partial Room 1, wrong puzzle attempt, Room 2 success, Room 3 protocol success, each ending, reset, and errors. The TypeScript client must be checked against those shapes.
- [ ] Freeze the AI allowlist: fact IDs, discovery rules, approved hint payload, recent event IDs, ending ID timing, and bounded dialogue history. Confirm that the provider sees no canonical state object or secrets.
- [ ] Agree content and asset manifest versions; publish the content-owned manifest to `frontend/public/asset-manifest.json` without drift and verify missing-asset behavior. Keep every clue available as text.
- [ ] Resolve the decisions below or label their temporary behavior in both backend and frontend fixtures.

## Independent team handoffs

| Producer | Consumer | Artifact and acceptance |
|---|---|---|
| Game design/content | Backend engine, frontend scenes, QA | Room/object/item/puzzle IDs, clue path, preconditions, hint tiers, ending choices; each critical clue reachable. |
| Backend engine | API and QA | Pure transition interface and invariant fixtures; invalid action leaves progress unchanged. |
| Backend API | Frontend and QA | OpenAPI and public state/scene JSON examples; backend-only fields absent. |
| Backend/API projection | AI engineer | Immutable `AuthorizedCharacterContext` fixture; hidden solution strings absent. |
| Prompt/content | AI engineer and QA | Versioned template and approved facts/hints; mock/fallback works with identical context shape. |
| Asset/content manifest | Frontend and QA | Stable IDs, null-path placeholders, alt text, optional audio; missing media does not block play. |
| QA | All owners | Deterministic test matrix, regression fixtures, and reproducible failures. |

## Acceptance paths

- [ ] Start creates an isolated Room 1 session. Inspect drawer/board/memo, collect card and memo, and confirm the R1 terminal rejects use/submission before card collection.
- [ ] R1 wrong but well-formed PIN increments `attempts.r1` only; `4729` solves R1 and permits Room 2. Repeated collection never duplicates items or events.
- [ ] Room 2 rejects early entry. Relay order `B-D-A-C` solves R2; wrong order leaves power gate closed. Diagnostic reveals `ECHO` only after success. Fuse remains collectable before/after solving and through return travel.
- [ ] Room 3 rejects early entry. `orion - echo - nova` is accepted after room progression; wrong/invalid input does not unlock endings. Confirm each keyword has a reachable clue and text equivalent.
- [ ] Cooperation and forced exit produce their respective ending IDs only after R3. Shutdown without fuse returns `FUSE_REQUIRED` and remains recoverable; with fuse produces `ending_shutdown`. Forced exit presents the GDD warning before confirmation.
- [ ] A completed session rejects gameplay mutations and chat except reset, per the proposed schema. Reset clears all state, events, and conversation memory and returns to Room 1 with the same game ID in the proposed v1 behavior.
- [ ] Chat, malformed model output, and prompt-injection text cannot alter inventory, puzzle results, doors, or endings. Provider failure returns mock/fallback dialogue without blocking deterministic play.
- [ ] Hotspots and puzzle controls support keyboard use, visible focus, and readable text. Missing images/audio show placeholders or silence with all clues still accessible.

## Unresolved inconsistencies and recommended decisions

| Topic | Existing tension | Recommendation for team decision |
|---|---|---|
| Doctor Victor vs legacy character | GDD assigns the former character a facility-control role, motives, personality, visual icon, voice, sample lines, and ending dialogue. | Keep only mechanical puzzle and ending IDs as provisional. Design Doctor Victor's role, personality, appearance, voice, and scripts separately; use neutral placeholders in the meantime. Revise GDD creative sections after approval. |
| GDD canonical example vs public API | GDD shows a full state object and abbreviates `/state` output, while architecture forbids hidden data in public responses. | Adopt the `PublicState` and `Scene` projection in [API contracts](api-contracts.md); never serialize canonical `GameState` directly. |
| Redundant puzzle/door flags | GDD example includes both `puzzles` and doors/power/protocol booleans. | Store puzzle completion once; derive doors, power, and protocol availability as [state schema](game-state-schema.md) specifies. |
| Reset session ID | GDD names a reset route but does not say whether it creates a new ID. | For v1, retain the ID, replace mutable state, clear AI memory, and return a fresh Room 1 view. Record this as a final decision before implementation. |
| Chat requests for hints | GDD mentions possible intent detection, while architecture favors a dedicated hint action. | For v1, only `/hint` advances tier; chat may point the player to the hint button without changing tier. Revisit if user testing requires natural language hint requests. |
| `use` interaction result | GDD lists `use` but does not specify how the UI learns terminal input shape. | Return non-progress `interaction` metadata after server validation; freeze its exact schema with OpenAPI. |
| R1 memo representation | GDD treats `memo_orion` as inventory and a document; architecture also has journal entries. | Keep the item ID in inventory and expose a corresponding journal entry; one drawer action may grant both card and memo, without duplication. |
| Input and HTTP validation | GDD suggests `400`; FastAPI commonly emits `422` for model validation. It does not set maximum answer/message lengths. | Choose one documented error policy and explicit bounds before frontend integration. Keep malformed input separate from a valid wrong attempt. |
| Ending choice and warning | GDD requires a warning for forced exit but does not define a server confirmation token. | Show a confirmation step in UI before sending `force_exit`; backend checks R3 and determines the ending. Decide whether an explicit confirmation field is needed after UX review. |
| Session durability | Architecture proposes in-memory sessions, but deployment and restart expectations are open. | Use a store interface and in-memory v1 only if demo hosting is single-process and restart loss is acceptable; otherwise choose persistence before API finalization. |
| AI memory and prompt output | GDD gives an illustrative structured reply and history suggestion, but no frozen size/schema. | Freeze a small bounded history policy and dialogue-only output before live integration; keep tests provider-free. |
| Asset/narrative approval | GDD contains legacy-specific copy and asset names, while final Doctor Victor design is pending. | Keep semantic event/asset IDs and null-path placeholders; approve all new character copy, art, and audio before replacing them. |

## Handoff rule

Every module PR should identify changed contract fields/IDs, affected producer and consumer modules, examples or fixtures updated, tests actually run, and remaining open decisions. The integration owner checks these four documents against OpenAPI and content data before merging cross-module changes. No module implementation begins solely because a contract is drafted; team review resolves the checklist's open choices first.
