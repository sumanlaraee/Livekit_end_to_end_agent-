from pydantic import BaseModel

class LLMConfig(BaseModel):
    provider: str = "groq"
    model: str = "llama3-70b-8192"
    temperature: float = 0.7

class STTConfig(BaseModel):
    provider: str = "deepgram"
    model: str = "nova-2"

class TTSConfig(BaseModel):
    provider: str = "elevenlabs"
    voice_id: str = ""
    speed: float = 1.0

class IdentityConfig(BaseModel):
    name: str = "Agent"
    system_prompt: str = ""
    language: str = "en-US"

class AgentConfig(BaseModel):
    name: str
    identity: IdentityConfig
    llm: LLMConfig = LLMConfig()
    stt: STTConfig = STTConfig()
    tts: TTSConfig = TTSConfig()
    tools: dict = {}
    guardrails: dict = {}
    knowledge_base: dict = {}

class AgentCreateRequest(BaseModel):
    config: AgentConfig

class AgentUpdateRequest(BaseModel):
    config: AgentConfig
