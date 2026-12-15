# Delivery checklist

**Prepared:** 2026-12-02 for revision `1c6bbbc`. Checked items have evidence in [final-audit.md](final-audit.md); unchecked items need an owner and actual completion evidence. The [historical test report](test-report.md) and [current three-room contract](three-room-contract.md) provide additional detail.

## Stable mock-mode presentation

- [x] Three deterministic rooms, gates, invalid-action handling, return travel, and all endings have automated coverage: 281 backend tests passed on this audit.
- [x] Mock Doctor Victor chat, room context, three hint tiers per room, fallback, and state isolation have automated coverage without credentials.
- [x] FastAPI `/health`, game start, and mock chat passed a fresh TestClient smoke.
- [x] Frontend TypeScript and Vite built by direct Node commands (39 modules); Vite dev reached ready on a local port.
- [ ] **High:** fix or work around Windows npm commands at the current repository path containing `&`. Preferred: use a checkout path without `&` and rerun the documented README commands. Verified fallback from `frontend/`: `node node_modules/typescript/bin/tsc -b`, then `node node_modules/vite/bin/vite.js build`. Direct Vite dev was verified ready with `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort`; choose and retest the demo port.
- [ ] Rehearse one fresh browser path from start to an ending on the presentation machine, including chat, hint, reset/restart and the fuse recovery choice. The three browser ending paths in [test-report.md](test-report.md) were run on 2026-11-25 and were **not** rerun during this audit.
- [ ] Confirm the presentation viewport and scroll to Doctor Victor chat when the sidebar is full (open cosmetic issue B8).
- [ ] Prepare an offline/mock backup if the live provider or network is unavailable; do not make deterministic play depend on a key.

## Academic evidence to collect from the team

- [ ] **High:** log actual Doctor Victor model outputs for the nine fixed cases, provider/model/settings, prompt/content revisions, reviewer scores, and decisions. [The current log](../prompts/experiments/EXPERIMENT-LOG.md) is a template only. If no live run is possible, label the proposed evaluation as incomplete.
- [ ] Reconcile the dataset's example contexts with runtime authorized context before comparing runs; then compare any new prompt version on the same fixed cases. Do not claim `v2`/`v3` experiments until they exist.
- [ ] Name the ten students or actual participating team members, their responsibilities, evidence links, and review/approval roles. [P1–P10](development-roadmap.md) are unassigned slots, not proof of individual work.
- [ ] Record which GenAI tools each person actually used, for what task, with artifact/provenance and rights where relevant. The repository currently proves an adapter, mock tests, prompt drafts, and historical browser QA, not generated final assets or live LLM evaluation.
- [ ] Obtain team approval for Doctor Victor's final creative content and any final visuals/audio before claiming them complete. Five music tracks and 65 CC0 sound effects are present and wired, but the music remains `not tested` and fit/approval evidence is pending (see [music and sounds](music-and-sounds.md)).
- [ ] Prepare the final academic PDF and slides with title, members, links, run instructions, architecture, design, verified GenAI use, prompt evidence, division of work, tests and limitations, as described in [GDD §15](game-design.md). No such final PDF or slide deck was verified in this repository.

## Repository and configuration review

- [x] The tracked source/config and four repository commits were heuristically checked for common embedded key/private-key signatures; no exposed credential was found. `.env` files are ignored, and [AI settings](../backend/app/ai/settings.py) read the key from the backend environment. This check cannot cover external accounts or private files outside Git.
- [x] Direct dependencies have concrete uses: backend `fastapi`, `uvicorn`, `httpx`, `pytest`; frontend React, Vite, TypeScript and their type/build packages. No unnecessary direct dependency was identified.
- [ ] **Medium:** decide whether to pin/lock Python dependencies for a reproducible final setup. `backend/requirements.txt` uses version ranges; frontend has `package-lock.json`. There is no tracked CI workflow. A lock/CI gate would improve repeatability but is not required for the mock demo if the presentation environment is frozen and retested.
- [x] Missing live credentials produce an explicit startup error in live mode; default mock mode starts without a key. A configured runtime provider failure is covered by fallback tests.
- [ ] Do not claim unverified screen-reader, cross-browser, zoom, performance, multi-worker, or live-model results. Process-local sessions and page-reload reset remain documented limitations.

## Final handoff

The team lead should resolve the High setup item, decide whether the academic GenAI evidence can be completed, assign the remaining items to real people, and record a final rehearsal result. Use [presentation-outline.md](presentation-outline.md) as a time budget; replace every placeholder claim with observed evidence before presenting.
