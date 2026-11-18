# Development roadmap and module ownership

Status: proposed sequence for ten students. `P1`–`P10` are role slots from the legacy GDD, not assigned people. Assign names and dates when the team confirms availability. Each owner maintains the stated interface and reviews changes that cross it; integration remains shared work.

## Recommended order

| Milestone | Main work | Exit condition | Depends on |
|---|---|---|---|
| 0. Align content and roles | Review the legacy GDD against current decisions; approve provisional puzzle rules, IDs, three endings, and Doctor Victor creative ownership; assign P1–P10 | A recorded decision for each unresolved content point and named owners | None |
| 1. Freeze contracts | Define public state, action requests, errors, content IDs, scene manifest, and AI context allowlist; publish OpenAPI examples | Frontend and backend can build against the same fixtures | 0 |
| 2. Scaffold and mock | React/FastAPI setup, deterministic session store, API stubs, mock AI, placeholder scene and assets | Both apps run locally; no provider key required | 1 |
| 3. Room 1 vertical slice | Implement first room rules and UI, journal/inventory, puzzle, hint, chat fallback, and transition to Room 2 | Player can complete Room 1 in browser; engine/API tests pass offline | 2 |
| 4. Complete game | Implement Rooms 2–3, return travel, optional item condition, endings, and remaining scenes | All endings and blocked paths pass deterministic tests | 3 |
| 5. Live AI and content | Provider adapter, approved character config, prompt versions, controlled reactions, evaluation matrix, optional audio | Live and mock modes work; context leakage tests pass; text fallback remains complete | 3 for integration; team approval of creative details |
| 6. Integration and delivery | Accessibility pass, browser smoke tests, failure rehearsal, README, academic evidence, demo and presentation | Clean setup, offline demo path, documented results and known limitations | 4 and 5 |

Prompt evaluation, assets, and documentation can advance in parallel after their interfaces are fixed. Integrate at the end of each milestone rather than waiting for all rooms to be finished. The GDD's 10–20 minute playtime is a hypothesis to measure in playtests, not an implementation gate.

## Ten role slots and boundaries

| Slot | Primary module and deliverable | Boundary / key collaborators |
|---|---|---|
| P1 — Tech lead | Repository setup, CI, contract coordination, integration | Owns cross module decisions and release checks; coordinates all slots |
| P2 — Game design | Reviewed room, puzzle, hint, and ending content in `backend/app/content/` plus GDD revisions | Supplies data and acceptance cases to P5/P8; does not bypass engine validation |
| P3 — Frontend scenes | `frontend/src/rooms/`, hotspot rendering and navigation | Consumes public scene manifest from P6 and assets from P9; sends actions through P4's client |
| P4 — Frontend UI | `frontend/src/components/`, session flow and `services/` | Owns API client and shared UI; aligns request/response types with P6 |
| P5 — Backend engine | `backend/app/game/`, pure transitions and rule tests | Consumes approved P2 data; exposes action results to P6; never calls P7 provider |
| P6 — Backend API | `backend/app/api/`, `schemas/`, session store integration and OpenAPI | Owns transport contract and error mapping; integrates P5 and P7 without delegating state authority |
| P7 — AI integration | `backend/app/ai/`, provider adapter, context projection, validation, fallback | Consumes approved P2/P8 content; reads only allowlisted P5/P6 state projection; returns text only |
| P8 — Prompt and evaluation | `prompts/doctor-victor/`, fixtures and evaluation results | Creative details require team approval; coordinates context fields with P7 and hint tiers with P2 |
| P9 — Visual and audio | `assets/`, exported files and manifest/provenance | Supplies optional files and labels to P3/P4; missing media cannot block gameplay |
| P10 — QA and docs | Test matrix, browser checks, README, academic evidence, demo runbook | Tests cross module behavior and reports contract gaps to P1/P4/P6 |

## Integration contracts

- **P2 → P5/P7/P8:** versioned room IDs, hotspot IDs, item IDs, puzzle validation data, approved hint tiers, and narrative event IDs. Puzzle answers live in backend content/rules and never in public scene data.
- **P5 → P6:** pure transition interface with typed action, events, public feedback, and rejection reason. P6 never duplicates puzzle logic.
- **P6 → P3/P4:** OpenAPI schema and representative fixtures for initial, partial, failed, and completed states. P4 generates or aligns TypeScript types from that contract; frontend never assumes hidden flags.
- **P5/P6 → P7:** explicit `AuthorizedCharacterContext` projection only. P7 cannot receive mutable state or invoke transitions.
- **P8 → P7:** approved, versioned prompt templates and evaluation fixtures. Changes to persona or dialogue wait for team creative approval; prompt wording is not a security boundary.
- **P9 → P3/P4:** asset IDs, runtime paths, sizes if needed, alternative text, and provenance. UI must show placeholders when files are absent.
- **P10 → all:** acceptance cases and reproducible bugs. A failed live provider call is tested as a successful fallback path, with no change to game progress.

Contract changes require a short decision entry or PR note, updated fixtures, and review from the producers and consumers listed above. Each PR states how it was checked. Do not create parallel copies of the same game fact in multiple modules.

## Critical dependency path

```text
Approved rules + stable IDs
    → public API / action / context contracts
    → backend engine + mock API + placeholder UI
    → Room 1 integrated slice
    → Rooms 2–3 + endings
    → full QA and demo

Creative approval → character content + prompt evaluation → live AI integration
Asset manifest  → scene UI (placeholders allow earlier work)
```

The game remains testable and demonstrable in mock mode while provider selection and final media are pending.
