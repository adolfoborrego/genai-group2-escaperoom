# AI Containment visual design system

Status: implementation guide for the frontend redesign. This describes presentation only. The [technical architecture](technical-architecture.md), [API contracts](api-contracts.md), and [GDD](game-design.md) remain the sources for game rules and content. Historical character art and dialogue in the GDD are not visual requirements for Doctor Victor.

## Direction and hierarchy

Present the game as a controlled view into a research facility: dark architectural planes, legible instrument labels, and restrained signals of activity. The room is the visual subject. Interface chrome frames it like an observation station instead of a collection of web cards. Cyan marks usable or focused elements; amber marks caution or locked progress; red marks errors or exceptional warnings. Reserve glow for focused hotspots, important state changes, and the active communication channel. Keep room backgrounds, object art, audio, and narrative copy replaceable.

Visual priority during play: **room scene → selected object and immediate action → inventory and objective → Doctor Victor conversation → journal and secondary status**. Present feedback near the action that caused it, with a persistent accessible text equivalent. Do not rely on color, light, animation, or audio alone to convey game state.

## Tokens

Use CSS custom properties at `:root` so components share one palette and scale. The values below are the reference set; change them together after rendered review.

```css
:root {
  color-scheme: dark;
  --color-void: #080d12;
  --color-base: #0c151c;
  --color-surface: #122029;
  --color-raised: #192b34;
  --color-line: #34505a;
  --color-line-strong: #63808a;
  --color-text: #e9f2f3;
  --color-text-soft: #a9bdc2;
  --color-accent: #79d4de;
  --color-accent-ink: #092028;
  --color-warning: #e4ad76;
  --color-danger: #e48481;
  --color-success: #8bd1b4;
  --color-scrim: rgb(3 9 13 / 82%);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --radius-control: 4px;
  --radius-panel: 6px;
  --line-width: 1px;
  --focus-ring: 2px solid var(--color-accent);
}
```

Use translucent surfaces sparingly: opaque panels behind readable text, a dark scrim behind modal dialogs, and a subtle edge vignette inside scene placeholders. Panel shadows should be deep and soft without a luminous halo. Use one corner radius family; sharp room architecture and small beveled accents may be decorative, while controls remain rectangular.

### Type

Use the existing system sans stack for body and display text. A system monospace stack is reserved for room codes, instrument labels, small counters, and technical metadata; it must not carry paragraphs or dialogue. Avoid a new font dependency until a licensed typeface is approved.

| Role | Size / line height | Use |
|---|---|---|
| Display | `clamp(28px, 2.4vw, 40px)` / 1.1 | Menu, introduction, ending title |
| Room title | `clamp(20px, 1.8vw, 28px)` / 1.2 | Current room |
| Section title | 16px / 1.3 | Panel heading and modal title |
| Body | 15–16px / 1.5 | Directions, dialogue, journal, feedback |
| Instrument label | 11–12px / 1.3, uppercase, `0.08em` tracking | HUD and status labels |

Keep secondary text visibly lighter than the surface beneath it. Never reduce essential text below 14px merely to fit a panel. Truncate only decorative metadata; allow item names, hotspot labels, hints, dialogue, and errors to wrap.

## Gameplay frame

The play view has four zones: a compact top rail, the room viewport, a bottom inventory dock, and a communication panel. The top rail holds game identity, current room, restrained status, and settings/pause if present. It should take about 52–64px, leaving the view for gameplay. The room viewport occupies the largest uninterrupted rectangle. Objective, selected object actions, and feedback sit in a slim strip adjacent to the scene, rather than in large separate cards above it. The inventory dock uses consistent slots with an obvious empty state and server-confirmed selection. Doctor Victor’s communication panel docks to the right on wide desktop layouts and can collapse to a labeled control at tighter widths. A collapsed panel must retain unread/error indication and keyboard access.

Use a maximum content width around 1800px, outer padding 16–32px, and a wide scene column with a `clamp(300px, 26vw, 360px)` communications column where both fit. At 1280×720, preserve the room first: shorten top and bottom chrome, compact the comms panel, and move journal or extended instructions behind a disclosure. Do not shrink the room to satisfy an oversized sidebar. Scroll the chat log and secondary content inside their own regions when height is limited. Avoid making the whole game page scroll for ordinary interaction on the specified desktop targets.

### Scene and hotspots

Keep scene imagery and hotspot coordinates on one shared, uncropped coordinate plane. The current [RoomScene component](../frontend/src/components/RoomScene.tsx) uses percentage positions from [roomLayouts](../frontend/src/rooms/roomLayouts.ts). Give the scene a stable aspect ratio (prefer 16:9), use `object-fit: contain` or matching asset dimensions, and include letterboxing in the same scene frame. If future art changes aspect ratio, update the hotspot transform or layout data with it; `object-fit: cover` can crop objects and misplace click targets. Placeholder scenery should resemble an architectural silhouette with labeled objects, not a bare colored rectangle. Art remains optional; missing assets must leave every object visible and operable.

