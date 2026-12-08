---
name: asset-driven-game-ui
description: Derive AI Containment's UI from its real art, icons and music, and keep the single-viewport game layout, hotspot alignment, notifications and audio consistent; use when adding or replacing assets, changing scene layout, hotspots, HUD, toasts or music.
---

# Asset-driven game UI

Read the [asset inventory](../../../docs/asset-inventory.md), the [design system](../../../docs/design-system.md) and the latest [visual QA report](../../../docs/visual-qa-report.md). Use `react-game-ui` for behaviour and API wiring and `game-visual-qa` for review discipline; this skill adds the asset and layout rules that sit between them.

## Inputs and outputs

Inputs: files under `frontend/public/assets/` and `assets/`, `frontend/public/asset-manifest.json`, the room content IDs, and the music briefs in `prompts/music/`. Outputs: manifest entries, scene geometry in `frontend/src/rooms/roomLayouts.ts`, token or component changes, updated inventory and QA docs, and screenshots.

## 1. Inspect assets before designing

1. List every file recursively. Open each image (do not trust its name) and record its pixel size, format, alpha and what it shows. Probe each audio file (duration, rate, size) and compare checksums to catch duplicates.
2. Measure baked-in letterbox bars or text on scene art (a row-brightness scan works). Never show them.
3. Sample the art's palette and map it to tokens. Change tokens in `styles.css` and `docs/design-system.md` together.
4. Find how each asset is referenced (manifest ID, CSS url, import). Note missing references and unused files in `docs/asset-inventory.md`. Never rename, overwrite or delete an asset; export copies to `frontend/public/` when a runtime path is needed.

## 2. Scenes and hotspots

- Each room has `sceneArt[room]`: source size, a crop in fractions of the source image (shared 2:1 frame), and hotspots in fractions of the source image with an optional label side (`below`, `above`, `above-start`, `left`, `right`).
- Measure hotspot points on the image itself. Check them by drawing the points onto the cropped image before touching the UI.
- Never position hotspots in viewport pixels. The frame is sized by `width: min(100cqw, 200cqh); aspect-ratio: 2/1`, and both image and hotspots use percentages of that frame.
- After a change, `frontend/qa/visual_qa.py` must report drift ≤ 1.5 px and no label overlap or clipping. Update its `ART` table to match.

## 3. Single-viewport layout

- `.game-shell` is a 100dvh grid (HUD / stage + comms / inventory). Give every grid child `min-width: 0; min-height: 0`.
- Only internal regions scroll: chat log, hint text, feedback, journal page, modal bodies, ending text. Do not fix overflow by hiding it on the page or on panels.
- Fit new UI into the fixed rows (`--hud-h`, `--context-h`, `--inventory-h`), or make it an overlay (modal, drawer, toast). Do not add a row that pushes the scene.

## 4. Icons

- Use object and item icons from `assets/icons/` through the manifest for markers, slots and toasts.
- Draw any missing UI glyph in `frontend/src/ui/Icon.tsx` on the same 24 × 24 grid with a 2 px round stroke.

## 5. Notifications

- Use `useNotifications().notify({ tone, title, message, key?, sticky?, iconSrc? })`. Never use `alert`/`confirm` or per-component banners.
- Tones: info, success, warning, error and victor. Use sticky only for errors the player must act on (connection, session).
- Room titles and narrative beats use `cinematic()`. Dialogue stays in the Doctor Victor channel. Long text goes to the journal modal.
- Toasts live in the top-left of the play area because no room has hotspots there. If new art places an object there, move the stack and rerun QA.

## 6. Audio

- Register tracks in the manifest (`kind: "audio"`) and map them in `TRACK_ASSETS` in `frontend/src/audio/audioManager.ts`.
- Choose the track in `App` from server state, following the briefs in `prompts/music/`.
- Use `useMusic(track)`. Never create `Audio` elements in components.
- Missing files must stay silent. Sound effects plug into `audioManager.sfx()`.

## 7. Verify

1. Run `npx tsc -b && npx vite build` in `frontend/`.
2. Start the backend with `DOCTOR_VICTOR_PROVIDER=mock` and `npm run dev`, then run `python frontend/qa/visual_qa.py <out>`.
3. Open the screenshots for the rooms you touched at 1920×1080, 1440×900, 1366×768 and 1280×720. Record findings and fixes in `docs/visual-qa-report.md`, and save the representative shots as `docs/screenshots/redesign-*.png`.
4. Do not claim visual verification without a browser run.

## Boundaries

Presentation only. Do not change backend contracts, puzzle answers, inventory or state rules, endings, Doctor Victor's prompts or personality, or narrative copy. Write neutral UI labels instead of inventing lore.
