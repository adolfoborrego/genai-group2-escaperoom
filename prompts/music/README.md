# Music prompts

Versioned prompts for optional background music, owned by the `music-manager` agent. Takes are generated and measured by `music-prompt-tester`; reports and fit reviews go in `prompts/experiments/music/`.

The five tracks were generated with **Stable Audio (`stableaudio.com`)** and are present in `assets/tracks/`, exported to `frontend/public/assets/audio/`, and registered in the asset manifest. The exact prompts used are in [`assets/tracks/README.md`](../../assets/tracks/README.md) and mirrored in each `v1.md` below. All five are still marked `not tested`: fit review, listening results and team approval are pending. The delivered files are 30.04 s loops, shorter than the intended durations.

| Track | Manifest asset ID | BPM | Key | Intended duration | Delivered | Version | Status |
|---|---|---|---|---|---|---|---|
| [`room_01`](room_01/v1.md) | `audio.room_01.ambient` | 60 | A Minor | 96 s | 30.04 s loop | v1 | not tested |
| [`room_02`](room_02/v1.md) | `audio.room_02.ambient` | 90 | E Minor | 96 s | 30.04 s loop | v1 | not tested |
| [`room_03`](room_03/v1.md) | `audio.room_03.ambient` | 80 | A Minor | 96 s | 30.04 s loop | v1 | not tested |
| [`fuse`](fuse/v1.md) | `audio.room_02.fuse` | 90 | E Minor | 64 s | 30.04 s loop | v1 | not tested |
| [`decision`](decision/v1.md) | `audio.room_03.decision` | 80 | A Minor | 48 s | 30.04 s loop | v1 | not tested |

Status values: `not tested`, `rejected`, `pending_listening`, `quality_pass`, `revise`, `rebrief`, `fits`, `team_approved`.

## Common settings

- Use `[Instrumental]` as lyrics and 4/4. Put BPM, key, time signature, and duration in their own fields.
- The glassy electric piano is the shared motif. Generate `room_01` first; its chosen take may be used as reference audio for the others. The generator does not guarantee the same melody.
- Duration is approximate in practice. Cut the take on a bar boundary and crossfade its end into its start to loop it. The delivered takes are 30.04 s loops.
- Music and sound effects can be switched independently in the HUD audio menu and Settings, and the game must work without them.

## Provenance

Complete one row per take proposed for the game (GDD 10.1).

| Track | Tool and version | Prompt version | Iterations and changes | Seed and parameters | Usage rights | Date |
|---|---|---|---|---|---|---|
| `room_01` | Stable Audio (`stableaudio.com`); version not recorded | v1 (prompt in `assets/tracks/README.md`) | Delivered 30.04 s loop; iteration history not recorded | Not recorded | Not recorded; confirm Stable Audio terms | 2026-12-02 |
| `room_02` | Stable Audio (`stableaudio.com`); version not recorded | v1 (prompt in `assets/tracks/README.md`) | Delivered 30.04 s loop; iteration history not recorded | Not recorded | Not recorded; confirm Stable Audio terms | 2026-12-02 |
| `room_03` | Stable Audio (`stableaudio.com`); version not recorded | v1 (prompt in `assets/tracks/README.md`) | Delivered 30.04 s loop; iteration history not recorded | Not recorded | Not recorded; confirm Stable Audio terms | 2026-12-02 |
| `fuse` | Stable Audio (`stableaudio.com`); version not recorded | v1 (prompt in `assets/tracks/README.md`) | Delivered 30.04 s loop; iteration history not recorded | Not recorded | Not recorded; confirm Stable Audio terms | 2026-12-02 |
| `decision` | Stable Audio (`stableaudio.com`); version not recorded | v1 (prompt in `assets/tracks/README.md`) | Delivered 30.04 s loop; iteration history not recorded | Not recorded | Not recorded; confirm Stable Audio terms | 2026-12-02 |
