# AI Containment — repository rules

These rules apply to all project work. Read `docs/technical-architecture.md`, `docs/decisions.md`, and the existing GDD before changing game behavior. The existing GDD is `docs/game-design.md`; do not silently overwrite it. Record changes to its proposals in `docs/decisions.md` and update it only after team review.

## Product and source of truth

- Build a three room, single player, 2D point and click escape room for desktop browsers with React + TypeScript and Python + FastAPI.
- Doctor Victor is the central conversational character with ambiguous intentions. Use `DoctorVictorChat` or neutral identifiers such as `character_id: doctor_victor`; do not introduce the previous character name in new code, prompts, assets, or UI. Historical GDD reconciliation notes are the only documentation exception.
- Character personality, detailed backstory, visual appearance, voice, and final dialogue are pending team design. Keep them in replaceable content files and use clearly marked placeholders until approved. Do not infer them from the legacy GDD.
- Treat the backend game engine as the sole authority for inventory, puzzle results, room access, doors, hints, and endings. The frontend renders confirmed server state. Chat text is never a game command.
- The LLM receives an explicit allowlist of discovered facts and approved hint content. It may produce dialogue only. Never pass undiscovered solutions, internal rule tables, credentials, or the full canonical state to it.

## Implementation boundaries

- Keep deterministic game rules in `backend/app/game/`, separate from FastAPI, provider SDKs, and presentation text. Test them without network access or an LLM key.
- Put API request and response schemas in `backend/app/schemas/`. Document contract changes in `docs/technical-architecture.md` before dependent frontend and backend changes; coordinate schema changes with both owners.
- Keep model adapters, context selection, response validation, and fallback in `backend/app/ai/`. A provider failure must leave the game playable.
- Keep scene geometry and asset references declarative. Every hotspot needs a readable label and a placeholder rendering path. Audio must be optional and replaceable without changing game rules.
- Store narrative copy, character configuration, hint copy, and prompt templates as versioned content rather than embedding them in components or rule functions. No real provider keys in Git or browser code.
- Prefer small modules and existing framework features. Add dependencies only with a concrete use case and note them in a PR.

## Collaboration and verification

- Follow module ownership and integration boundaries in `docs/development-roadmap.md`. Ownership means primary reviewer and interface steward, not exclusive editing rights.
- Keep pull requests focused; call out changes to IDs, schemas, puzzle rules, context allowlists, and content versions. Preserve other students' work and inspect files before editing.
- Add meaningful deterministic tests for game rules and API invariants. Use mock AI responses for integration tests; use live provider tests only as optional evaluation.
- Verify that chat cannot alter state, hidden facts are absent from AI context and public state, invalid actions cannot unlock progress, and fallback works before merging relevant changes.
- Document GenAI experiments with prompt version, provider/model configuration, test context, observed output, and evaluation. Do not commit personal information or secrets.

## Agent orchestration and delegation

- Project scoped Codex role definitions live in `.codex/agents/`. They describe work specialties, not new game runtime components or replacements for the ten student role slots. The parent agent remains responsible for scope, integration, final verification, and the user-facing result.
- When the user requests delegation, or a task has independent bounded work that benefits from parallel execution, choose the smallest relevant set of specialist agents. For a small or tightly coupled task, work directly. Give each agent a concrete outcome, files it may edit, required inputs, and a handoff format.
- Use `game-architect` first for disputed boundaries, schema changes, or GDD reconciliation. Use `frontend-developer`, `backend-developer`, `llm-engineer`, `prompt-engineer`, and `game-content-developer` for their respective modules. Use `qa-engineer` for cross-module verification and `devops-documentation` for reproducible setup and delivery docs.
- Parallel tasks must have separate primary file ownership. If two tasks need the same file, sequence them or designate one editor and ask the other for review only. Shared worktrees and files can change while agents run; inspect current contents before editing and do not overwrite another agent's changes.
- Freeze or explicitly negotiate API schemas, content IDs, AI context fields, and prompt inputs before dependent work. The architect records decisions; producers publish examples or fixtures; consumers report mismatches instead of making private variants.
- Agent instructions do not grant tool permissions or override session approvals. Do not configure model, sandbox, provider, or tool privileges in role files unless the installed Codex format and project need require them. Never delegate creative finalization of Doctor Victor without team approval.
- Ask agents to hand back changed files, contract effects, tests run, remaining risks, and dependencies. The parent reviews these outputs, runs relevant integration checks, updates decisions when needed, and reports one coherent result.

### Project skill routing

Project workflows live in `.agents/skills/`. Load the relevant skill for the assigned task; role and skill names describe different things, so one agent may use several skills.

| Agent | Primary skills |
|---|---|
| `game-architect` | `game-design`, `game-state-management`, `project-documentation` |
| `frontend-developer` | `react-game-ui`, `asset-driven-game-ui`, `game-visual-qa`, `game-testing` |
| `backend-developer` | `fastapi-game-backend`, `game-state-management`, `puzzle-development`, `game-testing` |
| `llm-engineer` | `llm-character-integration`, `game-testing` |
| `prompt-engineer` | `prompt-engineering`, `llm-character-integration` |
| `game-content-developer` | `game-design`, `puzzle-development`, `project-documentation` |
| `qa-engineer` | `game-testing`, `game-state-management`, `puzzle-development` |
| `devops-documentation` | `project-documentation`, `game-testing` |
