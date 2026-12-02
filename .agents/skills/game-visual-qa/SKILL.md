---
name: game-visual-qa
description: Verify AI Containment's rendered game UI with screenshots and interaction checks; use for visual regressions, responsive layout, hotspot alignment, or accessibility review.
---

# Game visual QA

Read [the design system](../../../docs/design-system.md) for intended layouts and states. Use an available real browser tool such as Playwright for rendered evidence; do not claim a visual check from code inspection alone. Use `game-testing` for engine and API correctness.

## Inputs and outputs

Inputs: running frontend, reproducible game states or fixtures, supported desktop viewports, and expected scene asset/hotspot data. Outputs: inspected screenshots, findings with viewport and reproduction steps, targeted fixes or handoff, and explicit verification results.

## Workflow

1. Inspect the current screen in a browser and capture a baseline when useful. Verify loading, menu, each reachable room, chat, inventory, puzzle modal, errors, and endings without changing game mechanics.
2. Check 1920×1080, 1440×900, 1366×768, and 1280×720. Inspect narrower layouts when the UI supports them. Look for overflow, clipping, overlap, unreadable text, hidden controls, and inconsistent alignment.
3. Exercise keyboard focus, hotspot activation, inventory selection, chat entry, modal close, feedback, and room transitions. Compare hotspot positions with visible objects at every viewport; verify scene scaling preserves their coordinate mapping.
4. Inspect hover, focus, disabled, loading, success, and error states. Enable reduced motion and verify that animation is suppressed or simplified without losing feedback.
5. Fix significant visual defects in owned presentation files, then recheck the affected views. Save representative screenshots under `docs/screenshots/` when the task requests artifacts, and list exactly which screens and viewports were inspected.

## Quality bar

Use screenshots as evidence, not as the only test: interact with controls and inspect both visible results and browser errors. Report any view or state that could not be reached. Do not alter puzzle rules, backend APIs, or story progression to make a screenshot pass.
