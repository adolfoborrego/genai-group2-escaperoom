---
name: sci-fi-game-design-system
description: Design or refine AI Containment's cohesive sci-fi visual system, game HUD, and replaceable scene assets; use for visual direction, layout, styling, or component consistency work.
---

# Sci-fi game design system

Read [the design system](../../../docs/design-system.md) for the current tokens and component rules, and [the frontend boundary](../../../docs/technical-architecture.md) before changing UI. Use `react-game-ui` for behavior and API integration.

## Inputs and outputs

Inputs: existing screen and component structure, current asset manifest, target viewport, and approved content. Outputs: reusable visual tokens and components, scene-focused layouts, replaceable asset references, and a concise design handoff. Do not invent Doctor Victor's final appearance, dialogue, or lore.

## Workflow

1. Inspect rendered screens and existing styles. Identify hierarchy, alignment, typography, and interaction inconsistencies.
2. Extend the documented token scale for color, type, spacing, borders, and motion before adding one-off values. Keep dark surfaces, restrained cyan interaction accents, and sparing warning red consistent across screens.
3. Give the room scene most of the available space. Align status, chat, inventory, and controls to a common grid; keep overlays usable without obscuring essential hotspots.
4. Build shared visual primitives where repetition warrants them. Include clear hover, focus, selected, disabled, loading, success, and error states.
5. Keep images, iconography, and audio replaceable through existing asset references. Supply legible placeholders and text alternatives when assets are absent.
6. Check desktop and narrower layouts, contrast, keyboard focus, and reduced-motion behavior. Record design decisions in `docs/design-system.md`.

## Boundaries

Visual work may change presentation and temporary UI state. Preserve server-authoritative game rules, puzzle solutions, inventory, Doctor Victor behavior, and API contracts. Use `game-visual-qa` for rendered screenshot and interaction checks.
