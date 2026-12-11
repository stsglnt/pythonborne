import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import current_player
from ..db import get_session
from ..models import LeaderboardEntry, Player
from ..schemas import LeaderboardIn, LeaderboardRow

router = APIRouter(prefix="/v1", tags=["leaderboard"])

# the fields the board shows; anything else a client sends is dropped
ALLOWED = {"handle", "startedAt", "lands", "furthest", "wyrm", "elderhorn", "golds", "level", "lastAt", "updatedAt", "duelWins", "duelPace", "duelAcc"}
# each path (separate world) has its own board: the same fields, minus the handle, per path
PATHS = {"python", "angular", "llm", "forest", "sd"}
# the board is public and read whole; a real entry is well under 2 KB
MAX_ENTRY_BYTES = 16_000


def clean_paths(raw: object) -> dict:
    if not isinstance(raw, dict):
        return {}
    out = {}
    for path, e in raw.items():
        if path in PATHS and isinstance(e, dict):
            out[path] = {k: v for k, v in e.items() if k in ALLOWED and k != "handle"}
    return out


@router.get("/leaderboard", response_model=list[LeaderboardRow])
async def board(session: AsyncSession = Depends(get_session)) -> list[LeaderboardRow]:
    rows = (await session.execute(select(LeaderboardEntry).limit(500))).scalars().all()
    return [LeaderboardRow(id=r.player_id, entry=r.entry) for r in rows]


@router.put("/me/leaderboard")
async def set_entry(body: LeaderboardIn, player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> dict:
    row = await session.get(LeaderboardEntry, player.id)
    if not body.on:
        if row is not None:
            await session.delete(row)
            await session.commit()
        return {"on": False}
    entry = {k: v for k, v in (body.entry or {}).items() if k in ALLOWED}
    paths = clean_paths((body.entry or {}).get("paths"))
    if paths:
        entry["paths"] = paths
    if isinstance(entry.get("handle"), str):
        entry["handle"] = entry["handle"][:24]
        player.handle = entry["handle"]
    try:
        size = len(json.dumps(entry, allow_nan=False))
    except ValueError:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "entry has NaN or Infinity") from None
    if size > MAX_ENTRY_BYTES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "entry too large")
    if row is None:
        session.add(LeaderboardEntry(player_id=player.id, entry=entry))
    else:
        row.entry = entry
    await session.commit()
    return {"on": True}
