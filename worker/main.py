# Load .env FIRST so livekit-agents CLI picks up LIVEKIT_URL before connecting
import os
import re
import time
from dotenv import load_dotenv
load_dotenv(override=True)

import logging
from livekit.agents import (
    Agent,
    AgentSession,
    JobContext,
    RoomInputOptions,
    WorkerOptions,
    cli,
)
from livekit.plugins import openai, silero, deepgram, cartesia
from db_utils import get_agent_data

# Import your custom local plugins (flat package — no sub-modules)
from local_livekit_plugins import FasterWhisperSTT, PiperTTS

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load VAD at module level to avoid blocking the event loop during room join
_vad = silero.VAD.load()



# ─── Plugin Factories ─────────────────────────────────────────────────────────

def _build_stt(stt_cfg: dict, language: str = "en"):
    """
    Choose STT backend from agent config.
    Supported providers: deepgram, local, openai
    """
    provider = stt_cfg.get("provider", "deepgram")

    if provider == "local":
        return FasterWhisperSTT()

    if provider == "deepgram":
        return deepgram.STT(
            model=stt_cfg.get("model", "nova-3"),
            language=language,
        )

    # Default: OpenAI Whisper
    return openai.STT()
CARTESIA_VALID_MODELS = {"sonic-3", "sonic-2"}

def _sanitize_for_tts(text: str) -> str:
    """Remove stage directions and formatting that TTS can't speak."""
    # Remove parenthetical stage directions like (After pause for response)
    text = re.sub(r'\(.*?\)', '', text)
    # Remove asterisks used as markdown emphasis
    text = text.replace('*', '')
    # Remove surrounding quotes if the whole thing is quoted
    text = text.strip().strip('"')
    # Collapse multiple blank lines / whitespace
    text = re.sub(r'\n{2,}', ' ', text)
    text = re.sub(r' {2,}', ' ', text)
    return text.strip()


def _build_tts(tts_cfg: dict):
    """
    Choose TTS backend from agent config.
    Supported providers: cartesia, deepgram, local, openai
    """
    provider = tts_cfg.get("provider", "cartesia")

    if provider == "local":
        return PiperTTS(model_path=tts_cfg.get("model", "models/en_US-lessac-medium.onnx"))

    if provider == "cartesia":
        kwargs = {}
        model = tts_cfg.get("model", "sonic-3")
        # Fall back to sonic-3 if model is old/deprecated
        if model not in CARTESIA_VALID_MODELS:
            logger.warning(f"Cartesia model '{model}' may be deprecated, falling back to 'sonic-3'")
            model = "sonic-3"
        kwargs["model"] = model

        voice_id = tts_cfg.get("voice_id")
        if voice_id:
            kwargs["voice"] = voice_id

        # ✅ Strip region suffix: "en-US" → "en", "es-MX" → "es"
        lang = tts_cfg.get("language", "en")
        kwargs["language"] = lang.split("-")[0] if lang else "en"

        logger.info(f"Building Cartesia TTS with kwargs: {kwargs}")
        return cartesia.TTS(**kwargs)

    if provider == "deepgram":
        kwargs = {}
        if tts_cfg.get("model"):
            kwargs["model"] = tts_cfg["model"]
        return deepgram.TTS(**kwargs)

    # Default: OpenAI TTS
    return openai.TTS()


def _build_llm(llm_cfg: dict):
    """
    Choose LLM backend from agent config.
    Supported providers: openrouter, groq, openai

    OpenRouter: uses openai.LLM.with_openrouter() — passes OPENROUTER_API_KEY from env.
    Groq:       uses openai.LLM() with Groq base_url + api_key.
    OpenAI:     uses openai.LLM() directly.
    """
    provider = llm_cfg.get("provider", "openrouter")
    model = llm_cfg.get("model", "google/gemini-2.5-flash")
    temperature = llm_cfg.get("temperature", 0.7)

    if provider == "openrouter":
        return openai.LLM.with_openrouter(
            model=model,
            api_key=os.getenv("OPENROUTER_API_KEY"),
            temperature=temperature,
        )

    if provider == "groq":
        return openai.LLM(
            model=model,
            base_url=os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1"),
            api_key=os.getenv("GROQ_API_KEY"),
            temperature=temperature,
        )

    # Default: direct OpenAI
    return openai.LLM(model=model, temperature=temperature)


# ─── Entrypoint ───────────────────────────────────────────────────────────────

async def entrypoint(ctx: JobContext):
    # 1. Identify the agent — room name == agentId UUID (set by livekit.js)
    agent_id = ctx.room.name
    logger.info(f"Room joined: {agent_id} — fetching agent config…")

    # Required in livekit-agents v1.x before using the room
    await ctx.connect()

    # 2. Fetch dynamic config from PostgreSQL
    t0 = time.monotonic()
    agent_data = await get_agent_data(agent_id)
    logger.info(f"DB fetch took {time.monotonic() - t0:.2f}s")
    if not agent_data:
        logger.error(f"Agent '{agent_id}' not found in database. Disconnecting.")
        return

    # 3. Extract language code (e.g. "en-US" → "en")
    language = agent_data.get("language", "en-US")
    lang_short = language.split("-")[0] if language else "en"

    # 4. Build pipeline components from DB config
    logger.info(f"TTS config from DB: {agent_data['tts']}")
    stt = _build_stt(agent_data["stt"], language=lang_short)
    tts = _build_tts(agent_data["tts"])
    llm = _build_llm(agent_data["llm"])

    stt_provider = agent_data["stt"].get("provider", "deepgram")
    tts_provider = agent_data["tts"].get("provider", "cartesia")
    llm_provider = agent_data["llm"].get("provider", "openrouter")
    logger.info(
        f"Starting agent '{agent_data['name']}' — "
        f"STT={stt_provider}, TTS={tts_provider}, LLM={llm_provider} ({agent_data['llm'].get('model','')})"
    )

    # 5. Assemble the voice pipeline
    #    turn_handling.interruption.enabled=False disables LiveKit Cloud's
    #    Adaptive Interruption (requires cloud API key we don't have).
    #    VAD-based interruption via silero still works.
    session = AgentSession(
        stt=stt,
        llm=llm,
        tts=tts,
        vad=_vad,
        turn_handling={
            "interruption": {"enabled": False},
        },
    )

    await session.start(
        room=ctx.room,
        agent=Agent(instructions=agent_data["prompt"]),
        room_input_options=RoomInputOptions(),
    )

    # 6. Optional welcome message (from configuration.welcome in DB)
    welcome = agent_data.get("welcome", {})
    who_speaks_first = welcome.get("whoSpeaksFirst", "human")

    if who_speaks_first == "agent":
        msg_type = welcome.get("messageType", "set")
        if msg_type == "set":
            # Prefer 'text', then 'agentText', then 'humanSetText' for compatibility
            fixed_text = (
                welcome.get("text") or 
                welcome.get("agentText") or 
                welcome.get("humanSetText")
            )
            if fixed_text:
                clean_text = _sanitize_for_tts(fixed_text)
                logger.info(f"Saying welcome: {clean_text!r}")
                await session.say(clean_text, allow_interruptions=True)
        elif msg_type == "ai":
            # Let the LLM generate the greeting
            await session.generate_reply(
                user_input="Please greet the user warmly and briefly."
            )

    logger.info("Agent ready — listening...")


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
