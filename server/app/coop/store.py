"""The Hub's two touches of the database: has a player reached a land, and crediting phantom embers."""
from ..db import SessionLocal
from ..models import CoopReward, Event, Player, Save


FIRST_AREAS = {"python-core", "js-core", "ai-rain", "hw-hollow"}  # each path's first land is open to everyone


class DbStore:
    async def reached(self, player_id: str, area: str) -> bool:
        if area in FIRST_AREAS:
            return True
        async with SessionLocal() as db:
            save = await db.get(Save, player_id)
            if save is None:
                return False
            data = save.data or {}
            if data.get("visited", {}).get(area):
                return True
            # lands of a path the player is not walking right now are kept in a dormant save
            return any((p or {}).get("visited", {}).get(area) for p in (data.get("paths") or {}).values())

    async def credit(self, player_id: str, session_id: str, embers: int, event: str) -> None:
        async with SessionLocal() as db:
            if await db.get(Player, player_id) is None:
                return
            db.add(CoopReward(player_id=player_id, session_id=session_id, embers=embers, event=event[:80]))
            await db.commit()

    async def report(self, reporter: str, reported: str, session_id: str, reason: str, log: list[dict]) -> None:
        async with SessionLocal() as db:
            if await db.get(Player, reporter) is None:
                return
            db.add(Event(player_id=reporter, kind="coop-report",
                         data={"reported": reported, "session": session_id, "reason": reason, "chat": log[-20:]}))
            await db.commit()
