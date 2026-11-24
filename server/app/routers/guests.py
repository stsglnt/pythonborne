"""Guests: a game played without signing in says "still here" now and then, so the owner's admin panel can
show that someone played as a guest and when. No sign-in, no personal data: only a random browser id and times."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_session
from ..models import GuestVisit
from ..schemas import GuestPing

router = APIRouter(prefix="/v1", tags=["guests"])

KEEP = timedelta(days=90)        # guests not seen for this long are forgotten
REFRESH = timedelta(minutes=5)   # last_seen is written at most this often per guest
MAX_ROWS = 20_000                # a flood of made-up ids can't grow the table forever


def _aware(t: datetime | None) -> datetime | None:
    return t.replace(tzinfo=timezone.utc) if t is not None and t.tzinfo is None else t


@router.post("/guests/ping", status_code=204)
async def ping(body: GuestPing, session: AsyncSession = Depends(get_session)) -> None:
    now = datetime.now(timezone.utc)
    row = await session.get(GuestVisit, body.id)
    if row is None:
        count = (await session.execute(select(func.count()).select_from(GuestVisit))).scalar() or 0
        if count >= MAX_ROWS:
            oldest = select(GuestVisit.id).order_by(GuestVisit.last_seen).limit(count - MAX_ROWS + 1)
            await session.execute(delete(GuestVisit).where(GuestVisit.id.in_(oldest.scalar_subquery())).execution_options(synchronize_session=False))
        session.add(GuestVisit(id=body.id, first_seen=now, last_seen=now))
        await session.execute(delete(GuestVisit).where(GuestVisit.last_seen < now - KEEP).execution_options(synchronize_session=False))
    elif (seen := _aware(row.last_seen)) is None or now - seen > REFRESH:
        row.last_seen = now
    else:
        return None
    await session.commit()
    return None
