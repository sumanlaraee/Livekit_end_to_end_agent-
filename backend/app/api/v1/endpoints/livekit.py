from fastapi import APIRouter, HTTPException
import os
import time
import uuid
from livekit import api

router = APIRouter(tags=["livekit"])

@router.post("/token")
async def get_token():
    api_key = os.getenv("LIVEKIT_API_KEY")
    api_secret = os.getenv("LIVEKIT_API_SECRET")
    ws_url = os.getenv("LIVEKIT_URL")

    if not api_key or not api_secret or not ws_url:
        raise HTTPException(
            status_code=503, 
            detail="LiveKit environment variables not configured"
        )

    try:
        room_name = f"arcian-demo-{int(time.time())}"
        participant_name = f"user-{uuid.uuid4().hex[:6]}"

        from datetime import timedelta
        token = api.AccessToken(api_key, api_secret) \
            .with_identity(participant_name) \
            .with_grants(api.VideoGrants(
                room_join=True,
                room=room_name,
                can_publish=True,
                can_subscribe=True,
            )) \
            .with_ttl(timedelta(seconds=600)) # 10 minutes


        return {
            "token": token.to_jwt(),
            "wsUrl": ws_url,
            "roomName": room_name
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating LiveKit token: {str(e)}"
        )
