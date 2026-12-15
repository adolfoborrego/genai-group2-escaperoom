# Sound effects

All files are **CC0 (public domain)** from Kenney (https://kenney.nl), downloaded 2026-12-15 from six packs: **Interface Sounds**, **UI Audio**, **Digital Audio**, **RPG Audio**, **Impact Sounds**, and **Sci-Fi Sounds**. Credit is not required but appreciated. Original files are Ogg Vorbis; filenames here are mnemonic names chosen for this game.

The prompt used to identify which effects the game needed is in [`prompts/sound-effects/README.md`](../../prompts/sound-effects/README.md); the overview is in [`docs/music-and-sounds.md`](../../docs/music-and-sounds.md). These effects are wired through the asset manifest (`sfx.<name>` IDs) and `audioManager.sfx()`, and are copied at runtime to `frontend/public/assets/sfx/`. Music and sound effects have independent on/off toggles in the audio button menu and Settings.

## Files

| File | Kenney source | Suggested use |
|---|---|---|
| `ui_click.ogg` | interface click_001 | Ordinary button click (Inspect, Collect, Use, Cancel, Continue) |
| `ui_click_soft.ogg` | ui-audio click1 | Softer secondary UI click |
| `ui_hover_tick.ogg` | interface tick_001 | Hover / selection tick |
| `ui_select.ogg` | interface select_001 | Select inventory item or hotspot |
| `ui_open.ogg` | interface open_002 | Open modal / panel |
| `ui_close.ogg` | interface close_002 | Close modal / panel |
| `ui_toggle.ogg` | interface toggle_001 | Toggle music or settings switch |
| `ui_back.ogg` | interface back_001 | Back / deselect |
| `ui_confirm.ogg` | interface confirmation_001 | Confirm action |
| `ui_confirm_strong.ogg` | interface confirmation_003 | Start / retry game |
| `ui_warning.ogg` | interface error_004 | Warning / invalid input |
| `ui_error.ogg` | interface error_005 | Generic error |
| `ui_error_connection.ogg` | interface error_003 | Lost connection / expired session |
| `ui_access_denied.ogg` | interface error_007 | Locked door or room access denied |
| `ui_notification.ogg` | interface bong_001 | Neutral notification / journal update |
| `ui_room_transition.ogg` | interface maximize_005 | Room transition / title banner whoosh |
| `ui_reset_reboot.ogg` | digital lowDown | Reset game / session reboot |
| `keypad_beep.ogg` | digital pepSound3 | PIN keypad digit entry |
| `keypad_submit.ogg` | digital twoTone1 | Submit PIN / protocol |
| `terminal_keypress.ogg` | interface tick_004 | Text input key tick |
| `terminal_open.ogg` | digital phaserUp4 | Open terminal / console |
| `terminal_scan_idle.ogg` | digital pepSound1 | Offline console beep |
| `terminal_scan_active.ogg` | digital highUp | Active data-scan beep |
| `terminal_confirm.ogg` | interface confirmation_004 | Correct input accepted |
| `terminal_denied.ogg` | interface error_006 | Wrong PIN / wrong relay / wrong protocol |
| `data_chirp.ogg` | interface glass_002 | Computer scan chirp |
| `core_display_scan.ogg` | digital pepSound2 | Core display low digital scan |
| `metal_latch.ogg` | rpg metalLatch | Metal latch or panel cover click |
| `metal_click.ogg` | rpg metalClick | Small metal component click |
| `locker_creak.ogg` | rpg creak1 | Locker opening creak |
| `cabinet_creak.ogg` | rpg creak2 | Maintenance cabinet opening |
| `door_locked_rattle.ogg` | impact impactMetal_light_003 | Try locked door / hatch |
| `door_lock_disengage.ogg` | impact impactMetal_heavy_001 | Lock disengaging |
| `door_heavy_open.ogg` | rpg doorOpen_2 | Heavy security door opening |
| `door_heavy_close.ogg` | rpg doorClose_3 | Heavy security door closing |
| `door_slide_open.ogg` | sci-fi doorOpen_001 | Sci-fi sliding dock door opening |
| `door_slide_close.ogg` | sci-fi doorClose_001 | Sci-fi sliding dock door closing |
| `item_metal_pickup.ogg` | impact impactMetal_light_001 | Pick up fuse / small metal item |
| `item_card_pickup.ogg` | interface drop_002 | Pick up security card |
| `paper_pickup.ogg` | rpg bookPlace1 | Pick up document |
| `page_turn.ogg` | rpg bookFlip2 | Select / turn journal page |
| `journal_open.ogg` | rpg bookOpen | Open journal |
| `journal_close.ogg` | rpg bookClose | Close journal |
| `paper_rustle.ogg` | rpg bookFlip3 | Paper rustle attached to port plate |
| `relay_switch_click.ogg` | ui-audio switch12 | Firm relay switch click |
| `relay_switch_click_b.ogg` | ui-audio switch13 | Alternate relay switch click |
| `relay_undo.ogg` | ui-audio switch7 | Undo / reset relay sequence |
| `relay_clunk.ogg` | impact impactMetal_medium_000 | Relay clunk / door unlock |
| `relay_reject.ogg` | interface error_008 | Electrical rejection buzz |
| `power_restore.ogg` | digital powerUp3 | Power restored hum-up |
| `power_down.ogg` | digital phaserDown3 | Power-down sweep |
| `electrical_hum.ogg` | sci-fi computerNoise_001 | Ambient electrical / computer hum (5 s loopable) |
| `containment_field.ogg` | sci-fi forceField_002 | Containment gate / field engage |
| `radio_channel_open.ogg` | interface switch_003 | Open Doctor Victor comms |
| `radio_channel_close.ogg` | interface switch_004 | Close Doctor Victor comms |
| `radio_transmit_out.ogg` | digital tone1 | Outgoing chat transmission beep |
| `radio_incoming.ogg` | digital twoTone2 | Incoming Doctor Victor transmission |
| `hint_chime.ogg` | interface question_001 | Request / receive hint |
| `item_acquired.ogg` | interface pluck_001 | Positive item acquired chime |
| `puzzle_success.ogg` | interface confirmation_002 | Puzzle solved / protocol verified |
| `puzzle_fail.ogg` | interface error_001 | Puzzle failed |
| `ending_confirm.ogg` | interface select_003 | Ending choice confirmed |
| `ending_power_down.ogg` | digital highDown | Core shutdown / machinery stopping |
| `ending_gates_close.ogg` | sci-fi doorClose_002 | Containment gates closing |
| `ending_freedom_open.ogg` | sci-fi doorOpen_002 | Exit door opening |

## Notes

- Music tracks are separate (`assets/tracks/`, `frontend/public/assets/audio/`); this folder is only for effects.

- `electrical_hum.ogg` is 5 s and intended to be looped at low volume.

- Runtime copies live in `frontend/public/assets/sfx/` and are registered in `asset-manifest.json` under `sfx.<name>`; `assets/sound_effects/` remains the source folder with this mapping.

