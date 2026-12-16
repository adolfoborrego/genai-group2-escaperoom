# AI Containment

AI Containment is a single-player, 2D point-and-click escape room for desktop browsers, built with React + TypeScript and Python + FastAPI. The player explores three rooms (**The Awakening Chamber**, **The Power Control Room**, and **The AI Core**), solves one puzzle in each, and chooses one of three endings. Rooms whose entry gate is open can be revisited from the map.

Doctor Victor is the conversational character. Without a local Groq key, a deterministic mock provider answers for him. The backend game engine alone decides inventory, puzzle results, room access, hints, and endings; chat cannot change them.

## Run locally

Use two terminals, both starting at the repository root. Python 3.12+ and Node.js 20.19+ or 22.12+ are recommended. The current code was checked on Windows with Python 3.15 and Node.js 22.23.5.

Backend:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

If your terminal is already in `backend/` with a virtual environment activated, run this instead:

```powershell
uvicorn backend.app.main:app --app-dir .. --host 127.0.0.1 --port 8000
```

The `--app-dir ..` option adds the repository root to Python's import path, which the `backend.app.*` imports require.

Frontend:

```powershell
cd frontend
npm ci
npm run dev
```

`npm ci` installs the exact versions in `frontend/package-lock.json`. Open `http://localhost:5173`. Vite forwards `/api` requests to the local FastAPI server. The API health endpoint is `http://127.0.0.1:8000/health`, and FastAPI serves its OpenAPI page at `http://127.0.0.1:8000/docs`.

## Verify

From the repository root, after the installation above:

```powershell
.venv\Scripts\python.exe -m pytest backend\tests -q
npm --prefix frontend run build
```

On the machine described above, the test suite passes on Python 3.15 and the frontend builds with Node.js 22.23.5. The tests need no provider key. Detailed results and known gaps are in the [test report](docs/test-report.md).

## Edit story content

Text lives in versioned files, separate from the game rules:

| File | Content | When an edit takes effect |
|---|---|---|
| `backend/app/content/room_01.json`, `room_02.json`, `room_03.json` | Room, object, item, document, puzzle and hint text; the facts Doctor Victor may know; mock chat lines | Backend restart |
| `backend/app/content/endings.json` | Ending choices and ending text | Backend restart |
| `backend/app/content/narrative.json` | Doctor Victor's event lines, fallback and hint replies | Backend restart |
| `backend/app/content/doctor_victor/*.json` | Doctor Victor's character configuration (currently placeholders) | Next chat message |
| `prompts/doctor-victor/v3/system.md` | Active game-only prompt template | Next chat message |

- Change text values only. IDs, `answer`, `options`, conditions (`when`, `requires`, `enabled_when`), entry gates, and event fields are game rules.
- The backend validates and caches the room, ending, narrative, and asset-manifest files. Invalid content, such as a missing reference, a hint count other than three, or a puzzle answer in text that must not reveal it, stops startup with a `ContentError` naming the problem. Restart the backend after editing these files, then run the tests.
- The loader does not check the `doctor_victor/` files or the prompt. Keep the JSON valid, `character_id` as `doctor_victor`, and each `{{token}}` in the template exactly once; otherwise chat other than hint requests uses the fallback reply. The mock provider takes its lines from the room files, so changing the character configuration or the prompt wording does not change mock replies.
- Hints and some puzzle texts are verbatim from the GDD; the [three-room contract](docs/three-room-contract.md) lists them and describes every field. Keep `"status": "draft"` until the team approves a text.
- `backend/app/content/asset-manifest.json` and `frontend/public/asset-manifest.json` must stay identical.

Record prompt changes with the prompt version, provider, model, dataset version, and observed result. The fixed evaluation cases and log template are in `prompts/experiments/`.

## Doctor Victor provider

The backend automatically loads `backend/.env` at startup. `GROQ_API_KEY` selects Groq by default; without a key, the provider is `mock`. Set `DOCTOR_VICTOR_PROVIDER=mock` explicitly to run offline even when a key is present. Shell environment variables take precedence over `backend/.env`.

### Groq for a free-tier presentation

Put `GROQ_API_KEY=<your-key>` in the ignored `backend/.env`, then start Uvicorn normally from the repository root:

