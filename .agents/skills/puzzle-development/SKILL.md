---
name: puzzle-development
description: Create or revise a specific AI Containment puzzle, clue set, hint ladder, or validation data when the task concerns solvability and deterministic puzzle behavior.
---

# Puzzle development

Read the [legacy GDD puzzles](../../../docs/game-design.md) as proposals, the [decisions log](../../../docs/decisions.md) for approval status, and the [engine boundary](../../../docs/technical-architecture.md). Keep the three-room progression intact unless an approved decision changes it.

## Inputs and output

Input: room objective, approved IDs, available hotspots/items, intended solution and preconditions, accessibility needs. Output: puzzle data, clue path, ordered hint tiers, feedback for success/failure, and deterministic acceptance cases.

## Workflow

1. Write the exact solution and validation/normalization rule in backend-only content or engine rules.
2. Trace every clue from a reachable interaction to the player's deduction. Confirm required items cannot be lost or consumed prematurely.
3. Specify wrong-attempt feedback and retry behavior without permanent lockout.
4. Design hints from gentle direction to stronger guidance, each bounded by the engine's approved tier.
5. Provide accessible text equivalents for visual or audio clues and stable IDs for UI and tests.

## Validation

Test correct, incorrect, malformed, repeated, and early submissions without an LLM. Check uniqueness or document all accepted solutions. Verify public scene data and Doctor Victor context do not leak answers before discovery.
