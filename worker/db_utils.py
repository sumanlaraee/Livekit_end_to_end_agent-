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

async def create_call_log(
    agent_id: str,
    room_name: str,
    caller: str | None = None,
    agent_name: str | None = None,
    direction: str = 'Inbound',
    duration: str = '0m 0s',
    outcome: str = 'Unknown',
    sentiment: str = 'Neutral',
    transcript: str = '',
) -> str:
    call_id = str(_uuid.uuid4())
    conn = None
    try:
        conn = await asyncpg.connect(dsn=os.getenv("DATABASE_URL"), timeout=10)
        await conn.execute(
            "INSERT INTO call_logs (id, agent_id, room_name, caller, agent_name, direction, duration, outcome, sentiment, transcript) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)",
            call_id,
            agent_id,
            room_name,
            caller,
            agent_name,
            direction,
            duration,
            outcome,
            sentiment,
            transcript,
        )
        return call_id
    except Exception as e:
        logger.error(f"Failed to create call log for room '{room_name}': {e}")
        return call_id
    finally:
        if conn:
            try:
                await conn.close()
            except Exception:
                pass

async def append_call_log_transcript(call_log_id: str, transcript_segment: str) -> None:
    if not transcript_segment or not transcript_segment.strip():
        return

    conn = None
    try:
        conn = await asyncpg.connect(dsn=os.getenv("DATABASE_URL"), timeout=10)
        await conn.execute(
            "UPDATE call_logs SET transcript = CASE WHEN transcript IS NULL OR transcript = '' THEN $1 ELSE transcript || E'\\n' || $1 END, updated_at = NOW() WHERE id = $2",
            transcript_segment.strip(),
            call_log_id,
        )
    except Exception as e:
        logger.error(f"Failed to append transcript to call log '{call_log_id}': {e}")
    finally:
        if conn:
            try:
                await conn.close()
            except Exception:
                pass
#  function to update sentiment field in database after analysis completes.
async def update_call_log_sentiment(call_log_id: str, sentiment: str) -> None:
    conn = None
    try:
        conn = await asyncpg.connect(dsn=os.getenv("DATABASE_URL"), timeout=10)
        await conn.execute(
            "UPDATE call_logs SET sentiment = $1, updated_at = NOW() WHERE id = $2",
            sentiment,
            call_log_id,
        )
        logger.info(f"Updated sentiment for call log '{call_log_id}': {sentiment}")
    except Exception as e:
        logger.error(f"Failed to update sentiment for call log '{call_log_id}': {e}")
    finally:
        if conn:
            try:
                await conn.close()
            except Exception:
                pass

async def finalize_call_log(call_log_id: str, sentiment: str, outcome: str, duration: str) -> None:
    conn = None
    try:
        conn = await asyncpg.connect(dsn=os.getenv("DATABASE_URL"), timeout=10)
        await conn.execute(
            "UPDATE call_logs SET sentiment = $1, outcome = $2, duration = $3, updated_at = NOW() WHERE id = $4",
            sentiment,
            outcome,
            duration,
            call_log_id,
        )
        logger.info(f"Finalized call log '{call_log_id}': sentiment={sentiment}, outcome={outcome}, duration={duration}")
    except Exception as e:
        logger.error(f"Failed to finalize call log '{call_log_id}': {e}")
    finally:
        if conn:
            try:
                await conn.close()
            except Exception:
                pass

async def close_pool() -> None:
    """No-op for backwards compatibility."""
    pass
