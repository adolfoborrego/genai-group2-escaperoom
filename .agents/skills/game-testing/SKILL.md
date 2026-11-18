---
name: game-testing
description: Plan or execute AI Containment unit, API integration, mocked LLM, or full gameplay tests; use when verifying game mechanics and cross-module behavior.
---

# Game testing

Read the [verification plan](../../../docs/technical-architecture.md), [roadmap boundaries](../../../docs/development-roadmap.md), and [QA agent scope](../../../.codex/agents/qa-engineer.toml). Prefer behavior tests that cover an invariant or failure mode.

## Inputs and output

Input: changed contracts/rules, acceptance cases, available test commands, and representative states. Output: focused automated tests or a test plan with pass/fail evidence, reproduction steps, and remaining gaps.

## Workflow

1. Map the changed behavior to engine, API, UI, AI boundary, and complete gameplay paths.
2. Unit test deterministic transitions, invalid actions, idempotency, hint caps, room gates, endings, and reset.
3. Integration test public response filtering, session isolation, error handling, and frontend action consumption.
4. Mock provider success, timeout, malformed output, and attempted state-changing text. Use fixed fixtures for regression.
5. Exercise full paths through all three rooms and endings in a browser when UI exists; include keyboard access and offline fallback.

## Validation

No required test may depend on a live LLM API. Check assertions against observable behavior rather than private implementation details. Report exact commands and failures; do not claim unrun paths passed.
