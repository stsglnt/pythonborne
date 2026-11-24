"""Echoes: other players' footsteps. A signed-in player's game uploads short walks (and whole platformer runs);
other players' games fetch a few at random for the area they are in and replay them as faint ghosts.
Nothing here touches progress. Only positions and the walker's look are stored, never a name."""
import json
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import current_player
from ..db import get_session
from ..models import Echo, Player
from ..schemas import EchoIn, EchoOut

router = APIRouter(prefix="/v1", tags=["echoes"])

MAX_BYTES = 80_000
KEEP = {"walk": 4, "run": 2}  # newest recordings kept per player, per area
MAX_AGE = timedelta(days=30)
MAX_COORD = 20_000
LOOK_KEYS_MAX = 24
PER_PLAYER = 2  # recordings per other player in one fetch


def _clean_look(look: dict) -> dict:
    out: dict = {}
    for k, v in list(look.items())[:LOOK_KEYS_MAX]:
        if not isinstance(k, str) or len(k) > 24:
            continue
        if isinstance(v, str) and len(v) <= 40:
            out[k] = v
        elif isinstance(v, list) and k == "gear":
            out[k] = [g for g in v if isinstance(g, str) and len(g) <= 40][:12]
    return out


@router.post("/me/echoes", status_code=status.HTTP_201_CREATED)
async def add_echo(body: EchoIn, player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> dict:
    if any(len(p) != 2 or not all(0 <= c <= MAX_COORD for c in p) for p in body.points):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "bad points")
    data = {"every": body.every, "points": body.points, "look": _clean_look(body.look)}
    if len(json.dumps(data)) > MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "echo too large")
    echo = Echo(player_id=player.id, area=body.area, kind=body.kind, data=data)
    session.add(echo)
    await session.flush()
    new_id = echo.id
    # keep only the newest few per player and area, and forget anything old
    keep = (
        select(Echo.id).where(Echo.player_id == player.id, Echo.area == body.area, Echo.kind == body.kind)
        .order_by(Echo.id.desc()).limit(KEEP[body.kind])
    )
    # (no session sync: the new row stays loaded, and comparing its timestamp in Python trips over time zones)
    await session.execute(delete(Echo).where(
        Echo.player_id == player.id, Echo.area == body.area, Echo.kind == body.kind, Echo.id.not_in(keep.scalar_subquery())
    ).execution_options(synchronize_session=False))
    await session.execute(delete(Echo).where(Echo.at < datetime.now(timezone.utc) - MAX_AGE).execution_options(synchronize_session=False))
    await session.commit()
    return {"ok": True, "id": new_id}


@router.get("/echoes", response_model=list[EchoOut])
async def get_echoes(
    area: str = Query(pattern=r"^[a-z0-9][a-z0-9:-]{0,39}$"),
    kind: str = Query(default="walk", pattern=r"^(walk|run)$"),
    n: int = Query(default=6, ge=1, le=12),
    skip: str = Query(default="", max_length=4000, pattern=r"^[0-9,]*$"),
    player: Player = Depends(current_player),
    session: AsyncSession = Depends(get_session),
) -> list[EchoOut]:
    """A few random recordings of this area by other players (never your own), at most PER_PLAYER per player.
    `skip` lists recording ids this browser has already replayed, so the same walk is not shown twice."""
    seen_ids = {int(x) for x in skip.split(",") if x}
    # never your own: not this account, and not another account signed in with the same email
    mine = select(Player.id).where(Player.email == player.email) if player.email else select(Player.id).where(Player.id == player.id)
    q = select(Echo).where(Echo.area == area, Echo.kind == kind, Echo.player_id != player.id, Echo.player_id.not_in(mine))
    if seen_ids:
        q = q.where(Echo.id.not_in(seen_ids))
    rows = (await session.execute(q.order_by(func.random()).limit(n * 4))).scalars().all()
    per: dict[str, int] = {}
    out: list[EchoOut] = []
    for r in rows:
        if per.get(r.player_id, 0) >= PER_PLAYER:
            continue
        per[r.player_id] = per.get(r.player_id, 0) + 1
        d = r.data or {}
        out.append(EchoOut(id=r.id, kind=r.kind, every=int(d.get("every", 200)), points=d.get("points", []), look=d.get("look", {})))
        if len(out) >= n:
            break
    return out
