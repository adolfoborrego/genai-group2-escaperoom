# Final technical and academic readiness audit

**Audit date:** 2026-12-02. **Repository revision:** `1c6bbbc` (`Added changes from day 2`). This report distinguishes checks run during this audit from [the earlier test report](test-report.md). The [three-room contract](three-room-contract.md) describes the implemented behavior; the [GDD](game-design.md) remains the original design reference, including superseded character material.

## Readiness verdict

The deterministic game is suitable for a **mock-mode presentation after the Windows setup command is corrected or the repository is placed at a path without `&`**. No blocking game-rule defect was confirmed by the current automated run. Academic evidence for live GenAI behavior and prompt iteration is incomplete; present those as limitations until the team records real experiments. The current browser build and API smoke are fresh checks, while the three complete browser endings are evidence from 2026-11-25 and were not replayed in this audit.

Severity here means: **High** requires a fix or an explicit demo workaround before presentation; **Medium** weakens the academic claim or evidence; **Low** is a usability or documentation gap that does not block the mock-mode game. No Critical issue was confirmed.

## Evidence run during this audit

| Check | Result and limit |
|---|---|
| Backend automated suite | `PYTHONDONTWRITEBYTECODE=1`, then `backend/.venv/Scripts/python.exe -m pytest backend/tests -q -p no:cacheprovider` from the repository root: **281 passed**, 1 upstream Starlette/httpx deprecation warning, 43.03 s. No live API key required. |
| API smoke | FastAPI TestClient: `/health` returned 200, `/api/game/start` returned 201 in `room_01`, and `/chat` returned 200 with `ai_mode=mock`. |
| Frontend build | Direct `node node_modules/typescript/bin/tsc -b` and `node node_modules/vite/bin/vite.js build` from `frontend/`: **passed**, Vite built 39 modules. The documented npm build command failed at the current Windows path; see issue A1. |
| Missing live credentials | With `DOCTOR_VICTOR_PROVIDER=openai_compatible`, a model and URL set, and an empty key, `AISettings.from_env().make_provider()` raised `ValueError: Live Doctor Victor provider requires model, URL, and API key`. This is a startup configuration error. Runtime provider outages use fallback and are covered by automated tests; no live provider was called during this audit. |
| Browser gameplay | [The 2026-11-25 report](test-report.md) records all three endings, fuse recovery, keyboard paths, and mock chat in a browser. **No fresh browser walkthrough** was run on revision `1c6bbbc`. |

The suite covers GDD T01–T17, correct and invalid answers, room gates, backtracking, `ECHO` reveal timing, three ending choices, fuse rejection and recovery, reset, session isolation, mock chat, progressive hints, provider failure, and prompt injection cases ([tests](../backend/tests/)). The engine derives progress from server state; chat does not call game transitions. The GDD solutions remain `4729`, `B-D-A-C`, and `ORION-ECHO-NOVA` in backend content. The frontend build and API smoke confirm each side runs, but a full fresh browser integration test remains outstanding.

## Issues and minimum action

