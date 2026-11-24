"""The owner's admin panel: who has played (signed in, or as a guest) and when they were last seen.
Only the owner (OWNER_EMAIL, signed in with Google, token verified against Supabase's keys) gets an answer;
everyone else gets a 404. Read only."""
from datetime import timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Claims, require_owner
from ..db import get_session
from ..models import GuestVisit, Player, Save
from ..schemas import AdminPlayerOut

router = APIRouter(prefix="/v1/admin", tags=["admin"])


@router.get("/players", response_model=list[AdminPlayerOut])
async def players(_: Claims = Depends(require_owner), session: AsyncSession = Depends(get_session)) -> list[AdminPlayerOut]:
    rows = (await session.execute(
        select(Player.email, Player.handle, Player.created_at, Player.last_seen_at, Save.updated_at)
        .outerjoin(Save, Save.player_id == Player.id)
    )).all()
    out = [AdminPlayerOut(email=e, handle=h, first_seen=c, last_seen=ls or su or c, save_updated=su) for e, h, c, ls, su in rows]
    # people who played without signing in: just "guest" and when
    guests = (await session.execute(select(GuestVisit.first_seen, GuestVisit.last_seen))).all()
    out += [AdminPlayerOut(guest=True, email="", handle="", first_seen=f, last_seen=ls, save_updated=None) for f, ls in guests]
    # most recently seen first
    def ts(p: AdminPlayerOut) -> float:
        t = p.last_seen
        return (t.replace(tzinfo=timezone.utc) if t.tzinfo is None else t).timestamp() if t else 0
    out.sort(key=ts, reverse=True)
    return out
