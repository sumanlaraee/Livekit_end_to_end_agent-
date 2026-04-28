import asyncio
import asyncpg
import os
import json
import logging
import uuid as _uuid

logger = logging.getLogger(__name__)

async def get_agent_data(agent_id: str) -> dict | None:
    """
    Fetch agent personality and pipeline config from PostgreSQL.
    Uses a fresh connection per query to avoid pool/synchronization issues.
    """
    try:
        _uuid.UUID(agent_id)
    except (ValueError, AttributeError):
        return None

    conn = None
    try:
        conn = await asyncpg.connect(
            dsn=os.getenv("DATABASE_URL"),
            timeout=10,
        )
        row = await conn.fetchrow(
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

    except asyncio.CancelledError:
        raise
    except Exception as e:
        logger.error(f"DB error for agent '{agent_id}': {e}")
        return None
    finally:
        if conn:
            try:
                await conn.close()
            except Exception:
                pass

async def close_pool() -> None:
    """No-op for backwards compatibility."""
    pass
