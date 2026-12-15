# Sound-effects prompt

This is the prompt/workflow used to identify which sound effects the game needed before sourcing the final CC0 files from Kenney. The resulting file mapping is in [`assets/sound_effects/README.md`](../assets/sound_effects/README.md); the overview is in [`docs/music-and-sounds.md`](../docs/music-and-sounds.md).

## Prompt used

> Inspect the game's rooms and interface, then turn the interactions into a practical sound-effects shopping list.
>
> Read the room content, frontend components, notification system, puzzle modal, room map and audio manager. Identify every interactive room object and shared interface action, then list the sound each one needs, when it plays, and which reusable sounds would cover the game. Note that the game already has music but no working sound effects yet.

The agent inspected `README.md`, `docs/three-room-contract.md`, the room JSON files, `frontend/src/app/App.tsx`, the components, `audioManager.ts`, `roomLayouts.ts` and `docs/asset-inventory.md`, then produced the shopping list below.

## Shopping list

The game has **15 interactive room objects** plus shared interface actions. The Room 1 “drawer” is positioned over the locker in the artwork. Existing notification sound hooks were silent.

### Room 1 — The Awakening Chamber

| Interactive object | When | Sound needed |
|---|---|---|
| Surveillance camera | Inspect | Quiet camera servo movement or electronic scan |
| Locker / research desk drawer | Inspect | Small metal latch or locker creak |
| Locker / drawer | Collect security card and memo | Locker opening, followed by a card pickup and paper rustle |
| Shift log board | Inspect | Subtle interface scan or paper shuffle |
| Security terminal / PIN pad | Open terminal | Electronic terminal activation |
| PIN input | Type digits | Short keypad beeps |
| Security terminal | Submit correct PIN | Access-granted chime, then a heavy lock disengaging |
| Security terminal | Incorrect PIN or missing card | Low access-denied buzz |
| Security door | Try while locked | Locked metal handle / latch rattle |
| Security door | Enter Room 2 | Heavy sliding security door opening |

### Room 2 — The Power Control Room

| Interactive object | When | Sound needed |
|---|---|---|
| Maintenance manual | Inspect / add to journal | Paper page turn or document pickup |
| Relay control panel | Open | Electrical panel activation or switch-cover click |
| Relay buttons | Select A, B, C or D | Firm electrical switch click; optionally different pitches |
| Relay controls | Undo / reset sequence | Switch click back / short reset beep |
| Relay panel | Submit wrong sequence | Electrical rejection buzz |
| Relay panel | Restore power | Relay clunks followed by a short power-up hum and door unlock |
| Diagnostic console | Inspect while offline | Soft terminal beep or muted electrical hum |
| Diagnostic console | Inspect after power returns | Brighter data-scan beep |
| Maintenance cabinet | Inspect | Metal cabinet latch |
| Maintenance cabinet | Collect fuse | Cabinet opening and small metal component pickup |
| Core access door | Try while locked | Locked latch rattle |
| Core access door | Enter Room 3 | Heavy sliding door opening |

### Room 3 — The AI Core

| Interactive object | When | Sound needed |
|---|---|---|
| Core display | Inspect | Low digital scan or computer chirp |
| Emergency protocol terminal | Open | Distinctive terminal activation |
| Emergency protocol terminal | Type / submit keywords | Quiet keyboard or terminal ticks; confirmation beep on submit |
| Emergency protocol terminal | Wrong protocol | Digital error buzz |
| Emergency protocol terminal | Correct protocol | Protocol-verified chime and mechanical unlock |
| Manufacturer plate | Inspect | Light metallic tap or soft scan |
| Isolation port | Inspect | Mechanical panel click; optional paper rustle for the attached document |
| Emergency exit | Try before protocol is verified | Locked hatch rattle or access-denied buzz |
| Emergency exit | Open decision menu | Heavy mechanism engaging followed by a subdued warning tone |

### Ending choices

These are suggested audio cues for the outcomes, not existing animations:

| Choice / outcome | Suggested sound |
|---|---|
| Cooperate | Calm confirmation followed by door opening |
| Shut down the core | Confirmation, descending electronic power-down and machinery stopping |
| Force the exit | Warning tone on confirmation; heavy containment gates closing after the choice |
| Shutdown without the fuse | Error buzz or missing-component warning |

### Shared buttons, messages and navigation

| Action | Suggested sound |
|---|---|
| Start / retry / restart game | Stronger UI confirmation click |
| Ordinary buttons: Inspect, Collect, Use, Cancel, close, Continue | One short, restrained UI click |
| Select a hotspot | Soft selection tick; avoid doubling it with the object’s action sound |
| Select/deselect an inventory item | Soft item-select click |
| Open journal / select a document / close it | Light paper rustle or page turn |
| Move using the room map | Navigation click and subtle transition whoosh; no door sound required for map travel |
| Select a locked room on the map | Access-denied buzz |
| Open / close Doctor Victor’s communications | Radio channel open/close click |
| Send chat message | Short outgoing transmission beep |
| Doctor Victor replies or a new transmission arrives | Soft incoming radio chirp |
| Request a hint / receive a hint | Subtle inquisitive chime |
| Open / close settings | Soft UI open/close click |
| Toggle music / adjust volume | Optional quiet toggle click or volume-preview tick |
| Informational notification / journal update | Gentle neutral notification ping |
| Item acquired / puzzle success | Positive pickup chime |
| Warning / access denied / invalid input | Low warning beep |
| Error / lost connection / expired session | Distinct error tone |
| Reset game / session reset | Short reset or system reboot cue |
| Room title banner | Optional quiet cinematic transition whoosh |

### Reusable pack and search terms

A reusable pack of roughly 15–20 sounds covers most of the game:

1. Sci-fi UI click and menu open/close
2. Keypad beep and terminal activation
3. Access granted and access denied
4. Metal locker/cabinet latch and opening
5. Paper pickup / page turn
6. Card pickup and small metal item pickup
7. Locked door rattle, lock disengage, and heavy sliding door
8. Electrical relay switch and power-up
9. Computer scan / data beep
10. Radio transmission incoming / outgoing
11. Neutral notification, warning, and error
12. Power-down and containment gates closing

Search terms such as **“sci-fi keypad beep,” “industrial sliding door,” “electrical relay switch,” “radio transmission notification,”** and **“computer power down”** get close. Check each asset’s license for use in the game. Keep frequent sounds short and quiet, and consider separate music and effects volume controls.

## Sourcing result

The list was fulfilled with 65 CC0 Ogg files from Kenney’s Interface Sounds, UI Audio, Digital Audio, RPG Audio, Impact Sounds and Sci-Fi Sounds packs. The exact file mapping, original Kenney filenames and suggested uses are recorded in [`assets/sound_effects/README.md`](../assets/sound_effects/README.md).
