# Asset inventory

Status: inventory of the runtime and source assets used by the frontend, checked on 2026-12-05 by opening each file. Filenames were not trusted on their own: every image was viewed and measured, and every track was probed.

Runtime files live in `frontend/public/` and are referenced through `frontend/public/asset-manifest.json`. Source files live in `assets/` (see [technical architecture](technical-architecture.md)). No asset was renamed, overwritten or deleted.

## Room artwork — `frontend/public/assets/scenes/`

| File | Manifest ID | Size | Format | Contents (as seen) | Used by |
|---|---|---|---|---|---|
| `room_01.jpg` | `scene.room_01` | 1920 × 1072, RGB, 192 KB | JPEG, no alpha | Slate-teal cell between two glass pillars: locker with window, wall keypad, centre door, bed, three wall boards, ceiling unit, green status LED | Room 1 scene, title screen backdrop |
| `room_02.jpg` | `scene.room_02` | 1920 × 1072, RGB, 271 KB | JPEG, no alpha | Control room: central cyan diagnostic screen, dial console, amber checklist board, desk cabinet, right-hand door and wall panel | Room 2 scene |
| `room_03.jpg` | `scene.room_03` | 1600 × 893, RGB, 197 KB | JPEG, no alpha | Server room: two server racks left, one right, central monitor over a desk console, red power bar and floor unit, wall plaques, floor hatch with yellow trim | Room 3 scene, ending screen backdrop |

### Baked-in letterbox

All three images contain black bars that are part of the file:

| Room | Bar rows (top / bottom) | Content area | Notes |
|---|---|---|---|
| 1 | 0–77 / 1000–1071 | 1920 × 922 | The bottom bar holds stray generated text; it must never be shown |
| 2 | 0–59 / 1003–1071 | 1920 × 943 | — |
| 3 | 0–39 / 860–892 | 1600 × 820 | Different source size from rooms 1–2 |

Once the bars are removed the rooms have aspect ratios of 2.08, 2.04 and 1.95. The frontend shows every room through the same **2:1 crop** (defined in `frontend/src/rooms/roomLayouts.ts`), which removes the bars and trims at most 38 px from a side. No hotspot sits in a trimmed area.

### Palette sampled from the art

| Role | Sample | Token |
|---|---|---|
| Letterbox ink | `#0c1011` | `--ink`, `--color-void` |
| Wall shadow / mid / light | `#182b30`, `#2d4d50`, `#5c8c90` | `--color-surface`, `--color-line`, `--color-line-strong` |
| Monitor light (Room 2 screen, Room 3 core) | cyan | `--color-accent` `#64d8de` |
| Checklist screen (Room 2) | orange | `--color-warning` `#f0a24a` |
| Core power bar and floor unit (Room 3) | red | `--color-danger` `#ec5f55` |
| Status LED (Room 1) | green | `--color-success` `#5ed98a` |
| Glass / pillow highlights | pale teal | `--color-victor` `#a9d7d2` |

## Icons — `frontend/public/assets/icons/`

18 SVG icons, 24 × 24 viewBox, `#DCEAF2` stroke, 2 px rounded strokes, transparent background. They are line icons, not illustrations, so they are used as markers and slot icons, never as scene art.

| Group | Files | Used by |
|---|---|---|
| Items | `item.security_card.svg`, `item.memo_orion.svg`, `item.isolation_fuse.svg` | Inventory slots, "Item acquired" toasts |
| Room 1 objects | `object.r1_camera`, `object.r1_drawer`, `object.r1_shift_board`, `object.r1_terminal`, `object.r1_door` | Hotspot markers, selected-object panel, inspect toasts |
| Room 2 objects | `object.r2_manual`, `object.r2_relay_panel`, `object.r2_diagnostic`, `object.r2_cabinet`, `object.r2_core_door` | Same |
| Room 3 objects | `object.r3_core_screen`, `object.r3_emergency_terminal`, `object.r3_manufacturer_plate`, `object.r3_exit`, `object.r3_shutdown_port` | Same |

No icon exists for settings, audio, journal, hints, notifications or navigation. Those glyphs are drawn in `frontend/src/ui/Icon.tsx` on the same 24 × 24 grid with the same 2 px round stroke, so they read as part of the same set.

## Music — `assets/tracks/` (source) → `frontend/public/assets/audio/` (runtime)

All five tracks: MP3, 44.1 kHz stereo, 320 kb/s, 30.04 s, 1 201 632 bytes each, with distinct content (different checksums). They were generated with **Stable Audio (`stableaudio.com`)** using the prompts in [`assets/tracks/README.md`](../assets/tracks/README.md) (mirrored in [`prompts/music/`](../prompts/music/README.md)), exported byte for byte into `frontend/public/assets/audio/`, and registered in the asset manifest. See [`docs/music-and-sounds.md`](music-and-sounds.md) for provenance and approval status.

| Source file | Runtime file | Manifest ID | Plays when (from the music briefs) |
|---|---|---|---|
| `room1.mp3` | `room_01.mp3` | `audio.room_01.ambient` | In Room 1 |
| `room2.mp3` | `room_02.mp3` | `audio.room_02.ambient` | In Room 2 before the fuse is taken |
| `fuse-cue.mp3` | `room_02_fuse.mp3` | `audio.room_02.fuse` | In Room 2 once the isolation fuse is in the inventory; stops on entering Room 3 |
| `room3.mp3` | `room_03.mp3` | `audio.room_03.ambient` | In Room 3 until the protocol is verified |
| `final-decision.mp3` | `room_03_decision.mp3` | `audio.room_03.decision` | From `protocol_verified` (puzzle r3 solved) and while the ending choice is open; fades out when the ending screen appears |

The briefs ask for 96 s, 64 s and 48 s takes; the delivered files are 30 s. They loop, so the loop seam is audible on long play. The README still lists every track as `not tested`, so fit review and team approval are pending.

## Sound effects — `assets/sound_effects/` (source) → `frontend/public/assets/sfx/` (runtime)

65 CC0 OGG effects from Kenney's Interface Sounds, UI Audio, Digital Audio, RPG Audio, Impact Sounds and Sci-Fi Sounds packs. Each file has a mnemonic name, a manifest entry `sfx.<name>` in both asset manifests, and a mapping in [`assets/sound_effects/README.md`](../assets/sound_effects/README.md). The shopping-list prompt that identified the needed effects is in [`prompts/sound-effects/README.md`](../prompts/sound-effects/README.md), and the combined overview is in [`docs/music-and-sounds.md`](music-and-sounds.md). They are played through `audioManager.sfx()`, with music and effects switched independently in the HUD audio menu and Settings.

## Missing resources (silent fallbacks)

| Category | Status | Fallback |
|---|---|---|
| Room ambience separate from music | None | Music only |
| Doctor Victor portrait | None, and pending team design | Signal glyph in a framed badge |
| Main-menu / ending artwork | None dedicated | Room 1 and Room 3 art, scaled so the letterbox falls off screen |
| Inventory item art (illustrations) | Only line icons | Line icons at 26 px in 46 px slots |

## Unused or legacy assets

- `frontend/src/components/SceneBackdrop.tsx` (vector placeholder rooms) is now used only when a room image fails to load.
- `backend/app/content/asset-manifest.json` and `frontend/public/asset-manifest.json` are byte-identical and include paths for the room scenes, icons, music and sound effects. The backend copy is the content-validation manifest; the frontend reads the public copy.
- `docs/screenshots/*` from earlier rounds are kept; the new screenshots are prefixed `redesign-`.
