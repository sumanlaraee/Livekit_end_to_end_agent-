from fastapi import APIRouter, HTTPException
from app.schemas.agent import AgentCreateRequest, AgentUpdateRequest
from app.core.database import get_pool

import json
import uuid

router = APIRouter(tags=["agents"])


@router.post("")
async def create_agent(request: AgentCreateRequest):
    pool = await get_pool()
    agent_id = str(uuid.uuid4())
    config_json = request.config.model_dump()
    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO agents (id, name, config)
            VALUES (, , )
            """,
            agent_id,
            request.config.name,
            json.dumps(config_json)
        )
    return {"agent_id": agent_id, "status": "created"}

@router.get("")
async def list_agents():
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch("SELECT id, name, created_at FROM agents ORDER BY created_at DESC")
    return [{"id": str(r["id"]), "name": r["name"], "created_at": str(r["created_at"])} for r in rows]

@router.get("/{agent_id}")
async def get_agent(agent_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow("SELECT * FROM agents WHERE id = ", agent_id)
    if not row:
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"id": str(row["id"]), "name": row["name"], "config": json.loads(row["config"]), "created_at": str(row["created_at"])}

@router.put("/{agent_id}")
async def update_agent(agent_id: str, request: AgentUpdateRequest):
    pool = await get_pool()
    config_json = request.config.model_dump()
    async with pool.acquire() as conn:
        result = await conn.execute(
            """
            UPDATE agents SET name = , config =  WHERE id = 
            """,
            request.config.name,
            json.dumps(config_json),
            agent_id
        )
    if result == "UPDATE 0":
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"agent_id": agent_id, "status": "updated"}

@router.delete("/{agent_id}")
async def delete_agent(agent_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        result = await conn.execute("DELETE FROM agents WHERE id = ", agent_id)
    if result == "DELETE 0":
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"agent_id": agent_id, "status": "deleted"}
