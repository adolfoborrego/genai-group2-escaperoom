# Visual QA report — asset-driven redesign

Date: 2026-12-05 · Scope: frontend presentation (decision D18) · Method: Playwright 1.63 driving Chromium against the Vite dev server and the FastAPI backend in mock mode (`DOCTOR_VICTOR_PROVIDER=mock`). Every result below comes from a rendered browser session; none is inferred from code.

## What was run

An automated playthrough (`title → Room 1 → Room 2 → Room 3 → decision → ending`) at six viewports. At each step the script:

1. Compares `documentElement.scrollHeight/scrollWidth` and `body.scrollHeight` with the viewport (page scroll check).
2. Checks that HUD, stage, scene frame, context bar, inventory, comms, toast stack and any open modal lie fully inside the viewport.
3. Checks overlaps: toasts vs inventory, toasts vs comms (above 600 px wide), toasts vs every hotspot marker, context bar vs inventory, HUD vs stage, and every pair of hotspot labels.
4. Measures each hotspot marker's centre against the expected point on the *rendered* image (source-pixel coordinate × rendered image box) and checks that no label is clipped by the scene frame.
5. Records which music track the audio manager is playing, and any console or page errors.

Interactions exercised: inspect, a locked-terminal rejection, collecting two items at once, wrong PIN then correct PIN, journal modal, room move, fuse collection, relay sequence, keyword triplet, closing and reopening comms, sending a chat message, settings, the exit, ending choice with confirmation, ending screen.

A second script checked keyboard and preference behaviour at 1366 × 768 with `prefers-reduced-motion: reduce`.

## Results

| Viewport | Page scroll | Inside viewport | Overlaps | Hotspot drift | Music sequence | Console |
|---|---|---|---|---|---|---|
| 1920 × 1080 | none | ✓ | none | ≤ 0.03 px | room1 → room2 → fuse → room3 → decision → silence | 409 only (expected) |
| 1440 × 900 | none | ✓ | none | ≤ 0.03 px | same | 409 only |
| 1366 × 768 | none | ✓ | none | ≤ 0.03 px | same | 409 only |
| 1280 × 720 | none | ✓ | none | ≤ 0.03 px | same | 409 only |
| 1024 × 700 (drawer layout) | none | ✓ | none | ≤ 0.03 px | same | 409 only |
| 600 × 800 (small) | none | ✓ | toasts sit over the open comms drawer (accepted, see below) | ≤ 0.03 px | same | 409 only |

The 409 is the server's intended `PRECONDITION_FAILED` response when the terminal is used without the security card; it is shown as an "Access denied" toast.

Keyboard and preferences (1366 × 768, reduced motion):

- The start button is autofocused; Enter starts the session.
- A hotspot is focusable and Enter selects it; Tab moves to the next hotspot.
- Settings opens with focus on the volume slider; Escape closes it.
- Muting, then reloading the page, keeps the setting (`sessionStorage`).
- The cinematic animation duration drops to 0.01 ms, and the ping, toast slide and timer bar are removed.

Contrast on `--color-base` / `--color-surface`: body text 15.6 / 14.0, soft text 8.7 / 7.9, dim text 5.1 / 4.6, accent 10.7, warning 8.6, danger 5.5, success 10.2, Doctor Victor 11.5; dark ink on the cyan primary button 10.1. All meet WCAG AA for body text.

## Problems found during QA and fixed

| Found | Viewport | Fix |
|---|---|---|
| Real room art never loaded: the manifest pointed at `room_01.jpg` while the files were named `room 1.jpg` | all | Resolved by the upstream rename pulled during this work (files are now `room_0N.jpg`); the manifest is unchanged |
| Baked-in letterbox bars and stray text in Room 1's bottom bar were visible | all | Shared 2:1 crop per room; title and ending backdrops scaled so the bars fall off screen |
| Comms panel content (hint button, send button) cut off at its right edge | 1280–1440 | The channel grid column grew to its widest message; set `grid-template-columns: minmax(0, 1fr)` |
| Three stacked toasts in the top-right covered the Room 2 Maintenance Manual hotspot | ≤ 1440 | Toasts moved to the top-left, the only hotspot-free zone in all rooms; max 2 visible, 3 queued; text clamped to 2 lines |
| Stale toasts from Room 1 arrived in Room 3 via the queue | all | Queue capped; toasts cleared on room change |
| Toast stack reached the Room 1 locker marker | 1024 × 700 | Narrower stack (`clamp(220px, 25%, 320px)`) and 2-line clamp |
| Room 2 door label overlapped the Manual label, then clipped at the right edge | 1024–1280 | New `above-start` label side for edge objects |
| Comms overlay covered the hotspots on narrow layouts | ≤ 1100 | Comms closes by default there; transmissions raise a toast and a badge |
| Title screen showed invented lore ("Sublevel 3") | — | Replaced with a neutral label |

## Screens inspected (saved under `docs/screenshots/redesign-*.png`)

Title (1280); room-entry banner (1280); Room 1 at 1920, 1440 and 1280, plus Room 1 with toasts (1440); Room 2 at 1440 and 1366; Room 3 (1440); wrong PIN (1366); relay puzzle (1280); journal (1280); settings (1280); chat (1920, and the 1024 drawer); decision (1440); ending (1440); small viewport (600 × 800). The pre-redesign baseline is `redesign-before-1440x900.png`.

## Remaining limitations

- **Small screens (≤ 600 px).** The 2:1 scene becomes small (about 290 px tall at 600 × 800). Hotspot labels show only for the focused or selected object, and toasts appear over the open comms drawer. The game remains playable, but the layout is designed for desktop.
- **Not tested here:** Firefox and Safari (container query units and `color-mix` need current versions); a live LLM provider (mock mode only); real speakers, so loudness, loop seams and crossfade smoothness were not judged by ear.
- **Autoplay blocked path.** The retry-on-gesture logic exists, but it was not reproduced: the title screen click always unlocks audio in Chromium.
- **Music fit.** The 30 s takes are shorter than the 48–96 s briefs and loop audibly. `prompts/music/README.md` still marks them `not tested`.
- **Sound effects added later.** This QA run predates the 65 CC0 sound effects and independent audio toggles; they are now wired (see [music and sounds](music-and-sounds.md)). Loudness and by-ear quality were not judged by this run.
- **Backend tests** were not part of this run. No backend file changed.
- **Doctor Victor portrait** remains a neutral signal badge until the team approves an appearance.
