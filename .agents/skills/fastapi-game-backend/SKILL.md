---
name: fastapi-game-backend
description: Implement or revise AI Containment FastAPI routes, schemas, service wiring, and session access when a task concerns the HTTP backend; use game-state-management for transition rules.
---

# FastAPI game backend

Use the [API and game boundaries](../../../docs/technical-architecture.md) and [backend agent scope](../../../.codex/agents/backend-developer.toml). Existing GDD routes are proposals until frozen in OpenAPI.

## Inputs and output

Input: approved action and public-state contract, engine service interface, session-store behavior, and endpoint acceptance cases. Output: typed request/response models, thin FastAPI routes, error mapping, OpenAPI examples, and automated tests.

## Workflow

1. Inspect existing routes and schemas; agree on contract changes with frontend and architecture owners.
2. Validate path/body inputs with typed models. Resolve the session by opaque game ID and pass a typed action to the deterministic engine.
3. Return only the public state projection and approved feedback. Map malformed input, missing sessions, and failed preconditions consistently.
4. Keep session storage behind a small interface. Read AI dialogue through the AI service; never accept model output as a state patch.
5. Update contract examples and dependent fixtures when fields or error behavior change.

## Validation

Run API tests for valid and invalid actions, session isolation, reset, status codes, and hidden-field exclusion. Use a mock AI service; tests must run without provider credentials. Avoid duplicating puzzle rules in routes.
