# AI Containment visual design system

Status: implemented on 2026-12-05 (decision D18). This document covers presentation only. The [technical architecture](technical-architecture.md), [API contracts](api-contracts.md) and [GDD](game-design.md) remain the sources for game rules and content. Every value below is taken from the real assets listed in the [asset inventory](asset-inventory.md); change it there first, then here.

## Direction

The room artwork is the visual identity: hand-inked, slate-teal facility rooms with heavy dark outlines, soft rounded corners and a few strong light sources (cyan monitors, an amber checklist, red core lights, a green status LED). The interface copies those traits instead of introducing its own look:

- **Ink outlines.** Panels and controls carry a 1 px keyline plus a 1 px near-black outer ring (`--outline-ink`), like the outlines in the art.
- **Soft corners.** 10 px for panels, 6 px for controls, 50 % for hotspot markers.
- **Light only where the art has light.** Glow is limited to hotspot markers, the selected object and status lights. There are no gradient-heavy panels.
- **Signals mean one thing.** Cyan means interactive or focused, amber means locked or caution, red means error, green means success, and pale teal means Doctor Victor.

Visual priority during play: **room scene → selected object and its actions → objective and inventory → Doctor Victor channel → journal and settings**. Every state change is shown as text somewhere persistent; colour, motion and sound only reinforce it.

## Tokens (`frontend/src/styles.css`)

| Group | Tokens |
|---|---|
| Surfaces | `--ink #05080a`, `--color-void #080d0f`, `--color-base #0e171a`, `--color-surface #132227`, `--color-raised #1a2e34`, `--color-line #284247`, `--color-line-strong #41676d` |
| Text | `--color-text #e4f0ef` (≈15:1 on base), `--color-text-soft #9fb9b9` (≈8:1), `--color-text-dim #6f8d8f` (decorative and secondary only) |
| Signals | `--color-accent #64d8de`, `--color-warning #f0a24a`, `--color-danger #ec5f55`, `--color-success #5ed98a`, `--color-victor #a9d7d2` |
| Space | `--space-1…8` = 4, 8, 12, 16, 20, 24, 32 px; `--gutter 10px` (6 px at ≤ 600 px) |
| Shape | `--radius-control 6px`, `--radius-panel 10px`, `--outline-ink`, `--shadow-panel` |
| Layout | `--hud-h 56px`, `--inventory-h 64px`, `--context-h 66px`, `--comms-w clamp(300px, 23vw, 380px)` |
| Motion | `--t-fast .14s`, `--t-med .24s`, `--ease cubic-bezier(.2,.7,.2,1)` |

### Type

No web fonts are bundled (none is licensed yet). The stacks fall back to the platform:

| Role | Stack | Size |
|---|---|---|
| UI text, dialogue | `--font-ui` (Segoe UI Variable / Segoe UI / Inter / system) | 12.5–14 px, line-height 1.35–1.5 |
| Display (room title, title screen, endings, cinematic) | `--font-display`, 700–800 weight; uppercase for cinematic and title screen | 15–68 px |
| Instrument labels (eyebrows, counters, toast titles, speaker tags) | `--font-mono` (Cascadia Mono / Consolas / ui-monospace), uppercase, 0.12em tracking | 9.5–10.5 px |

Monospace never carries paragraphs, dialogue or clues.

## Gameplay layout — one viewport, no page scroll

```
┌──────────────────────────── HUD (56px) ────────────────────────────┐
│ [AI] Room name     01 ── 02 ── 03 (map)          [♪] [⚙] [Comms]   │
├──────────────────────────────────────────────┬─────────────────────┤
│ scene-stage (fills, container-type: size)    │ Doctor Victor       │
│   ┌──────── 2:1 scene frame ───────────┐     │  header + status    │
│   │ toasts (top-left)                  │     │  hint strip         │
│   │        hotspots on the art         │     │  chat log (scrolls) │
│   └────────────────────────────────────┘     │                     │
├──────────── context bar (66px) ──────────────┤                     │
│ Objective · door status │ selected object + actions + feedback      │
├──────────── inventory (64px) ────────────────┤  message input      │
│ Inventory  [▣][▣][ ][ ][ ][ ]  item detail   [Journal n]          │
└──────────────────────────────────────────────┴─────────────────────┘
```

- `.game-shell` is `height: 100dvh` with `grid-template-rows: var(--hud-h) minmax(0, 1fr) var(--inventory-h)`. Every grid child has `min-width: 0; min-height: 0`, so no panel can push another off screen.
- The scene frame fits itself into the stage with container units: `width: min(100cqw, 200cqh); aspect-ratio: 2/1`. It is always as large as the space allows and is never stretched. Spare space becomes dark stage, not distortion.
- Only these regions scroll internally: the chat log, the hint text, the selected-object feedback (when longer than two lines), the journal document pane, modal bodies, and the ending text.
- `overflow: hidden` is used only where content is cropped on purpose (the scene frame and the clamped toast text). The page itself does not depend on it.

### Breakpoints

| Width | Change |
|---|---|
| ≤ 1360 px | Map pills shorten |
| ≤ 1100 px | Comms becomes an overlay drawer (closed by default; the badge counts unread transmissions, and new lines raise a Doctor Victor toast). The inventory detail text is hidden; the item's name stays in its tooltip and accessible name |
| ≤ 860 px | Map shows numbered stops only; the context bar stacks objective over selection |
| ≤ 600 px | Hotspot labels appear only for the focused or selected object (accessible names are unchanged); the inventory heading is hidden |
| height ≤ 640 px | HUD and inventory shrink to 48 / 54 px |

## Scene and hotspots

