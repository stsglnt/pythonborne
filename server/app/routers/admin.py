"""The owner's admin panel: who has played (signed in, or as a guest) and when they were last seen.
Only the owner (OWNER_EMAIL, signed in with Google, token verified against Supabase's keys) gets an answer;
everyone else gets a 404. Read only."""
from datetime import timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Claims, require_owner
from ..db import get_session
from ..models import GuestVisit, LbSave, LbStats, Player, Save
from ..schemas import AdminLbRow, AdminPlayerOut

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


@router.get("/lb", response_model=list[AdminLbRow])
async def languageborne(_: Claims = Depends(require_owner), session: AsyncSession = Depends(get_session)) -> list[AdminLbRow]:
    """Everyone who has played Languageborne: their stats per language, most recently seen first."""
    rows = (await session.execute(
        select(LbStats, Player.email, Player.last_seen_at, LbSave.updated_at)
        .join(Player, Player.id == LbStats.player_id)
        .outerjoin(LbSave, LbSave.player_id == LbStats.player_id)
        .order_by(LbStats.last_seen.desc())
    )).all()
    return [AdminLbRow(lang=s.lang, level=s.level, words_learned=s.words_learned, tests_passed=s.tests_passed,
                       tests_failed=s.tests_failed, deaths=s.deaths, bosses_beaten=s.bosses_beaten,
                       seconds_played=s.seconds_played, region=s.region, email=email, first_seen=s.first_seen,
                       last_seen=s.last_seen, last_sign_in=seen, save_updated=su)
            for s, email, seen, su in rows]
