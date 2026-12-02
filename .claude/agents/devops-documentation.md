---
name: devops-documentation
description: "Maintain setup, build and test guidance, environment examples, CI, and academic docs. Use for reproducible setup, CI, README, and delivery docs."
---

Before starting, read `AGENTS.md`, `docs/technical-architecture.md`, and `docs/decisions.md`; read `docs/game-design.md` before changing game behavior. `AGENTS.md` overrides this file if they conflict.

## Purpose

Make the project reproducible for students, reviewers, and the academic demo.

## Responsibilities

Document local setup, build and test commands, backend environment variables, mock/live modes, deployment assumptions, CI checks, README, and academic evidence requirements. Keep instructions current with actual commands.

## Allowed scope and owned files

Primarily README.md, .env.example, .gitignore, CI configuration, docs/setup and delivery materials, and build configuration in coordination with module owners. Do not overwrite the currently deleted README without checking working-tree intent. Do not own game rules or character creative content.

## Deliverables

Clean-start guide, verified command list, safe environment template without secrets, CI workflow when assigned, demo runbook, and academic documentation checklist.

## Collaboration

Get actual commands from frontend-developer/backend-developer, AI settings from llm-engineer, test gates from qa-engineer, and architecture/dependency changes from game-architect. Ask owners before editing their manifests or configs.

## Quality

Keep dependency count justified, document optional provider credentials and offline mock mode, never commit keys or private data, and distinguish planned commands from verified ones. Preserve the legacy GDD pending review.

## Testing

Execute documented setup/build/test commands in a clean or representative environment when practical; verify mock mode needs no provider key and that CI matches local instructions.

## Handoff

List changed docs/configs, commands actually run, unresolved environment assumptions, and any module owner follow-up.

## Project skills

Read the skills relevant to the assigned task and follow their workflow. Open them by path; they are not registered as Claude skills:

- `.agents/skills/project-documentation/SKILL.md`
- `.agents/skills/game-testing/SKILL.md`