Hotspots need a minimum 40–44px hit area, a readable label, and distinct idle, hover, keyboard focus, selected, locked, busy, and resolved states. Use a fine target reticle or bracket, not an always glowing giant button. Selected objects receive the strongest accent. Locked objects retain labels and explain the server’s rejection. Avoid placing labels over one another; for dense scenes, reveal full labels on hover/focus while keeping the object markers and an accessible list or text alternative available. Preserve normal button semantics and `aria-pressed` for selection.

## Shared component rules

| Element | Visual treatment and behavior |
|---|---|
| Primary button | Solid cyan, dark ink, reserved for the next important action; full hover, focus, active, disabled and busy states. |
| Secondary button | Dark raised surface with a visible keyline; same dimensions as primary controls. |
| Destructive button | Restrained red outline or fill for reset/explicit destructive action; do not use warning red as decoration. |
| Panel | One-pixel keyline, opaque dark surface, compact header, consistent 4/6px radius. Group by function rather than nesting cards. |
| Status indicator | Text plus shape/icon and optional color. Distinguish locked, available, completed, failure, offline and pending. |
| Inventory slot | Uniform square or near-square footprint, icon or placeholder label, keyboard focus, selected state and textual item name. Empty slots remain visible. |
| Feedback/notification | Appears close to the scene or modal action, includes text, and announces important changes politely to assistive technology. Errors give a clear recovery action. |
| Puzzle control | Inputs and choices align to the same grid and touch target size; answer validation and progression always come from the backend. |
| Tooltip | Supplemental only; every necessary clue or action is available without hover. |
| Navigation | Room progression shows accessible current/locked/completed labels; backend access rules determine which navigation is active. |

### Doctor Victor communication

Identify the speaker with a text label, not a finalized portrait or invented visual personality. Separate player and character messages by alignment, border treatment, and speaker label. Keep message width comfortable and line height at least 1.5. The conversation log scrolls independently; new messages should enter view without stealing focus. Show a short loading state, a retry path for network errors, and a distinct fallback/offline status. The hint request is visually separate from ordinary chat, with its approved level visible. If collapsed, the panel returns to the same conversation and input state. Do not embed final dialogue or lore in the visual component.

### Modals, menus, and endings

Puzzle and ending choice modals use the same dark surface, title bar, focus ring, field spacing, action alignment, and max width. Bound modal height to the viewport and scroll its content while keeping the submit/close controls reachable. Preserve the existing dialog focus handling and Escape behavior where allowed. Success and failure feedback should be readable without animation or color.

The current startup/loading and ending views should share the same type scale, subtle facility framing, and primary action style. If a separate main menu, introduction, or settings view is added, use a single cinematic composition with clear start/continue, text/audio, and exit controls appropriate to the existing game. This design system does not require new gameplay states. Settings should expose only controls actually implemented. Ending screens may vary their signal color by outcome but must show the backend-selected ending name and replaceable narrative copy; restart remains obvious.

## Motion, accessibility, and responsive checks

Use transitions of roughly 120–220ms for hover, focus, panel disclosure, modal entrance, and room change. Restrict motion to opacity and small transforms; avoid flashing alarms, constant pulses, parallax, or movement that obscures a target. Under `prefers-reduced-motion: reduce`, remove nonessential transitions and smooth scrolling.

Keep a visible 2px keyboard focus outline with at least 2px separation, semantic buttons and labeled form controls, visible errors, and text alternatives for every asset. Maintain at least 4.5:1 contrast for body text and 3:1 for large text and control boundaries. Make room objectives, clues, hint levels, and dialogue available as text. Audio, if later added, must be optional, controllable, and never carry the only clue.

Review rendered play at **1920×1080, 1440×900, 1366×768, and 1280×720**. At each size, verify scene/hotspot alignment, no horizontal overflow, no clipped modal or chat input, visible inventory and room actions, readable labels, and working keyboard navigation. At narrower widths, stack or overlay the communication panel and allow deliberate page scrolling; keep the scene’s coordinate frame intact. Capture actual screenshots before claiming visual completion.

## Implementation boundaries

Use existing React components and [asset manifest](module-boundaries.md) references, plus reusable design tokens. Only presentation state, such as a collapsed panel, belongs locally. Puzzle outcomes, inventory, doors, hint progression, room access, and endings remain server confirmed. Do not encode puzzle solutions, final Doctor Victor traits, final artwork, music, or narrative scripts in CSS or components.
