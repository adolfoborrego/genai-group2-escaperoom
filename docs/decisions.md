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

## Missing requirements and questions for the team

1. Assign real students to P1–P10, academic dates, integration checkpoints, and review ownership.
2. Approve Doctor Victor's personality, role, detailed backstory, appearance, voice, and final dialogue, or explicitly leave any of them as placeholders for the first demo.
3. Confirm puzzle solutions, clues, item IDs, room names, ending conditions, and how the legacy narrative should be rewritten around Doctor Victor.
4. Choose provider/model, credentials source, budget, timeout, and any institutional data handling constraints. Keep mock mode available regardless.
5. Decide whether sessions must survive backend restart and whether the demo needs concurrent workers or shared hosting.
6. Freeze OpenAPI schemas, public state fields, content versioning, chat history length, and the approved context allowlist.
7. Set target desktop viewport, asset style and provenance requirements, accessibility acceptance criteria, and whether audio is in scope.
8. Decide deployment target, test browser set, and whether the final deliverable includes a hosted demo.

These open choices do not block contract drafting or a mock based Room 1 prototype; they must be resolved before dependent modules are considered final.
