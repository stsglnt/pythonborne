"""The owner's admin panel: who has played and when they were last signed in.
Only the owner (OWNER_EMAIL, signed in with Google, token verified against Supabase's keys) gets an answer;
everyone else gets a 404. Read only."""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Claims, require_owner
from ..db import get_session
from ..models import Player, Save
from ..schemas import AdminPlayerOut

router = APIRouter(prefix="/v1/admin", tags=["admin"])


@router.get("/players", response_model=list[AdminPlayerOut])
async def players(_: Claims = Depends(require_owner), session: AsyncSession = Depends(get_session)) -> list[AdminPlayerOut]:
    rows = (await session.execute(
        select(Player.email, Player.handle, Player.created_at, Player.last_seen_at, Save.updated_at)
        .outerjoin(Save, Save.player_id == Player.id)
    )).all()
    out = [AdminPlayerOut(email=e, handle=h, first_seen=c, last_seen=ls or su or c, save_updated=su) for e, h, c, ls, su in rows]
    # most recently seen first
    out.sort(key=lambda p: p.last_seen.timestamp() if p.last_seen else 0, reverse=True)
    return out
