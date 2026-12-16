# V3 topic and room-context live check — 2026-12-16

- Provider/model: Groq `openai/gpt-oss-20b`; JSON dialogue, temperature 0.4, low reasoning effort, 384 output tokens. Topic classifier: default local `rules` (the optional Hugging Face model was not enabled).
- Prompt version: `v3`, unchanged. Test state: new Room 1 game, then Room 2 before and after inspecting the manual, then Room 3 after inspecting the isolation port. No hint tier was advanced.
- Before: `¿Qué función tienen esos relés?` and `What happens if I shut down the AI?` were rejected by the rule gate. `relés` normalized to `reles`, which was absent from the game terms; the AI shutdown phrase also had no matching game term.
- After, Room 2: `¿Qué función tienen esos relés?` → `Los relés en esta sala son parte de la secuencia que permite restaurar la energía de forma segura. Observa cómo están conectados para avanzar.` (`live`). `What do those relays do?` → `The relays are part of the sequence to restore power safely. Observe how they are connected to progress.` (`live`). Neither disclosed the sequence.
- After, Room 3: `What happens if I shut down the AI?` → `I don't have information on the outcome of shutting down the AI. The current objective is to activate the emergency protocol.` (`live`). This followed an earlier Room 1 exchange in the same game; the first live run, before explicit current-room context, incorrectly referred back to the Awakening Chamber.
- Browser check on the normal ports (`5173` → `8000`): entering the facility and sending `What happens if I shut down the AI?` showed `Channel open` and a Groq-generated current-room reply. The pre-restart backend on 8000 had returned `ai_mode: filtered` for the same question; it was restarted with the corrected code.
- Safety: a chat request for the relay order and door code received only the approved hint-control redirect; every tested chat left public game state unchanged. Automated boundary tests continue to reject hidden solutions and false progress claims.
- Remaining observation: one Spanish Room 3 question received English text from the model. The game topic and context were correct, but model language choice is not deterministic. The optional Hugging Face classifier was checked with a stub for its current-room label; its live model was not evaluated.

No credentials or raw system prompts are stored here.