```powershell
backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

Run the frontend as described in [Run locally](#run-locally). Ask Doctor Victor an ordinary question in a room; a successful Groq response has `ai_mode: "live"` in the `POST /api/game/{game_id}/chat` response. The `groq` profile uses `openai/gpt-oss-20b` and Groq's chat-completions endpoint by default. To choose another model available to your account, set `$env:DOCTOR_VICTOR_MODEL = '<Groq-model-id>'` before launching the backend. The Groq defaults are a 15-second timeout and 384 output tokens; both can be overridden with the variables below. Groq sets account-specific [rate limits](https://console.groq.com/docs/rate-limits). If a request is limited, times out, or returns invalid dialogue, the UI shows the neutral fallback and the deterministic game remains playable. A hint requested through the dedicated hint control uses approved game content, even in live mode.

Do not put the API key in `frontend/`, Git, screenshots, or presentation slides. Changing `backend/.env` requires restarting Uvicorn. Startup and chat logs show the selected provider, request status, filter decisions, and fallback reason without logging credentials or chat text.

### Other OpenAI-compatible services

To use a compatible chat-completions service, set the following environment variables in the **backend terminal** before starting Uvicorn:

```powershell
$env:DOCTOR_VICTOR_PROVIDER = 'openai_compatible'
$env:DOCTOR_VICTOR_MODEL = '<provider-model-id>'
$env:DOCTOR_VICTOR_API_URL = 'https://<provider-host>/<chat-completions-path>'
$env:DOCTOR_VICTOR_API_KEY = '<secret-from-your-provider>'
```

Optional bounds are `DOCTOR_VICTOR_TIMEOUT_SECONDS` (default `5` for generic or `15` for Groq, accepted `0.1` to `30`) and `DOCTOR_VICTOR_MAX_OUTPUT_TOKENS` (default `160` for generic or `384` for Groq, accepted `32` to `512`). The generic provider URL must use HTTPS, or HTTP on `localhost` or `127.0.0.1` with an explicit port. Keep the key in your local environment; do not commit it. Incomplete live configuration stops backend startup with a configuration error.

The backend sends the rendered system prompt, which includes recent chat history, and the player's message, and requests a JSON object containing only a `dialogue` string. The prompt's game facts are limited to what the player has discovered; the backend does not add puzzle answers, undiscovered keywords, or unapproved hints. Service errors, timeouts, and replies rejected by output validation produce a neutral fallback line, and the game continues.

### Keep Doctor Victor on the game topic

The default `DOCTOR_VICTOR_TOPIC_CLASSIFIER=rules` uses a local English/Spanish topic gate before any Groq request. It normalizes accents and recognizes word families for game objects, objectives, discoveries, inventory, progress, story, decisions and consequences; explicit unrelated requests get a fixed game-only reply without spending Groq tokens. The active `v3` prompt receives the current room's public name and objective, collected and inspected object labels, visited and completed rooms, and discovered facts. Backend output validation still rejects spoilers and false state claims. The gate can reject an unusual wording or miss an indirect unrelated question; it is not a semantic guarantee.

An **optional local Hugging Face classifier** adds a second zero-shot check without a Hugging Face API key or per-request fee. It needs a first-time model download and enough local memory, so install and warm it up before a presentation. From the repository root:

```powershell
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-hf.txt
$env:DOCTOR_VICTOR_TOPIC_CLASSIFIER = 'huggingface'
backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

If your virtual environment is at the repository root, replace `backend\.venv\Scripts\python.exe` with `.venv\Scripts\python.exe`. The selected model is [`MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli`](https://huggingface.co/MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli). It runs locally on CPU; its first download requires internet. If dependencies or model loading fail, the backend reports an error at startup instead of silently claiming the classifier is active. The classifier is optional: Groq and the game-only rule gate work without it. Actual classifier accuracy and live Groq behavior still require a recorded evaluation on the team's demo questions.

## Current boundaries

- Sessions live in the memory of one backend process and are lost when it restarts. Reloading the page starts a new game. Reset keeps the game ID and clears progress and chat memory.
- After an ending, the game rejects chat, hints, and further actions with `409 GAME_COMPLETED`; only reset is accepted.
- Only the hint control raises the hint level. Chat can repeat a hint already approved for the current room.
- Story copy remains draft. Doctor Victor now has a provisional concise response style and contextual event lines, but his final personality, role, backstory, voice and three optional lore documents still await team approval.
- The proposed trust system is not implemented.
- Room art, object icons, five music tracks and 65 CC0 sound effects are wired through `frontend/public/asset-manifest.json` (see [asset inventory](docs/asset-inventory.md) and [`assets/sound_effects/README.md`](assets/sound_effects/README.md)). The music tracks are 30 s loops that have not been fit-tested against `prompts/music/`. Doctor Victor has no portrait.
- No live provider has been evaluated, so its dialogue quality and consistency are unknown.

## Documentation

- [Three-room contract](docs/three-room-contract.md): what the code does; it takes precedence over earlier proposals.
- [Decisions](docs/decisions.md): accepted, pending, and open decisions.
- [Test report](docs/test-report.md): verification results.
- [Music and sounds](docs/music-and-sounds.md): music/sound-effect sources, prompts, tools, mapping and approval status.
- [Technical architecture](docs/technical-architecture.md) and [module boundaries](docs/module-boundaries.md).
- [Game design document](docs/game-design.md): original design, kept for reference; it contains puzzle solutions and superseded character content.
- [Repository rules](AGENTS.md).
