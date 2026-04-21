from fastapi import APIRouter
from app.api.v1.endpoints import agents, livekit


api_router = APIRouter()
api_router.include_router(agents.router, prefix="/agents")
api_router.include_router(livekit.router, prefix="/livekit")


