# Arcian AI

A professional platform for building and managing AI voice agents. Configure your agent's identity, voice, language model, speech-to-text, and call flow — then deploy it to a phone number in minutes.

---

## 📁 Project Structure

```
arcian-ai/
├── frontend/          # Next.js 15 App Router — dashboard & agent builder
├── backend/           # Fastify (Node.js) — agent API, DB, LiveKit tokens
└── worker/            # Python — Voice agent worker (LiveKit Agents)
```

---

## 🛠️ Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| UI Primitives | Radix UI + Lucide React |
| Voice / Video | LiveKit SDK |

### Backend
| Layer | Technology |
|---|---|
| Framework | Fastify (Node.js) |
| Database | PostgreSQL (`pg`) |
| Validation | JSON Schema (Fastify) |
| Voice SDK | `livekit-server-sdk` |
| Concurrency | Node.js `cluster` (one worker per CPU) |

### Worker (Voice Engine)
| Layer | Technology |
|---|---|
| Language | Python 3.12+ |
| Framework | LiveKit Agents |
| Database | `asyncpg` (PostgreSQL) |
| TTS | Cartesia (sonic-3) |
| STT | Deepgram |
| LLM | Anthropic / OpenAI |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Python 3.12+
- `pnpm`
- `uv` (recommended for Python)
- PostgreSQL database

### 1. Backend

```bash
cd backend
pnpm install
# Configure backend/.env (see below)
pnpm dev        # runs on http://localhost:8000
```

### 2. Worker

```bash
cd worker
uv sync
# Configure worker/.env (see below)
python main.py dev
```

### 3. Frontend

```bash
cd frontend
pnpm install
# Configure frontend/.env.local (see below)
pnpm dev        # runs on http://localhost:3000
```

---

## ⚙️ Environment Variables

### `backend/.env`
```env
DATABASE_URL=postgres://user:password@localhost:5432/arcian
PORT=8000
CORS_ORIGIN=http://localhost:3000
LIVEKIT_API_KEY=your_livekit_key
LIVEKIT_API_SECRET=your_livekit_secret
LIVEKIT_URL=wss://your-livekit-url
```

### `worker/.env`
```env
LIVEKIT_URL=wss://your-livekit-url
LIVEKIT_API_KEY=your_livekit_key
LIVEKIT_API_SECRET=your_livekit_secret
CARTESIA_API_KEY=your_cartesia_key
DEEPGRAM_API_KEY=your_deepgram_key
ANTHROPIC_API_KEY=your_anthropic_key
DATABASE_URL=postgres://user:password@localhost:5432/arcian
```

### `frontend/.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/api/v1/agents` | List all agents |
| `POST` | `/api/v1/agents` | Create a new agent |
| `GET` | `/api/v1/agents/:id` | Fetch agent by ID |
| `PUT` | `/api/v1/agents/:id` | Update agent |
| `DELETE` | `/api/v1/agents/:id` | Delete agent |
| `GET` | `/api/v1/call-logs` | List call logs |
| `POST` | `/api/v1/call-logs` | Create a call log entry |
| `PUT` | `/api/v1/call-logs/:id/transcript` | Append or replace transcript |
| `GET` | `/api/v1/call-logs/:id/transcript` | Fetch transcript text |
| `POST` | `/api/v1/livekit/token` | Generate a LiveKit room token |

---

## 🤖 Agent Builder

The agent builder (`/dashboard/agents/new`) allows you to configure:

- **Identity** — Agent name, system prompt (with guided tab editor)
- **LLM** — Claude 3.5 Sonnet, GPT-4o, and more
- **Voice** — ElevenLabs, PlayHT, Arcian Native voices (Cartesia)
- **Language** — English (US/UK), Spanish, French, German
- **STT Model** — Deepgram Nova-3, OpenAI Whisper, AssemblyAI, and more
- **Welcome Message** — Who speaks first (Agent / Human), message type (AI-generated or fixed text), wait duration
- **Voice Testing** — Real-time WebRTC room connection with custom visualizer to test agent responses instantly.
- **Call Flow** — Step-by-step instructions compiled into the system prompt
- **Functions** — Webhooks, CRM updates, SMS, email, call transfer (3-step wizard)

All settings — including the Welcome Message direction, text, and wait duration — are persisted to PostgreSQL and fully restored on page refresh.

---

## 📄 License

Copyright © 2026 Arcian AI. All rights reserved.
