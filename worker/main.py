# Load .env FIRST so livekit-agents CLI picks up LIVEKIT_URL before connecting
import os                       # loding os to use env 
import re                       # for text_patterns reg exp 
import time                     # for measuring time and sleep
import asyncio                  # for async programming(code that can pause and wait without freezing).
import uuid as _uuid            # for generating unique call log IDs
import json                     # for reading & writing json data 
from dotenv import load_dotenv  # for loading environment variables from .env file
load_dotenv(override=True)      # if a secret is already set, replace it with the one from the file.

import logging                  #loads tools for printing log messages (info, warnings, errors).
from livekit.agents import (    #imports specific tools from LiveKit’s agent library:
    Agent,
    AgentSession,
    JobContext,
    RoomInputOptions,
    WorkerOptions,
    cli,
)

# Agent – a class for creating a custom AI agent.

# AgentSession – manages the voice conversation (listening, speaking).

# JobContext – contains information about the current call job.

# RoomInputOptions – settings for how the agent listens.

# WorkerOptions – settings for the worker process.

# cli – command‑line interface helper to run the worker.



# Plugins are software components that add specific features and extended functionality to existing programs (browsers, CMS, DAWs) without altering the core code.









from livekit import agents     #imports the main agents package.
from livekit.plugins import openai, silero, deepgram, cartesia
from livekit.api import (
    LiveKitAPI,
    RoomCompositeEgressRequest,
    EncodedFileOutput,
    EncodedFileType,
)
from db_utils import get_agent_data, create_call_log, append_call_log_transcript, finalize_call_log
import httpx


# imports ready‑made plugins for:

# openai – for LLM (chat) or STT/TTS.

# silero – for voice activity detection (VAD).

# deepgram – for speech‑to‑text (STT).

# cartesia – for text‑to‑speech (TTS).

# from db_utils import ... – imports custom database functions:

# get_agent_data – fetches agent personality from PostgreSQL.

# create_call_log – creates a new log entry when a call starts.

# append_call_log_transcript – adds one line of transcript (human or agent).

# update_call_log_sentiment – updates the sentiment (Positive/Neutral/Negative) after the call.

# import httpx – loads a library for making HTTP requests (used for sentiment analysis).


# Import your custom local plugins (flat package — no sub-modules)
from local_livekit_plugins import FasterWhisperSTT, PiperTTS

# Imports custom plugins you wrote yourself (for local STT and TTS, in case you don’t want to use cloud services).

logging.basicConfig(level=logging.INFO)
# sets up logging to show messages of level INFO and above (INFO, WARNING, ERROR).

logger = logging.getLogger(__name__)
# creates a logger with the name of this file, so log messages show where they came from.

# Load VAD at module level to avoid blocking the event loop during room join
_vad = silero.VAD.load()



# ─── Plugin Factories ─────────────────────────────────────────────────────────

# Plugin factories – building STT, TTS, LLM from database config


def _build_stt(stt_cfg: dict, language: str = "en"):     #defines a helper function that creates an STT engine based on configuration.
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


# stt_cfg – a dictionary with settings like provider and model.

# provider = stt_cfg.get("provider", "deepgram") – reads which STT provider to use; if missing, default to "deepgram".

# If provider is "local", return your custom FasterWhisperSTT.

# If provider is "deepgram", return Deepgram’s STT plugin with the specified model and language.

# Otherwise, return OpenAI’s STT (Whisper).

CARTESIA_VALID_MODELS = {"sonic-3", "sonic-2"}      #A set of valid model names for Cartesia TTS.




# text ko speech me convert krne se pehle usme se stage directions (jo parentheses me hote hain) aur formatting (like asterisks for emphasis) ko remove krne ke liye ek helper function.

def _sanitize_for_tts(text: str) -> str:
    """Remove stage directions and formatting that TTS can't speak."""
    text = re.sub(r'\(.*?\)', '', text)
    text = text.replace('*', '')
    text = text.strip().strip('"')
    text = re.sub(r'\n{2,}', ' ', text)
    text = re.sub(r' {2,}', ' ', text)
    return text.strip()


