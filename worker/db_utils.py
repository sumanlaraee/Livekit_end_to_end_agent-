import asyncpg
import os
import json
import uuid as _uuid
from dotenv import load_dotenv

load_dotenv(override=True)


async def get_agent_data(agent_id: str):
    """
    Fetch agent personality and pipeline config from PostgreSQL.

    Your DB stores everything in a single `config` JSONB column:
      config.identity.name
      config.identity.system_prompt
      config.llm.provider / .model
      config.stt.provider / .model
      config.tts.provider / .voice_id
      config.configuration.welcome.*   ← used by the worker
    """
    # Validate UUID format — stale rooms may have non-UUID names
    try:
        _uuid.UUID(agent_id)
    except (ValueError, AttributeError):
        return None

    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        row = await conn.fetchrow(
            # Cast to uuid so Postgres doesn't complain about the text literal
            "SELECT name, config FROM agents WHERE id = $1::uuid",
            agent_id,
        )
        if not row:
            return None

        # asyncpg returns JSONB as a plain dict — no json.loads needed
        cfg = row["config"]
        if isinstance(cfg, str):
            cfg = json.loads(cfg)

        identity = cfg.get("identity", {})
        llm_cfg  = cfg.get("llm",  {"provider": "openrouter", "model": "google/gemini-2.5-flash"})
        stt_cfg  = cfg.get("stt",  {"provider": "deepgram",   "model": "nova-3"})
        tts_cfg  = cfg.get("tts",  {"provider": "cartesia"})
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
    finally:
        await conn.close()
