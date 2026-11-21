from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import current_player
from ..db import get_session
from ..models import LeaderboardEntry, Player
from ..schemas import LeaderboardIn, LeaderboardRow

router = APIRouter(prefix="/v1", tags=["leaderboard"])

# the fields the board shows; anything else a client sends is dropped
ALLOWED = {"handle", "startedAt", "lands", "furthest", "wyrm", "elderhorn", "golds", "level", "lastAt", "updatedAt", "duelWins", "duelPace", "duelAcc"}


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
    if isinstance(entry.get("handle"), str):
        entry["handle"] = entry["handle"][:24]
        player.handle = entry["handle"]
    if row is None:
        session.add(LeaderboardEntry(player_id=player.id, entry=entry))
    else:
        row.entry = entry
    await session.commit()
    return {"on": True}