def _build_tts(tts_cfg: dict):
    provider = tts_cfg.get("provider", "cartesia")

    if provider == "local":
        return PiperTTS(model_path=tts_cfg.get("model", "models/en_US-lessac-medium.onnx"))

    if provider == "cartesia":
        kwargs = {}
        model = tts_cfg.get("model", "sonic-3")
        if model not in CARTESIA_VALID_MODELS:
            logger.warning(f"Cartesia model '{model}' may be deprecated, falling back to 'sonic-3'")
            model = "sonic-3"
        kwargs["model"] = model

        voice_id = tts_cfg.get("voice_id")
        if voice_id:
            kwargs["voice"] = voice_id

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

#“Build the AI brain that decides what the agent says.”
def _build_llm(llm_cfg: dict):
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

def _format_duration(seconds: float) -> str:
    s = int(seconds)
    return f"{s // 60}m {s % 60}s"


async def _analyze_call(transcript: str, llm_cfg: dict, system_prompt: str = "") -> tuple[str, str]:
    """
    Analyze the transcript to determine caller sentiment and call outcome in one LLM call.
    Returns: (sentiment, outcome)
      sentiment: 'Positive' | 'Neutral' | 'Negative'
      outcome:   'Booked' | 'Lead' | 'FAQ' | 'Transferred' | 'Unknown'
    """
    if not transcript or len(transcript.strip()) < 20:
        logger.warning("Transcript too short for analysis, returning defaults")
        return "Neutral", "Unknown"

    prompt = (
        "You are a call center quality analyst. Analyze the following voice call transcript.\n\n"
        "AGENT CONTEXT (what this agent is designed to do):\n"
        f"{system_prompt[:500] if system_prompt else 'General assistant'}\n\n"
        "CLASSIFICATION RULES:\n\n"
        "Sentiment — judge the CALLER (Human lines) only:\n"
        "- Positive: satisfied, happy, grateful, issue resolved, ends on good note\n"
        "- Negative: frustrated, upset, angry, dissatisfied, problem unresolved, escalates\n"
        "- Neutral: informational exchange, no strong emotion, ambiguous\n\n"
        "Outcome — what was achieved by the end of the call:\n"
        "- Booked: caller successfully scheduled/confirmed an appointment or service\n"
        "- Lead: caller expressed interest but did not commit (e.g. 'I'll think about it', 'send me info', 'call me back')\n"
        "- FAQ: purely informational — questions answered, no booking or lead signal\n"
        "- Transferred: call was handed off to a human agent or another department\n"
        "- Unknown: outcome cannot be determined from the transcript\n\n"
        "Respond with ONLY a JSON object, e.g. {\"sentiment\": \"Positive\", \"outcome\": \"Booked\"}. No explanation.\n\n"
        f"Transcript:\n{transcript}"
    )

    provider = llm_cfg.get("provider", "openrouter")

    if provider == "openrouter":
        url = "https://openrouter.ai/api/v1/chat/completions"
        api_key = os.getenv("OPENROUTER_API_KEY")
        model = "google/gemini-2.5-flash"
    elif provider == "groq":
        url = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1") + "/chat/completions"
        api_key = os.getenv("GROQ_API_KEY")
        model = "llama-3.3-70b-versatile"
    else:
        url = "https://api.openai.com/v1/chat/completions"
        api_key = os.getenv("OPENAI_API_KEY")
        model = "gpt-4o-mini"

    if not api_key:
        logger.warning(f"No API key for call analysis (provider: {provider}), returning defaults")
        return "Neutral", "Unknown"

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                url,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0,
                    "response_format": {"type": "json_object"},
                    "max_tokens": 30,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            result = json.loads(content)

            sentiment = result.get("sentiment", "Neutral")
            outcome = result.get("outcome", "Unknown")

            if sentiment not in {"Positive", "Neutral", "Negative"}:
                logger.warning(f"Unexpected sentiment: {sentiment!r}, defaulting to Neutral")
                sentiment = "Neutral"
            if outcome not in {"Booked", "Lead", "FAQ", "Transferred", "Unknown"}:
                logger.warning(f"Unexpected outcome: {outcome!r}, defaulting to Unknown")
                outcome = "Unknown"

            logger.info(f"Call analysis — sentiment={sentiment}, outcome={outcome}")
            return sentiment, outcome
    except Exception as e:
        logger.error(f"Call analysis failed: {e}")
        return "Neutral", "Unknown"




