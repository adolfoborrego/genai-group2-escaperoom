# Architecture decisions and open requirements

This log records the updated project direction. The existing `docs/game-design.md` is preserved as a legacy design draft. Its character specific content does not override the decisions below. Update this log when the team accepts or changes a proposal.

## Accepted from the project brief

| ID | Decision | Reason / consequence |
|---|---|---|
| D01 | Desktop browser, single player, 2D point and click escape room with three rooms | Matches the intended academic scope; no mobile or multiplayer work is planned |
| D02 | React + TypeScript frontend, Python + FastAPI backend | Stable separation between rendering and authoritative game rules |
| D03 | Backend owns all game state and validates every action | Inventory, puzzles, doors, hints, and endings cannot be changed by client or LLM text |
| D04 | Configurable LLM provider with mock/fallback mode | Enables comparison and a reliable offline demo; no mechanics depend on API availability |
| D05 | Doctor Victor is the central conversational character, with ambiguous intentions | Use this name in new UI, prompts, interfaces, and docs; character details remain to be designed |
| D06 | AI sees only explicitly authorized game context and returns dialogue only | Limits spoilers and prevents generated text from acting as a game command |
| D07 | Content, character settings, media, and story text are replaceable | The team can finalize creative work without rewriting game rules |
| D08 | Ten students develop in parallel with explicit module ownership | Contract milestones and cross module reviews reduce integration conflicts |

## GDD reconciliation

| GDD topic | Current treatment |
|---|---|
| Earlier central character named AURA | Superseded by Doctor Victor. Historical references remain only in the untouched GDD until its content rewrite is approved. No new code or prompt should use that identifier. |
| Earlier character specified as the facility control AI, including motives and backstory | Not accepted for Doctor Victor. The team must decide his role and history; architecture assumes only a conversational character who receives authorized context. |
| Fixed personality, visual icon, voice, sample lines, and base prompt | Not accepted for Doctor Victor. Use neutral, clearly labeled placeholders; do not carry those creative choices into runtime content. |
| Three rooms, puzzle flow, item IDs, progression gates, three ending IDs | Useful provisional design. Confirm exact rules, labels, and narrative consequences before freezing content and API fixtures. |
| Contextual chat, three hint levels, adaptive narrative, mock mode | Retained as functional goals. Hint progression remains deterministic and controlled by backend. |
| Proposed `/api/game/*` routes and ten role slots | Retained as drafts; exact schemas and named owners must be finalized before parallel implementation. |
| GDD location | The file is now `docs/game-design.md`. Preserve its contents during character and narrative reconciliation. |

## Proposed implementation choices to confirm

| ID | Proposal | Decision needed by |
|---|---|---|
| P01 | Use an in memory, per game session store for the first demo, behind a small store interface | Contract milestone; confirm whether restart persistence or multiple workers are required |
| P02 | Use REST endpoints from the GDD, with a public state projection and stable IDs | Contract milestone; settle exact request/response shapes and error behavior |
| P03 | Use a dedicated hint endpoint; ordinary chat never increases hint level | Contract milestone; settle whether chat can ever explicitly request a hint |
| P04 | Use versioned content files for rooms, hints, narrative, character config, and prompts | Content milestone; settle file format and approval owner without adding a CMS |
| P05 | Keep room rules deterministic and validate AI output as text only | Engine and AI milestones; define accepted output shape and fallback copy |

## Rooms 2–3 implementation decisions (team review pending)

Working choices for the current implementation. None is team approved yet.

