# Arcian Project — Developer Reference

## Architecture overview

Three-process system: a Next.js frontend, a Fastify REST backend, and a Python LiveKit voice agent worker. All share a single PostgreSQL database.

```
browser (Next.js)  ──HTTP──▶  backend (Fastify, Node 18+)  ──SQL──▶  PostgreSQL
                                       │
                               LiveKit signalling
                                       │
                              worker (Python 3.12+, livekit-agents 1.4.x)
```

---

## Directory map

```
frontend/
  app/dashboard/logs/page.tsx     Call logs table UI with transcript action
  lib/api/agents.ts               Agent CRUD REST helpers
  lib/api/logs.ts                 Call log + transcript fetch helpers

backend/
  src/index.js                    Fastify entrypoint; cluster, schema init
  src/db/index.js                 pg.Pool export (DATABASE_URL required)
  src/routes/agents.js            Agent CRUD (GET/POST/PUT/DELETE /api/v1/agents)
  src/routes/callLogs.js          Call log + transcript API
  src/routes/livekit.js           LiveKit room token generation
  scripts/db.js                   One-off DB creation utility
  scripts/check-livekit.js        LiveKit connectivity check

worker/
  main.py                         Agent entrypoint; builds STT/TTS/LLM pipeline
  db_utils.py                     asyncpg helpers: get_agent_data, create_call_log, append_call_log_transcript
  pyproject.toml                  uv project manifest (Python 3.12+)
```

---

## Database schema

### `agents`
| column | type   | notes                        |
|--------|--------|------------------------------|
| id     | UUID   | PK                           |
| name   | TEXT   |                              |
| config | JSONB  | identity, llm, stt, tts, configuration |

`config` shape:
```json
{
  "identity":      { "name", "system_prompt", "language" },
  "llm":           { "provider", "model", "temperature" },
  "stt":           { "provider", "model" },
  "tts":           { "provider", "model", "voice_id", "language" },
  "configuration": { "welcome": { "whoSpeaksFirst", "messageType", "text" } }
}
```

### `call_logs`
| column      | type        | notes                              |
|-------------|-------------|------------------------------------|
| id          | UUID        | PK                                 |
| agent_id    | UUID        | FK → agents.id                     |
| room_name   | TEXT        | LiveKit room name (agentId-timestamp) |
| caller      | TEXT        |                                    |
| agent_name  | TEXT        |                                    |
| direction   | TEXT        | Inbound \| Outbound                |
| duration    | TEXT        | e.g. "2m 34s"                      |
| outcome     | TEXT        | Lead \| Booked \| FAQ \| Transferred \| Missed \| Unknown |
| sentiment   | TEXT        | Positive \| Neutral \| Negative    |
| transcript  | TEXT        | Append-only; lines prefixed Human:/Agent: |
| created_at  | TIMESTAMPTZ |                                    |
| updated_at  | TIMESTAMPTZ |                                    |

Schema is auto-created/migrated at backend startup via `ensureDatabaseSchema()`.

---

## Backend API

All routes prefixed `/api/v1`.

| Method | Path                             | Description                        |
|--------|----------------------------------|------------------------------------|
| GET    | /health                          | Liveness probe                     |
| GET    | /agents                          | List agents (limit/offset)         |
| POST   | /agents                          | Create agent                       |
| GET    | /agents/:id                      | Get agent + config                 |
| PUT    | /agents/:id                      | Update agent                       |
| DELETE | /agents/:id                      | Delete agent                       |
| GET    | /call-logs                       | List logs (limit/offset)           |
| POST   | /call-logs                       | Create log (worker calls this)     |
| PUT    | /call-logs/:id/transcript        | Append or replace transcript       |
| GET    | /call-logs/:id/transcript        | Fetch transcript (JSON or `?download=true` for .txt) |
| POST   | /livekit/token                   | Generate room token                |

---

## Transcript flow (end-to-end)

1. **Worker starts** → `create_call_log()` inserts a `call_logs` row.
2. **User speaks** → STT proxy (`_wrap_stt_with_transcript`) calls `append_call_log_transcript(id, "Human: …")`.
3. **Agent replies** → `CreditAwareAgent.llm_node` accumulates streamed chunks, then calls `append_call_log_transcript(id, "Agent: …")` in `finally`.
4. **Frontend** lists logs via `GET /api/v1/call-logs`. Rows with `transcript IS NOT NULL` have `hasTranscript: true`.
5. **User clicks Transcript** → `window.open(GET /api/v1/call-logs/:id/transcript?download=true)` — browser downloads `transcript-<id>.txt`.

---

## Worker pipeline

Supported providers per component:

| Component | Providers              | Default       |
|-----------|------------------------|---------------|
| STT       | deepgram, openai, local (FasterWhisper) | deepgram |
| TTS       | cartesia, deepgram, openai, local (Piper) | cartesia |
| LLM       | openrouter, groq, openai | openrouter  |

VAD is always Silero, loaded once at module level to avoid blocking room join.

Room name format: `{agentId}-{timestamp}` — the worker parses `agentId` with `rsplit("-", 1)[0]`.

---

## Environment variables

### Backend
| Variable       | Required | Default            |
|----------------|----------|--------------------|
| DATABASE_URL   | yes      | —                  |
| PORT           | no       | 8000               |
| CORS_ORIGIN    | no       | http://localhost:3000 |
| LIVEKIT_API_KEY    | yes  | —                  |
| LIVEKIT_API_SECRET | yes  | —                  |
| LIVEKIT_URL        | yes  | —                  |

### Worker
| Variable           | Required | Notes                     |
|--------------------|----------|---------------------------|
| DATABASE_URL       | yes      | same DB as backend        |
| LIVEKIT_URL        | yes      |                           |
| LIVEKIT_API_KEY    | yes      |                           |
| LIVEKIT_API_SECRET | yes      |                           |
| OPENROUTER_API_KEY | if used  |                           |
| GROQ_API_KEY       | if used  |                           |
| OPENAI_API_KEY     | if used  |                           |
| DEEPGRAM_API_KEY   | if used  |                           |
| CARTESIA_API_KEY   | if used  |                           |

### Frontend
| Variable              | Required | Default                     |
|-----------------------|----------|-----------------------------|
| NEXT_PUBLIC_API_URL   | yes      | http://localhost:8000/api/v1 |

---

## Running locally

```bash
# Backend
cd backend && pnpm install
# create .env with DATABASE_URL, LIVEKIT_*, CORS_ORIGIN
node src/index.js

# Frontend
cd frontend && pnpm install
# create .env.local with NEXT_PUBLIC_API_URL
pnpm dev

# Worker
cd worker
# install with uv: uv sync
# create .env with DATABASE_URL, LIVEKIT_*, provider keys
python main.py dev
```

---

## Known constraints

- `backend/src/db/index.js` exports a `pg.Pool`; it was deleted in a prior commit and must exist for the server to start. It is now restored.
- The worker uses `local_livekit_plugins` (flat package, git dependency in pyproject.toml) for offline STT/TTS.
- Cartesia TTS: only `sonic-2` and `sonic-3` are valid — older models are auto-replaced with `sonic-3`.
- `turn_handling.interruption.enabled` is set to `false` because Adaptive Interruption requires LiveKit Cloud credentials.
