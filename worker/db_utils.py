import asyncio
import asyncpg

import os
import json
import uuid as _uuid

# NOTE: load_dotenv() is intentionally NOT called here.
# main.py calls load_dotenv(override=True) before any imports take effect,
# so DATABASE_URL is already available in os.environ by the time this module loads.

_pool: asyncpg.Pool | None = None
_pool_lock = asyncio.Lock()


async def _get_pool() -> asyncpg.Pool:
    """
    Return the shared asyncpg connection pool, creating it on first call.
    The pool is reused across all agent dispatches — no per-request connect/close.
    """
    global _pool
    async with _pool_lock:
        if _pool is None:
            _pool = await asyncpg.create_pool(
                dsn=os.getenv("DATABASE_URL"),
                min_size=2,
                max_size=10,
                command_timeout=10,
            )
    return _pool


async def close_pool() -> None:
    """Gracefully close the pool on worker shutdown (optional but clean)."""
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


async def get_agent_data(agent_id: str) -> dict | None:
    """
    Fetch agent personality and pipeline config from PostgreSQL.

    DB schema (single `config` JSONB column):
      config.identity.name
      config.identity.system_prompt
      config.identity.language
      config.llm.provider / .model / .temperature
      config.stt.provider / .model
      config.tts.provider / .voice_id / .model / .language
      config.configuration.welcome.*   ← used by the worker for greeting logic
    """
    # Validate UUID format — stale rooms may carry non-UUID names
    try:
        _uuid.UUID(agent_id)
    except (ValueError, AttributeError):
        return None

    pool = await _get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            # Cast to uuid so Postgres doesn't complain about a text literal
            "SELECT name, config FROM agents WHERE id = $1::uuid",
            agent_id,
        )
        if not row:
            return None

        # asyncpg returns JSONB as a plain dict; guard against legacy string storage
        cfg = row["config"]
        if isinstance(cfg, str):
            cfg = json.loads(cfg)

        identity = cfg.get("identity", {})
        llm_cfg  = cfg.get("llm",  {"provider": "openrouter", "model": "google/gemini-2.5-flash"})
        stt_cfg  = cfg.get("stt",  {"provider": "deepgram",   "model": "nova-3"})
        tts_cfg  = cfg.get("tts",  {"provider": "cartesia",   "model": "sonic-3"})
        welcome  = cfg.get("configuration", {}).get("welcome", {})

        return {
            "name":     identity.get("name")          or row["name"],
            "prompt":   identity.get("system_prompt") or "",
            "language": identity.get("language", "en-US"),
            "llm":      llm_cfg,
            "stt":      stt_cfg,
            "tts":      tts_cfg,
            "welcome":  welcome,
        }