class CreditAwareAgent(Agent):
    def __init__(self, ctx: JobContext, **kwargs):
        super().__init__(**kwargs)
        self._ctx = ctx

    async def llm_node(self, chat_ctx, tools, model_settings):
        try:
            async for chunk in super().llm_node(chat_ctx, tools, model_settings):
                yield chunk
        except Exception as e:
            err_str = str(e)
            if "402" in err_str or "credits" in err_str.lower():
                logger.error("LLM out of credits — notifying room")
                try:
                    await self._ctx.room.local_participant.publish_data(
                        json.dumps({
                            "type": "agent_error",
                            "code": "llm_out_of_credits",
                            "message": "The AI model ran out of credits. Please update the LLM settings and reconnect."
                        }).encode(),
                        reliable=True,
                    )
                except Exception:
                    pass
                asyncio.create_task(_delayed_disconnect(self._ctx))
            raise


async def _delayed_disconnect(ctx: JobContext) -> None:
    await asyncio.sleep(1.0)
    await ctx.room.disconnect()


# ─── Entrypoint ───────────────────────────────────────────────────────────────

async def entrypoint(ctx: JobContext):
    # 1. Identify the agent — room name == agentId-timestamp (unique for each session)
    # Use rsplit because UUIDs contain hyphens
    agent_id = ctx.room.name.rsplit("-", 1)[0]
    logger.info(f"Room joined: {agent_id} — fetching agent config…")

    # Required in livekit-agents v1.x before using the room
    await ctx.connect()

    # 2. Fetch dynamic config from PostgreSQL with retries
    agent_data = None
    max_attempts = 3
    retry_delay = 1  # seconds

    for attempt in range(1, max_attempts + 1):
        t0 = time.monotonic()
        try:
            agent_data = await get_agent_data(agent_id)
        except asyncio.CancelledError:
            logger.info("Job cancelled during DB retry — subprocess shutting down")
            return
        except Exception as e:
            logger.error(f"Unexpected error in get_agent_data: {e}")
            agent_data = None

        logger.info(f"DB fetch attempt {attempt} took {time.monotonic() - t0:.2f}s")

        if agent_data:
            break

        if attempt < max_attempts:
            logger.warning(
                f"Agent '{agent_id}' not found (attempt {attempt}/{max_attempts}). "
                f"Retrying in {retry_delay}s"
            )
            try:
                await asyncio.sleep(retry_delay)
            except asyncio.CancelledError:
                logger.info("Sleep cancelled — subprocess shutting down")
                return

    if not agent_data:
        logger.error(
            f"Agent '{agent_id}' not found after {max_attempts} attempts. "
            "Make sure the agent is saved in the database. Disconnecting."
        )
        return

    # 3. Extract language code (e.g. "en-US" → "en")
    language = agent_data.get("language", "en-US")
    lang_short = language.split("-")[0] if language else "en"

    # 4. Build pipeline components from DB config
    logger.info(f"TTS config from DB: {agent_data['tts']}")
    stt = _build_stt(agent_data["stt"], language=lang_short)
    tts = _build_tts(agent_data["tts"])
    llm = _build_llm(agent_data["llm"])

    room_name = ctx.room.name
    call_log_id = await create_call_log(
        agent_id=agent_id,
        room_name=room_name,
        caller=None,
        agent_name=agent_data.get("name"),
        direction="Inbound",
        duration="0m 0s",
        outcome="Unknown",
        sentiment="Neutral",
    )
    call_start_time = time.monotonic()

    # Start egress recording
    _lk_url = os.getenv("LIVEKIT_URL", "").replace("wss://", "https://").replace("ws://", "http://")
    _lk_api = LiveKitAPI(
        url=_lk_url,
        api_key=os.getenv("LIVEKIT_API_KEY"),
        api_secret=os.getenv("LIVEKIT_API_SECRET"),
    )
    egress_id = None
    try:
        egress_info = await _lk_api.egress.start_room_composite_egress(
            RoomCompositeEgressRequest(
                room_name=room_name,
                audio_only=True,
                file=EncodedFileOutput(
                    file_type=EncodedFileType.OGG,
                    filepath=f"/recordings/{room_name}.ogg",
                ),
            )
        )
        egress_id = egress_info.egress_id
        logger.info(f"Egress recording started: {egress_id} → /recordings/{room_name}.ogg")
    except Exception as e:
        logger.warning(f"Could not start egress recording (is livekit-egress running?): {e}")

    stt_provider = agent_data["stt"].get("provider", "deepgram")
    tts_provider = agent_data["tts"].get("provider", "cartesia")
    llm_provider = agent_data["llm"].get("provider", "openrouter")
    logger.info(
        f"Starting agent '{agent_data['name']}' — "
        f"STT={stt_provider}, TTS={tts_provider}, LLM={llm_provider} ({agent_data['llm'].get('model','')})"
    )

    # Track transcript lines in memory for sentiment analysis at call end
    transcript_lines = []

    # 5. Assemble the voice pipeline
    session = AgentSession(
        stt=stt,
        llm=llm,
        tts=tts,
        vad=_vad,
        turn_handling={
            "interruption": {"enabled": True},
        },
    )

    # 6. Transcript capture via session events (livekit-agents 1.5.x official API)
    @session.on("user_input_transcribed")
    def on_user_input(event):
        if event.is_final and event.transcript and event.transcript.strip():
            line = f"Human: {event.transcript.strip()}"
            transcript_lines.append(line)
            asyncio.create_task(
                append_call_log_transcript(call_log_id, line)
            )

    @session.on("conversation_item_added")
    def on_item_added(event):
        item = event.item
        # item.role == "assistant" for agent turns; text_content joins all text parts
        if getattr(item, "role", None) == "assistant":
            text = getattr(item, "text_content", None)
            if text and text.strip():
                line = f"Agent: {text.strip()}"
                transcript_lines.append(line)
                asyncio.create_task(
                    append_call_log_transcript(call_log_id, line)
                )

    @ctx.room.on("participant_disconnected")
    def on_participant_disconnected(participant):
        if not ctx.room.remote_participants:
            logger.info("All participants left. Finalizing call...")
            asyncio.create_task(_finalize_call())

    async def _finalize_call():
        await asyncio.sleep(2.0)

        # RoomComposite egress stops automatically when the room ends (ctx.room.disconnect below).
        # Calling stop_egress explicitly races with that auto-stop and aborts the file write.
        try:
            await _lk_api.aclose()
        except Exception:
            pass

        duration = _format_duration(time.monotonic() - call_start_time)
        full_transcript = "\n".join(transcript_lines)
        human_turns = [l for l in transcript_lines if l.startswith("Human:")]

        if not human_turns:
            sentiment, outcome = "Neutral", "Missed"
            logger.info("No human turns detected — outcome: Missed")
        else:
            logger.info(f"Analyzing {len(transcript_lines)} transcript lines...")
            sentiment, outcome = await _analyze_call(
                full_transcript, agent_data["llm"], agent_data.get("prompt", "")
            )

        await finalize_call_log(call_log_id, sentiment, outcome, duration)
        logger.info(f"Call finalized — sentiment={sentiment}, outcome={outcome}, duration={duration}")
        await ctx.room.disconnect()

    await session.start(
        room=ctx.room,
        agent=CreditAwareAgent(ctx=ctx, instructions=agent_data["prompt"]),
        room_input_options=RoomInputOptions(),
    )

    # 7. Optional welcome message (from configuration.welcome in DB)
    welcome = agent_data.get("welcome", {})
    who_speaks_first = welcome.get("whoSpeaksFirst", "human")

    if who_speaks_first == "agent":
        msg_type = welcome.get("messageType", "set")
        if msg_type == "set":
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
            await session.generate_reply(
                user_input="Please greet the user warmly and briefly."
            )

    logger.info("Agent ready — listening...")


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
