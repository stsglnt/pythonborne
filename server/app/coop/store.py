"""The Hub's two touches of the database: has a player reached a land, and crediting phantom embers."""
from ..db import SessionLocal
from ..models import CoopReward, Player, Save


class DbStore:
    async def reached(self, player_id: str, area: str) -> bool:
        if area == "python-core":
            return True
        async with SessionLocal() as db:
            save = await db.get(Save, player_id)
            if save is None:
                return False
            return bool((save.data or {}).get("visited", {}).get(area))

    async def credit(self, player_id: str, session_id: str, embers: int, event: str) -> None:
        async with SessionLocal() as db:
            if await db.get(Player, player_id) is None:
                return
            db.add(CoopReward(player_id=player_id, session_id=session_id, embers=embers, event=event[:80]))
            await db.commit()
