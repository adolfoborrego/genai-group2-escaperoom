---
name: react-game-ui
description: Build or revise React and TypeScript player UI for AI Containment, including room scenes, hotspots, inventory, chat, hints, and puzzle controls; use when the task is frontend behavior or layout.
---

# React game UI

Read the [frontend boundary](../../../docs/technical-architecture.md) and the [frontend agent scope](../../../.codex/agents/frontend-developer.toml). The API public projection is the UI's source of game progress.

## Inputs and output

Input: approved public API types or fixtures, scene and hotspot manifest, asset IDs, and requested UI behavior. Output: reusable React components, typed API calls, and focused UI tests or verification notes.

## Workflow

1. Inspect existing components and the public contract. Raise missing fields before inventing client-only progress state.
2. Separate scene rendering, action dispatch, and reusable panels. Keep only temporary input and presentation state locally.
3. Render hotspots from declarative data with readable labels, focus indication, keyboard activation, and text alternatives.
4. Show server-confirmed inventory, doors, puzzle outcomes, hints, and endings. Handle loading, rejected actions, fallback dialogue, and retry states.
5. Use the asset manifest; render labeled placeholders for missing imagery. Keep audio optional and dialogue visible as text.

## Validation

Check a desktop layout and narrower viewport for usable controls without assuming a final visual design. Test action dispatch against mocked responses, rejected transitions, keyboard flow, and missing assets. Do not put puzzle answers or rule checks in frontend code.
