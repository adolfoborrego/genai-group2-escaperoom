---
name: game-design
description: Design or revise AI Containment room flow, player goals, clues, and endings when a task concerns the GDD or overall gameplay design; use puzzle-development for one puzzle's implementation data.
---

# Game design

Use for game flow and GDD changes across the three rooms. Read [decisions](../../../docs/decisions.md), [architecture](../../../docs/technical-architecture.md), and the preserved [legacy GDD](../../../docs/game-design.md) before proposing a change. The GDD's earlier character details are superseded; Doctor Victor's creative details remain unapproved.

## Inputs and output

Input: design request, affected rooms, current decisions, and any approved content constraints. Output: a reviewable flow or GDD change proposal with room IDs, player actions, clue availability, progression gates, narrative event IDs, and acceptance cases. Mark unresolved creative content as placeholder.

## Workflow

1. Trace how the change affects entry, exploration, puzzle, exit, and return travel in each affected room.
2. State deterministic conditions for progress and endings; keep solution checks in backend rules rather than dialogue.
3. Check that required clues and items are reachable before their gate, remain recoverable, and work without an LLM.
4. Define which facts are public, hidden, or eligible for Doctor Victor's authorized context. Do not assume his motives or history.
5. Record changed decisions and hand IDs, acceptance cases, and open questions to content, backend, frontend, and QA owners.

## Validation

Walk through all three rooms and each ending path, including invalid actions and return travel. Confirm the design preserves the three-room scope, has no soft lock, and does not depend on generated text for a puzzle result. Keep proposed mechanics distinct from approved mechanics.
