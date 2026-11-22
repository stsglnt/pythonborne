"""Co-op: the WebSocket everything real-time goes through, and claiming the embers a phantom earned.

WebSocket /ws: the first message must be {"t": "auth", "token": "<Supabase access token>"}.
Message types are listed in docs/API.md (Co-op section)."""
import asyncio
import json
import time

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from fastapi import HTTPException
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Claims, current_player, verify_token
from ..config import get_settings
from ..coop.hub import Hub
from ..coop.store import DbStore
from ..db import SessionLocal, get_session
from ..models import CoopReward, Player
from ..schemas import CoopClaimOut

router = APIRouter(tags=["coop"])
hub = Hub(DbStore())
MAX_MSG = 40_000  # the enemy's picture travels with enc_start
RATE = 30  # messages per second, burst included


async def authenticate(token: str) -> Claims:
    settings = get_settings()
    if settings.dev_auth and token.startswith("dev:"):
        _, sub, email = (token.split(":", 2) + ["", ""])[:3]
        return Claims(sub=sub, email=email)
    # verify_token may fetch the signing keys over the network the first time
    return await asyncio.to_thread(verify_token, token, settings)


async def ensure_player(c: Claims) -> None:
    async with SessionLocal() as db:
        if await db.get(Player, c.sub) is None:
            db.add(Player(id=c.sub, email=c.email))
            await db.commit()


@router.websocket("/ws")
async def ws(socket: WebSocket) -> None:
    await socket.accept()
    try:
        first = json.loads(await asyncio.wait_for(socket.receive_text(), timeout=10))
        claims = await authenticate(str(first.get("token", ""))) if isinstance(first, dict) and first.get("t") == "auth" else None
    except (asyncio.TimeoutError, ValueError, HTTPException, WebSocketDisconnect):
        claims = None
    if claims is None:
        await socket.close(code=4401)
        return
    await ensure_player(claims)
    pid = claims.sub
    await hub.connect(pid, socket)
    allowance, last = float(RATE), time.monotonic()
    try:
        while True:
            raw = await socket.receive_text()
            now = time.monotonic()
            allowance = min(RATE, allowance + (now - last) * RATE)
            last = now
            if allowance < 1 or len(raw) > MAX_MSG:
                continue
            allowance -= 1
            try:
                msg = json.loads(raw)
            except ValueError:
                continue
            if isinstance(msg, dict):
                await hub.handle(pid, msg, socket)
    except WebSocketDisconnect:
        pass
    finally:
        await hub.disconnect(pid, socket)


@router.post("/v1/me/coop/claim", response_model=CoopClaimOut)
async def claim(player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> CoopClaimOut:
    """Embers earned as a phantom and not yet added to the save. Each row is handed out once."""
    # one statement: two claims at once (two tabs, a retry) can't both hand out the same rows
    got = (await session.execute(
        update(CoopReward).where(CoopReward.player_id == player.id, CoopReward.claimed.is_(False))
        .values(claimed=True).returning(CoopReward.embers)
    )).scalars().all()
    await session.commit()
    return CoopClaimOut(embers=sum(got), answers=len(got))