- **Crop.** Each room declares a crop rectangle in fractions of its source image (`sceneArt` in `roomLayouts.ts`). The `<img>` is sized to `100 / crop.width %` and offset by the crop origin, so the baked-in letterbox bars and Room 1's stray text never show.
- **Normalized coordinates.** Hotspots are stored as fractions of the *source image* and converted to percentages of the frame with the same crop. Because image and hotspots share one box, they stay aligned at any size. QA measures the drift against the rendered image at every tested resolution: at most 0.03 px.
- **Label side.** Each hotspot may set `below` (default), `above`, `above-start`, `left` or `right`, so neighbouring labels never collide (for example the Room 1 locker and keypad, or the Room 2 door at the right edge).
- **Marker.** A 28–38 px circle (scales with `cqw`) with the object's own icon from `assets/icons/`, a dark plate, a cyan ring and a slow ping. Hover/focus enlarges the marker and brightens it; selected fills it with cyan; locked turns it amber with no ping. A 6 px invisible margin enlarges the hit area.
- **Fallback.** IDs without measured coordinates (new content) get the free slot furthest from the others, as before. A missing image falls back to the vector `SceneBackdrop`.

## Components

| Component | File | Notes |
|---|---|---|
| HUD | `components/GameHud.tsx`, `RoomMap.tsx` | Identity, room title (receives focus on room change), map stepper (current / open / locked with lock glyph), audio options menu (independent music and sound-effects switches), settings and comms toggle with unread badge |
| Context bar | `components/ContextBar.tsx` | Objective and door status; selected object icon, name, actions; persistent feedback line (`role=status`) |
| Inventory | `components/InventoryPanel.tsx` | Six or more 46 px slots, 26 px icons, hover/focus tooltip, selected ring; selection is display only. Journal button with count |
| Journal | `components/JournalModal.tsx` | Long clues as a document: index on the left, paper-tone page on the right; only the page scrolls |
| Doctor Victor | `components/DoctorVictorChat.tsx` | Signal badge (no portrait until the team approves one), status (ready / open / transmitting / degraded), three-step hint meter and button, aligned message blocks, typing indicator, icon send button |
| Puzzles and decision | `PuzzleModal.tsx`, `EndingChoiceModal.tsx` | Same modal shell with an eyebrow; PIN field styled as a terminal readout; relay keys in a monospace grid; decision modal with an amber top edge |
| Settings | `SettingsModal.tsx` | Music volume slider, music on/off switch, sound-effects on/off switch, reset session |
| Title / ending | `TitleScreen.tsx`, `EndingScreen.tsx` | Room 1 / Room 3 art as backdrop; the ending card's edge colour varies by outcome |

## Notifications (`frontend/src/notifications/`)

Different kinds of information use different presentation patterns:

| Pattern | Used for | Behaviour |
|---|---|---|
| **Toast** | Short gameplay feedback | Top-left of the play area (the one region with no hotspots in any room). At most **2** visible and **3** queued; extra non-error toasts are dropped oldest first. A duplicate refreshes the existing toast instead of stacking a copy. Text is clamped to two lines and expands on hover or focus. The timer pauses on hover/focus and shows a progress line. Messages from a room are cleared when the player leaves it |
| **Cinematic banner** | Room entry (sector number, room name, objective) | Centred over the scene for 3.2 s; `pointer-events: none`, so play is never blocked |
| **Doctor Victor channel** | All character dialogue | Stays in the chat. When the channel is closed a single refreshed "Incoming transmission" toast plus a badge point to it |
| **Document modal** | Long clues | Journal |
| **Inline modal notice** | Puzzle answers | Shown inside the puzzle modal next to the input |

| Tone | Title examples | Duration | Icon | Announced as |
|---|---|---|---|---|
| info | Object name, "Journal updated", "Hint 2 of 3", "Session reset" | 4.2 s | info | `status` |
| success | "Item acquired" (with the item's icon), "Access granted" | 4.8 s | check | `status` |
| warning | "Access denied" (precondition / locked room), "Invalid input" | 6 s | warning | `alert` |
| error | "Invalid code" / "Sequence rejected" / "Protocol rejected", "Action failed" | 7.5 s | octagon | `alert` |
| error, sticky | "Connection lost", "Session expired" | until dismissed | octagon | `alert` |
| victor | "Incoming transmission" | 7 s | signal | `status` |

`alert()` and `confirm()` are not used anywhere.

## Audio (`frontend/src/audio/`)

`audioManager` is a single module-level instance. `useMusic(track)` in `App` declares which track fits the current state; repeated values are ignored, so re-renders never restart music. A change crossfades over 1.2 s on an equal-power curve, so two tracks are never both at full level and there is no click at the seam. Paths come from the asset manifest; a missing entry or a failed load is silent. Volume (default 55 %), music mute and sound-effect mute are kept independently in `sessionStorage`. If the browser blocks autoplay, the manager retries on the next pointer or key press, and the audio button turns amber meanwhile. The title screen's "Enter facility" click normally unlocks audio before the first track. `sfx()` plays one-shot CC0 effects loaded from the asset manifest (`sfx.<name>`); music and effects can be switched independently in the HUD audio menu and Settings.

## Motion and accessibility

- Transitions are 140–240 ms on opacity and small transforms. The only loops are the hotspot ping and the typing dots.
- `prefers-reduced-motion` removes loops, toast slides, the toast timer bar and the cinematic animation.
- Visible 2 px focus ring; hotspots keep full accessible names (label, locked state, description) even when their visual label is hidden.
- Toast close buttons are labelled; the toast list sits in a labelled region; the chat log is a polite `log`.

## Implementation boundaries

Presentation state only: comms visibility, selected slot, toast queue, music choice. Puzzle outcomes, inventory, doors, hints, room access and endings remain server-confirmed. Doctor Victor's prompts, personality and dialogue are untouched; the channel only displays what the backend returns.
