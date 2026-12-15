# Music and sound effects

This page records the source, prompts, tools, runtime files and current approval status for the game's audio. It combines the information in [`assets/tracks/README.md`](../assets/tracks/README.md) and [`assets/sound_effects/README.md`](../assets/sound_effects/README.md) and links to the versioned prompt files.

## Music

- **Tool:** [Stable Audio](https://stableaudio.com) (`stableaudio.com`), recorded in [`assets/tracks/README.md`](../assets/tracks/README.md).
- **Prompts used:** [`assets/tracks/README.md`](../assets/tracks/README.md); also recorded per track in [`prompts/music/`](../prompts/music/README.md) (`v1` files) with the original brief fields.
- **Source files:** `assets/tracks/*.mp3`.
- **Runtime files:** `frontend/public/assets/audio/*.mp3`, registered in both identical asset manifests.

| Source | Runtime | Manifest ID | Intended brief | Delivered | Status |
|---|---|---|---|---|---|
| `assets/tracks/room1.mp3` | `frontend/public/assets/audio/room_01.mp3` | `audio.room_01.ambient` | Room 1, 96 s | 30.04 s loop | Wired; fit review and team approval pending |
| `assets/tracks/room2.mp3` | `frontend/public/assets/audio/room_02.mp3` | `audio.room_02.ambient` | Room 2, 96 s | 30.04 s loop | Wired; fit review and team approval pending |
| `assets/tracks/room3.mp3` | `frontend/public/assets/audio/room_03.mp3` | `audio.room_03.ambient` | Room 3, 96 s | 30.04 s loop | Wired; fit review and team approval pending |
| `assets/tracks/fuse-cue.mp3` | `frontend/public/assets/audio/room_02_fuse.mp3` | `audio.room_02.fuse` | Fuse cue, 64 s | 30.04 s loop | Wired; fit review and team approval pending |
| `assets/tracks/final-decision.mp3` | `frontend/public/assets/audio/room_03_decision.mp3` | `audio.room_03.decision` | Final decision, 48 s | 30.04 s loop | Wired; fit review and team approval pending |

The delivered files are 30.04 s MP3s (44.1 kHz stereo, 320 kb/s), shorter than the 48–96 s prompts, and have not been fit-tested or approved by the team. The exact prompts used in Stable Audio are quoted in [`assets/tracks/README.md`](../assets/tracks/README.md) and mirrored in each `prompts/music/<track>/v1.md`.

Provenance not recorded in the repository: generator version, iteration history, seed/parameters and usage-rights confirmation. Fill those fields in [`prompts/music/README.md`](../prompts/music/README.md) from the team's account records.

## Sound effects

- **Source:** [Kenney](https://kenney.nl) CC0 packs: Interface Sounds, UI Audio, Digital Audio, RPG Audio, Impact Sounds and Sci-Fi Sounds.
- **Sourced:** 2026-12-15.
- **Prompt / shopping list:** [`prompts/sound-effects/README.md`](../prompts/sound-effects/README.md) (the prompt used to identify which effects the rooms and interface needed).
- **Source files:** `assets/sound_effects/*.ogg` (65 files).
- **Runtime files:** `frontend/public/assets/sfx/*.ogg`, registered in both asset manifests as `sfx.<name>`.
- **File mapping and suggested uses:** [`assets/sound_effects/README.md`](../assets/sound_effects/README.md).
- **Playback:** `frontend/src/audio/audioManager.ts`; music and sound effects have independent on/off toggles in the HUD audio menu and Settings. Effects are wired to room objects, puzzles, journal, chat, notifications, endings and UI controls.

All sound effects are Ogg Vorbis, CC0 (public domain); credit to Kenney is appreciated but optional. See [`assets/sound_effects/LICENSE-kenney.txt`](../assets/sound_effects/LICENSE-kenney.txt).

## Related docs

- [Asset inventory](asset-inventory.md) — file sizes, formats and usage notes.
- [Prompt evaluation report](prompt-evaluation-report.md) — what is evidenced vs pending.
- [`prompts/music/README.md`](../prompts/music/README.md) — versioned music prompts and provenance.
- [`prompts/sound-effects/README.md`](../prompts/sound-effects/README.md) — sound-effects prompt and shopping list.
