# Claude Repo Guide

## Project Overview

Arcian AI is a platform for building and managing AI voice agents.

- `frontend/` — Next.js 15 App Router app (dashboard, agent builder, landing page).
- `backend/` — Fastify (Node.js) — agent API, DB, LiveKit tokens, and JSON Schema validation.
- `worker/` — Python (LiveKit Agents) — the real-time voice processing engine.
- Package managers: **`pnpm`** (JS/TS) and **`uv`** (Python).

---

## Important Boundaries

- Do not modify `frontend/` unless the task explicitly requires it.
- Keep backend work inside `backend/src/`.
- Keep worker work inside `worker/`.
- Prefer small, surgical edits over broad rewrites.
- Preserve existing JSON API response shapes.
- Do not change the PostgreSQL schema without updating the relevant route validation (Fastify JSON Schema) and worker DB utils.

---

## Backend Conventions (Node.js)

- **Entry point**: `backend/src/index.js`
  - Uses Node.js `cluster` to fork one worker per CPU core.
  - Workers restart automatically on crash.
  - Backend listens on `PORT` (default `8000`).
- **Database pool**: `backend/src/db/index.js`
- **Routes**:
  - `backend/src/routes/agents.js` — full CRUD for agents
  - `backend/src/routes/livekit.js` — LiveKit token generation
- Use PostgreSQL connection pooling via `pg`.
- Validate all request bodies with **Fastify JSON Schemas** (pre-compiled for maximum performance).
- CORS origin is controlled by the `CORS_ORIGIN` env var (default `http://localhost:3000`).

---

## Worker Conventions (Python)

- **Entry point**: `worker/main.py`
  - Uses `livekit.agents.WorkerOptions` to define the entry point.
  - Connects to LiveKit server and listens for room requests.
- **Database**: `worker/db_utils.py`
  - Uses `asyncpg` for asynchronous PostgreSQL access.
  - Fetches agent configuration by ID during room entry.
- **Dependencies**: Managed via `pyproject.toml` and `uv`.
- **Plugins**:
  - TTS: `livekit-plugins-cartesia` (using `sonic-3` model).
  - STT: `livekit-plugins-deepgram`.
  - Custom: `local-livekit-plugins` for specialized handlers.

---

## PostgreSQL Schema (agents table)

The `agents` table stores a `config` JSONB column with the full agent configuration.
The `config` object shape persisted from the frontend:

```json
{
  "identity": { "name": "...", "system_prompt": "...", "language": "en-US" },
  "llm":      { "provider": "anthropic", "model": "claude-3.5-sonnet" },
  "stt":      { "provider": "deepgram",  "model": "deepgram-nova-3" },
  "tts":      { "provider": "elevenlabs","voice_id": "aria" },
  "configuration": {
    "templateTabData": { "role": "...", "company": "...", "industry": "...", ... },
    "welcome": {
      "whoSpeaksFirst": "agent" | "human",
      "messageType":    "ai" | "set",
      "agentText":      "...",
      "waitDuration":   5,
      "humanAIText":    "...",
      "humanSetText":   "..."
    }
  }
}
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/health` | Health check |
| `GET`  | `/api/v1/agents` | List all agents |
| `POST` | `/api/v1/agents` | Create agent |
| `GET`  | `/api/v1/agents/:id` | Get agent by ID |
| `PUT`  | `/api/v1/agents/:id` | Update agent |
| `DELETE` | `/api/v1/agents/:id` | Delete agent |
| `POST` | `/api/v1/livekit/token` | Generate LiveKit room token |

---

## Frontend Conventions

- **Framework**: Next.js 15 App Router, TypeScript, Tailwind CSS.
- **Agent Builder**: `frontend/app/dashboard/agents/new/page.tsx` (5000+ lines, self-contained).
  - `SystemPromptEditor` is dynamically imported from `./prompt-editor.tsx`.
  - `handleSave` builds the full `config` payload and calls `createAgent` / `updateAgent` from `@/lib/api/agents`.
  - `configuration.welcome` is saved and re-hydrated on load — all 6 welcome fields are persisted.
- **API utility**: `frontend/lib/api/agents.ts` — thin wrappers for CRUD calls to the backend.
- **Dashboard pages** (all under `frontend/app/dashboard/`):
  - `agents/` — agent list
  - `agents/new/` — agent builder (create/edit) with real-time Voice Testing overlay
  - `agents/[id]/` — agent detail/edit via `agentIdParam`
  - `LiveCallOverlay` — Custom component (`frontend/components/dashboard/live-call-overlay.tsx`) for real-time voice room connection, featuring a custom Web Audio API visualizer.
  - `analytics/`, `contacts/`, `logs/`, `phone/`, `phone-numbers/`, `workflows/`, `integrations/`, `knowledge-base/`, `settings/`, `test-center/`, `agency/`, `actions/`

### State Wiring Status

| Feature | Status |
|---|---|
| Agent name, LLM, Voice, Language, STT | ✅ Saved & re-hydrated |
| System prompt (raw + compiled from tabs) | ✅ Saved & re-hydrated |
| Prompt editor tab data (Role, Personality, Conversation, Call Flow) | ✅ Saved via `onUiStateChange` → `templateTabData` |
| Welcome Message (direction, type, text, wait duration) | ✅ Saved & re-hydrated (`configuration.welcome`) |
| Dirty-state indicator ("Save *") | ✅ Shows when welcome fields change |
| Agent CRUD wiring (create → redirect, update in-place) | ✅ Complete |

---

## Useful Commands

```bash
# Backend
cd backend && pnpm install
cd backend && pnpm dev        # starts on port 8000 (clustered)

# Worker
cd worker && uv sync
cd worker && python main.py dev

# Frontend
cd frontend && pnpm install
cd frontend && pnpm dev       # starts on port 3000
```

---

## Environment Variables

### `backend/.env`
```
DATABASE_URL=postgres://...
PORT=8000
CORS_ORIGIN=http://localhost:3000
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...
LIVEKIT_URL=wss://...
```

### `worker/.env`
```
LIVEKIT_URL=wss://...
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...
CARTESIA_API_KEY=...
DEEPGRAM_API_KEY=...
ANTHROPIC_API_KEY=...
DATABASE_URL=postgres://...
```

### `frontend/.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## Troubleshooting

- **Cartesia synthesis failure**: Ensure model is set to `sonic-3`. If WebSockets are unstable, the worker uses an `HttpCartesiaTTS` wrapper.
- **Port 8000 already in use**: Kill existing processes before running `pnpm dev` in backend.

---

Copyright © 2026 Arcian AI. All rights reserved.
