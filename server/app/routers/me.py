import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Claims, current_player, get_claims, is_owner
from ..config import Settings, get_settings
from ..db import get_session
from ..models import Event, Player, Save
from ..schemas import MeOut, PlayerOut, SaveIn, SaveOut

router = APIRouter(prefix="/v1/me", tags=["me"])
MAX_SAVE_BYTES = 512_000


@router.get("", response_model=MeOut)
async def me(player: Player = Depends(current_player), session: AsyncSession = Depends(get_session),
             claims: Claims = Depends(get_claims), settings: Settings = Depends(get_settings)) -> MeOut:
    has_save = await session.get(Save, player.id) is not None
    return MeOut(player=PlayerOut(id=player.id, email=player.email, handle=player.handle, is_admin=player.is_admin), has_save=has_save,
                 is_owner=is_owner(claims, settings))


@router.get("/save", response_model=SaveOut)
async def get_save(player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> SaveOut:
    save = await session.get(Save, player.id)
    if save is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "no save yet")
    return SaveOut(state=save.data, updated_at=save.client_updated_at)


@router.put("/save", response_model=SaveOut)
async def put_save(body: SaveIn, player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> SaveOut:
    try:
        size = len(json.dumps(body.state, allow_nan=False))
    except ValueError:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "save has NaN or Infinity") from None
    if size > MAX_SAVE_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "save too large")
    save = await session.get(Save, player.id)
    if save is None:
        save = Save(player_id=player.id, data=body.state, client_updated_at=body.updated_at)
        session.add(save)
        session.add(Event(player_id=player.id, kind="save-created", data={}))
    elif body.updated_at >= save.client_updated_at:
        # last writer wins, by the client's clock; an older tab can't overwrite newer progress
        save.data, save.client_updated_at = body.state, body.updated_at
    await session.commit()
    return SaveOut(state=save.data, updated_at=save.client_updated_at)
