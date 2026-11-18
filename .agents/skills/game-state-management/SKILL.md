---
name: game-state-management
description: Design or change AI Containment's canonical state, deterministic transitions, inventory, room gates, hint levels, and endings; use when correctness of game progress is the main concern.
---

# Game state management

Read the [state and action contract](../../../docs/technical-architecture.md) and [accepted decisions](../../../docs/decisions.md). The backend is authoritative; chat and frontend actions cannot set progress flags directly.

## Inputs and output

Input: approved action, current state shape, puzzle/content IDs, and transition invariants. Output: a pure transition or state-model change with public projection updates and deterministic tests.

## Workflow

1. Define preconditions, state changes, events, and rejection for the action before editing code.
2. Keep one canonical source for puzzle completion; derive door access, restored power, and ending availability from it.
3. Validate room access, item ownership, repeated collection, hint cap, and finished-game behavior in the engine.
4. Project only discovered information into API responses and the separate authorized character context.
5. Update schemas and fixtures with backend, frontend, AI, and QA owners when a state field changes.

## Minimal transition example

`collect(item_id)` checks the current room and hotspot, adds the item once, then emits `item_collected`; a second collection leaves inventory unchanged.

## Validation

Test positive, negative, repeated, out-of-order, and reset paths without an LLM. Assert rejected actions do not unlock a room, alter inventory, or select an ending. Avoid duplicate mutable flags that can disagree.