| ID | Decision | Reason / consequence |
|---|---|---|
| D09 | `docs/three-room-contract.md` is the working contract for the three rooms and takes precedence over conflicting shapes in the earlier proposals (P02, P04) | Adds scene name/map/status, `scene` in mutation responses, `journal_entries`, `character_lines` and the `ending` object; GDD solutions, gates and endings are unchanged |
| D10 | Map travel is allowed to any room whose entry gate is open, from any room; moving to the current room is a no-op | Implements the GDD 2.3 anti-lock rule; the fuse stays recoverable from Room 3 |
| D11 | The Room 3 terminal does not require each clue to have been discovered | GDD 6.3 does not gate on discovery; it is never inferred from `puzzles.r3` |
| D12 | A completed game rejects chat and hints (`409 GAME_COMPLETED`) and accepts only reset, which keeps the game ID and clears AI memory; a chat in flight during a reset is discarded (`409 SESSION_RESET`) | Ending text is fixed versioned content; AI-phrased ending narration is deferred |
| D13 | Only the hint endpoint advances a hint tier (P03 for v1); the model sees only the current room's approved tier | Chat may repeat an approved hint, never raise its level |
| D14 | Doctor Victor's context contains only satisfied `knowledge` facts of visited rooms; validator data lives in a separate backend-only policy never sent to a provider | Keeps answers, undiscovered keywords and unapproved hints out of AI context (D06) |
| D15 | `doc_maintenance_log`, `doc_isolation_notice` and `doc_lazarus_fragment` are included as draft, optional lore that is not in the GDD (source: narrative bible v0.1, under review) | They gate nothing, carry no puzzle keyword, say nothing about Doctor Victor and are not AI knowledge; removable without rule changes. `doc_welcome_card` and `doc_researcher_note` are excluded because they name the superseded character |
| D16 | Legacy UI labels, the relay warning and ending copy use neutral draft text (shutdown label `Shut down the core`); the proposed trust system is not implemented | Doctor Victor's role in the endings is undecided; ending IDs and the fuse gate are unchanged |
| D17 | Deliberately deferred GDD items: mute control (3); character line on camera inspection (4.2) and on puzzle failure (7.3); core display climax chat (6.2); chat rate limit (7.7); progress after a page reload (FR-15). By design, ordinary chat messages containing hint words (pin, code, answer) get the hint-control text | No audio exists yet; no line copy is approved, and content can add `event_lines` without code; the normal chat serves the core display for now; FR-15 is COULD, so a reload starts a new game; hint-word replies keep answers behind the hint control |
| D18 | Asset-driven frontend redesign (presentation only): a title screen now starts the session; the room art is shown in a shared 2:1 crop with hotspots measured on the artwork; music plays from the five tracks in `assets/tracks/`, exported to `frontend/public/assets/audio/` and listed in the frontend asset manifest under the IDs proposed in `prompts/music/README.md`; the mute control deferred in D17 now exists | No API, rule, content or prompt change. Track choice follows the music briefs (fuse cue after the fuse is taken in Room 2; decision music from `protocol_verified` until an ending is chosen). The tracks are still `not tested` for fit and need team approval; see `docs/asset-inventory.md` and `docs/visual-qa-report.md` |
| D19 | Add a `groq` provider preset for the course demonstration, using a backend-only `GROQ_API_KEY`, a replaceable Groq model ID, bounded requests, and the existing dialogue validator and fallback | Reuses the provider-independent HTTP adapter; adds no SDK, changes no game rules or API contracts, and keeps mock mode available. The team must verify account access, actual free-tier limits, and live dialogue before presenting. |
| D20 | Constrain Doctor Victor chat to the game with a default local topic gate, an optional local Hugging Face multilingual classifier, active prompt `v3`, and provisional neutral character/event copy | Unrelated requests are redirected before Groq, while the existing allowlist and output validator remain authoritative. The local model is optional because it needs a sizeable first download; neither classifier nor prompt is a guarantee against every indirect off-topic request. Final creative approval and real dialogue evaluation remain open. |
| D21 | Load `backend/.env` at normal startup and select Groq automatically when `GROQ_API_KEY` is present and the provider is unset | Fixes the demo configuration gap: a valid key alone previously left the default provider on mock. An explicit provider selection still takes precedence; no game contract or rule changes. |
| D22 | Admit specific English and Spanish game questions about relays and AI shutdown, and send the current room's public name and objective in Doctor Victor's allowlisted context | Accent normalization previously missed relay plurals, and the AI shutdown phrase had no game term. Explicit room context prevents old dialogue from dominating after travel. Off-topic vetoes, undiscovered-fact filtering, output validation, and engine authority remain in place. |
| D23 | Classify broad game question families locally and give Doctor Victor explicit public discovery and progress lists | Exact singular keyword matches filtered natural questions about the player's objective and discoveries. The wider rule still applies the unrelated-topic veto first. The model receives only labels already visible in public state; puzzle answers and hidden outcomes remain outside its context. |

## Missing requirements and questions for the team

1. Assign real students to P1–P10, academic dates, integration checkpoints, and review ownership.
2. Approve Doctor Victor's personality, role, detailed backstory, appearance, voice, and final dialogue, or explicitly leave any of them as placeholders for the first demo.
3. Confirm puzzle solutions, clues, item IDs, room names, ending conditions, and how the legacy narrative should be rewritten around Doctor Victor.
4. Confirm the Groq account's Free-tier access, model availability, rate limits, credentials owner, and any institutional data handling constraints. Keep mock mode available regardless.
5. Decide whether sessions must survive backend restart and whether the demo needs concurrent workers or shared hosting.
6. Freeze OpenAPI schemas, public state fields, content versioning, chat history length, and the approved context allowlist.
7. Set target desktop viewport, asset style and provenance requirements, accessibility acceptance criteria, and whether audio is in scope.
8. Decide deployment target, test browser set, and whether the final deliverable includes a hosted demo.

These open choices do not block contract drafting or a mock based Room 1 prototype; they must be resolved before dependent modules are considered final.
