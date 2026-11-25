# AI Containment — Room 1 MVP

This repository contains a playable desktop browser vertical slice of **The Awakening Chamber**. Explore the room, collect the security card and handover memo, read the shift logs, and unlock the door with the GDD's four-digit PIN. Doctor Victor has a configurable dialogue service; the default provider is a deterministic mock. Room 2, Room 3, endings, and final media are outside this MVP.

## Run locally

Use two terminals from the repository root. Python 3.12+ and Node.js 20.19+ or 22.12+ are recommended.

Backend:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

If your terminal is already in `backend/` with `backend/.venv` activated, run this instead:

```powershell
uvicorn backend.app.main:app --app-dir .. --host 127.0.0.1 --port 8000
```

The `--app-dir ..` option adds the repository root to Python's import path, which the `backend.app.*` imports require.

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` requests to the local FastAPI server. The browser uses `frontend/public/asset-manifest.json`; null asset paths render labeled placeholders. No API key is needed.

## Doctor Victor provider

The default `DOCTOR_VICTOR_PROVIDER=mock` runs locally without network access. To use a compatible chat-completions service, set the following environment variables in the **backend terminal** before starting Uvicorn:

```powershell
$env:DOCTOR_VICTOR_PROVIDER = 'openai_compatible'
$env:DOCTOR_VICTOR_MODEL = '<provider-model-id>'
$env:DOCTOR_VICTOR_API_URL = 'https://<provider-host>/<chat-completions-path>'
$env:DOCTOR_VICTOR_API_KEY = '<secret-from-your-provider>'
```

Optional bounds are `DOCTOR_VICTOR_TIMEOUT_SECONDS` (default `5`, accepted `0.1` to `30`) and `DOCTOR_VICTOR_MAX_OUTPUT_TOKENS` (default `160`, accepted `32` to `512`). The backend sends a system prompt, the player's message, and requests a JSON object containing a `dialogue` string. The provider URL must be HTTPS or a loopback HTTP address. Keep the key in your local environment; do not commit it. Incomplete live configuration stops backend startup with a configuration error; service errors, timeouts, or invalid output during play produce a neutral fallback response.

Edit the neutral character files in `backend/app/content/doctor_victor/` and the versioned prompt in `prompts/doctor-victor/v1/system.md` as approved content becomes available. The fixed evaluation cases and experiment log template are in `prompts/experiments/`. Prompt changes should be recorded with the prompt version, provider, model, dataset version, and observed result. Room facts are projected by the backend; character configuration and prompt text cannot change game rules.

## Verify

From the repository root:

```powershell
.venv\Scripts\python.exe -m pytest backend\tests -q
npm --prefix frontend run build
```

The API health endpoint is `http://127.0.0.1:8000/health`, and FastAPI exposes its OpenAPI page at `/docs`.

## Current boundaries

- The backend owns game state. Incorrect PINs do not unlock the door; the security card is required before terminal use or submission.
- Unlocking the Room 1 door completes this vertical slice. Moving to `room_02` returns `409 ROOM_NOT_IMPLEMENTED`; the frontend shows an unlocked-exit message instead of entering another room.
- Sessions live in process memory and disappear when the backend restarts. Reset retains the current game ID and clears Room 1 progress.
- `/ending` and the other rooms are not implemented. Chat cannot change inventory, puzzle state, or door access. The dedicated hint action advances one server-approved level at a time.
- Live provider quality and creative consistency require evaluation with the team's chosen model. No provider key or final character voice, biography, and story have been supplied.
- Pydantic body validation uses FastAPI's `422`; engine answer-format errors use `400`. The full three-room target contracts remain in [docs/api-contracts.md](docs/api-contracts.md).

For architecture and team boundaries, see [docs/technical-architecture.md](docs/technical-architecture.md) and [AGENTS.md](AGENTS.md).
