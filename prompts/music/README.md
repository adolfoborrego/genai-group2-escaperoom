# Music prompts

Versioned prompts for optional background music, owned by the `music-manager` agent. Takes are generated and measured by `music-prompt-tester`; reports and fit reviews go in `prompts/experiments/music/`.

Everything here is provisional. The team has not yet decided whether audio is in scope (`docs/decisions.md`), and the proposed asset IDs are not in the asset manifest. The emotional arc comes from the team's storytelling draft, which predates approval of Doctor Victor's character, so the motif stays neutral. Only Room 1 is implemented; later events are contract proposals.

| Track | Proposed asset ID | BPM | Key | Duration | Version | Status |
|---|---|---|---|---|---|---|
| [`room_01`](room_01/v1.md) | `audio.room_01.ambient` | 60 | A Minor | 96 s | v1 | not tested |
| [`room_02`](room_02/v1.md) | `audio.room_02.ambient` | 90 | E Minor | 96 s | v1 | not tested |
| [`room_03`](room_03/v1.md) | `audio.room_03.ambient` | 80 | A Minor | 96 s | v1 | not tested |
| [`fuse`](fuse/v1.md) | `audio.room_02.fuse` | 90 | E Minor | 64 s | v1 | not tested |
| [`decision`](decision/v1.md) | `audio.room_03.decision` | 80 | A Minor | 48 s | v1 | not tested |

Status values: `not tested`, `rejected`, `pending_listening`, `quality_pass`, `revise`, `rebrief`, `fits`, `team_approved`.

## Common settings

- Use `[Instrumental]` as lyrics and 4/4. Put BPM, key, time signature, and duration in their own fields.
- The glassy electric piano is the shared motif. Generate `room_01` first; its chosen take may be used as reference audio for the others. The generator does not guarantee the same melody.
- Duration is approximate in practice. Cut the take on a bar boundary and crossfade its end into its start to loop it.
- The player must be able to mute the music, and the game must work without it.

## Provenance

Complete one row per take proposed for the game (GDD 10.1).

| Track | Tool and version | Prompt version | Iterations and changes | Seed and parameters | Usage rights | Date |
|---|---|---|---|---|---|---|