| ID | Severity | Finding | Minimum action for presentation |
|---|---|---|---|
| A1 | **High — setup** | At the current path containing `GenAI&LMs`, `npm.cmd --prefix frontend run build` fails in Windows command resolution (`Cannot find module .../Master/typescript/bin/tsc`). Direct Node invocations pass. [README](../README.md) still gives npm commands. | Move/copy the repository to a path without `&`, or document and rehearse direct Node commands for build and Vite dev. Verify the chosen launch path on the presentation machine. |
| A2 | **High — academic evidence** | Only Doctor Victor prompt `v1` exists. The [experiment log](../prompts/experiments/EXPERIMENT-LOG.md) has a template row, not observed outputs or scores. No live model or v1/v2/v3 comparison is recorded. | Run the fixed dataset with a chosen model under approved credentials; record actual outputs, settings, ratings, failures, and revision decisions. If this cannot be done, explicitly present the evaluation plan and limitation rather than claiming iterative prompt results. |
| A3 | **Medium — attribution** | The [roadmap](development-roadmap.md) defines P1–P10 role slots but no named student assignments or individual contribution evidence. Actual GenAI tools used by the team are not fully recorded. | Have each member confirm their work, tool use, and artifact/commit links. Add only verified names and contributions to the final academic submission. |
| A4 | **Medium — live behavior** | The configurable OpenAI-compatible adapter exists, but live dialogue quality, character consistency, cost, and service latency were not tested. Missing live credentials prevent startup in live mode; mock mode needs none. | Use mock mode for the stable demo. If showing live mode, first run and record a controlled provider evaluation, timeout rehearsal, and budget/credential handling. |
| A5 | **Low — browser freshness/accessibility** | The prior browser test predates this audit. Screen readers, other browsers, zoom levels, and slow-provider UI were not verified; chat can fall below the fold at 1280×800 after side panels fill ([B8](test-report.md)). | Rehearse one complete path on the presentation browser, scroll to the chat when needed, and avoid unverified accessibility claims. |
| A6 | **Low — documentation drift** | Some early architecture/checklist text remains phrased as a proposal while [three-room-contract.md](three-room-contract.md) documents current code; Earlier snapshots of the music README said only Room 1 was implemented; this is corrected in [music and sounds](music-and-sounds.md) and [music README](../prompts/music/README.md). The main README quotes versions from a previous machine; this audit machine reported Python 3.12.10 and Node 22.14.0. | Link the current contract and this audit in the handout; correct stale wording and record the actual demo machine versions. |
| A7 | **Medium — reproducibility** | Backend dependencies use version ranges without a Python lockfile, and no tracked CI workflow exists. Frontend has a lockfile. | Freeze and retest the presentation environment; consider a Python lock/constraints file and a CI test/build gate for a later reproducible handoff. |

No exposed credential or unnecessary direct dependency was confirmed in the reviewed source and manifests; the credential and dependency scan scope and commands are recorded in the [delivery checklist](delivery-checklist.md). This is not a claim about external accounts or private files outside the repository.

## Known scope limits

- Game sessions live in one backend process. A backend restart or page reload loses the active browser game; multi-worker/shared persistence is not implemented.
- Final Doctor Victor personality, backstory, voice, art, and music remain unapproved. Room assets use labeled placeholders; five music tracks were generated with Stable Audio and wired, but fit review and provenance details remain pending (see [music and sounds](music-and-sounds.md)).
- Trust mechanics, chat rate limiting, some event-specific character lines, and audio controls are deferred in [decisions D17](decisions.md). These do not prevent deterministic completion.
- Automated mock and validator tests cannot establish the quality or truthfulness of arbitrary live-model prose. Any live claim needs separate evaluation.

## Team responsibility map

The [development roadmap](development-roadmap.md) defines **unassigned role slots**, not verified individual contributions. P1 coordinates architecture and integration; P2 owns game rules and content; P3 builds room scenes; P4 owns shared frontend UI and API consumption; P5 owns the deterministic engine; P6 owns FastAPI, schemas and sessions; P7 owns provider/context/validation; P8 owns prompts and evaluation; P9 owns optional visual/audio assets and provenance; P10 owns QA and documentation. The team must attach names and actual artifact evidence before using this map as a contribution statement.

## Recommended minimum sequence

1. Choose a safe demo path and verify backend startup, frontend dev server, and one mock-mode browser route on the presentation machine.
2. Record the missing prompt experiment results and actual team/tool contributions if the academic submission will claim them.
3. Freeze a demo route and backup; keep mock mode as the reliable fallback. Report the unresolved limits openly.

See [prompt evaluation](prompt-evaluation-report.md), [delivery checklist](delivery-checklist.md), and [presentation outline](presentation-outline.md).
