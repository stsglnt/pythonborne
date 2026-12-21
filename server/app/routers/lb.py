"""Languageborne: a separate language-learning game on its own site. It shares players and Google sign-in with
Pythonborne but has its own save (`lb_saves`) and stats (`lb_stats`, `lb_words`, `lb_bosses`).

The game posts what happened (a test passed, a word learned, a death...) and the server keeps the counters,
so a client can never write totals directly. Play time is capped by the real time between posts."""
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import current_player
from ..db import get_session
from ..models import Event, LbBoss, LbSave, LbStats, LbWord, Player
from ..schemas import LbEventsIn, LbStatsOut, SaveIn, SaveOut

router = APIRouter(prefix="/v1/lb", tags=["languageborne"])
MAX_SAVE_BYTES = 512_000
PLAY_SLACK = 30          # seconds of play allowed beyond the real time since the last post
FIRST_POST_MAX = 120     # play seconds the very first post may credit


def _aware(t: datetime | None) -> datetime | None:
    return t.replace(tzinfo=timezone.utc) if t is not None and t.tzinfo is None else t


def _out(s: LbStats) -> LbStatsOut:
    return LbStatsOut(lang=s.lang, level=s.level, words_learned=s.words_learned, tests_passed=s.tests_passed,
                      tests_failed=s.tests_failed, deaths=s.deaths, bosses_beaten=s.bosses_beaten,
                      seconds_played=s.seconds_played, region=s.region)


@router.get("/me/save", response_model=SaveOut)
async def get_save(player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> SaveOut:
    save = await session.get(LbSave, player.id)
    if save is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "no save yet")
    return SaveOut(state=save.data, updated_at=save.client_updated_at)


@router.put("/me/save", response_model=SaveOut)
async def put_save(body: SaveIn, player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> SaveOut:
    try:
        size = len(json.dumps(body.state, allow_nan=False))
    except ValueError:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "save has NaN or Infinity") from None
    if size > MAX_SAVE_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "save too large")
    save = await session.get(LbSave, player.id)
    if save is None:
        save = LbSave(player_id=player.id, data=body.state, client_updated_at=body.updated_at)
        session.add(save)
        session.add(Event(player_id=player.id, kind="lb.save-created", data={}))
    elif body.updated_at >= save.client_updated_at:
        # last writer wins by the client's clock, as for Pythonborne saves
        save.data, save.client_updated_at = body.state, body.updated_at
    await session.commit()
    return SaveOut(state=save.data, updated_at=save.client_updated_at)


@router.post("/me/events", response_model=LbStatsOut)
async def post_events(body: LbEventsIn, player: Player = Depends(current_player),
                      session: AsyncSession = Depends(get_session)) -> LbStatsOut:
    now = datetime.now(timezone.utc)
    stats = await session.get(LbStats, (player.id, body.lang))
    if stats is None:
        stats = LbStats(player_id=player.id, lang=body.lang, level=body.level, words_learned=0, tests_passed=0,
                        tests_failed=0, deaths=0, bosses_beaten=0, seconds_played=0, region="", first_seen=now, last_seen=now)
        session.add(stats)
        play_cap = FIRST_POST_MAX
    else:
        elapsed = (now - (_aware(stats.last_seen) or now)).total_seconds()
        play_cap = max(0, int(elapsed)) + PLAY_SLACK
    stats.level = body.level

    play = 0
    seen_words: set[str] = set()
    seen_bosses: set[str] = set()
    for e in body.events:
        if e.kind == "play":
            play += e.seconds or 0
        elif e.kind == "test" and e.id and e.ok is not None:
            if e.ok:
                stats.tests_passed += 1
            else:
                stats.tests_failed += 1
            session.add(Event(player_id=player.id, kind="lb.test", data={"lang": body.lang, "id": e.id, "ok": e.ok}))
        elif e.kind == "word" and e.id and e.id not in seen_words:
            seen_words.add(e.id)
            if await session.get(LbWord, (player.id, body.lang, e.id)) is None:
                session.add(LbWord(player_id=player.id, lang=body.lang, word_id=e.id, at=now))
                stats.words_learned += 1
        elif e.kind == "death":
            stats.deaths += 1
            session.add(Event(player_id=player.id, kind="lb.death", data={"lang": body.lang, "where": e.id or ""}))
        elif e.kind == "boss" and e.id and e.id not in seen_bosses:
            seen_bosses.add(e.id)
            if await session.get(LbBoss, (player.id, body.lang, e.id)) is None:
                session.add(LbBoss(player_id=player.id, lang=body.lang, boss_id=e.id, at=now))
                stats.bosses_beaten += 1
                session.add(Event(player_id=player.id, kind="lb.boss", data={"lang": body.lang, "id": e.id}))
        elif e.kind == "region" and e.id:
            stats.region = e.id[:40]
    stats.seconds_played += min(play, play_cap)
    stats.last_seen = now
    await session.commit()
    return _out(stats)


@router.get("/me/stats", response_model=list[LbStatsOut])
async def my_stats(player: Player = Depends(current_player), session: AsyncSession = Depends(get_session)) -> list[LbStatsOut]:
    rows = (await session.execute(select(LbStats).where(LbStats.player_id == player.id))).scalars().all()
    return [_out(s) for s in rows]
