# Arcian AI 🚀

A professional platform for building and managing AI voice and chat agents. Built with a modular architecture featuring a Next.js frontend and a FastAPI backend.

## 📁 Project Structure

The project is organized into two main modules:

- **[`/frontend`](./frontend)**: Next.js application (App Router) for the dashboard, landing page, and agent builder.
- **[`/backend`](./backend)**: FastAPI service for agent orchestration, database management, and LiveKit token generation.

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 15+ (App Router)
- **Styling**: Tailwind CSS + Framer Motion
- **UI Components**: Radix UI + Lucide React
- **Voice/Video**: LiveKit SDK

### Backend
- **Framework**: FastAPI (Python)
- **Database**: PostgreSQL (via `asyncpg`)
- **Voice SDK**: `livekit-api`
- **Validation**: Pydantic v2

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 18+ and `pnpm` (recommended)
- Python 3.10+
- PostgreSQL database

### 2. Backend Setup
```bash
cd backend
# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate  # Windows
source venv/bin/activate  # macOS/Linux

# Install dependencies
pip install fastapi uvicorn asyncpg python-dotenv livekit-api

# Configure environment
# Create a .env file based on the keys in the backend directory
uvicorn app.main:app --reload
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## 📡 API Endpoints

- **Health Check**: `GET /health`
- **Agent API (v1)**: `GET /api/v1/agents`, `POST /api/v1/agents`
- **LiveKit API (v1)**: `POST /api/v1/livekit/token`

---

## 📄 License
Copyright © 2026 Arcian AI.
