"""Database tables. Change them with an Alembic migration (alembic revision --autogenerate)."""
from datetime import datetime

from sqlalchemy import JSON, BigInteger, Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

JsonType = JSON().with_variant(JSONB(), "postgresql")


class Base(DeclarativeBase):
    pass


class Player(Base):
    """One row per signed-in person. `id` is the Supabase user id (the token's `sub`)."""

    __tablename__ = "players"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(320), default="")
    handle: Mapped[str] = mapped_column(String(32), default="")
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # last time the game talked to the server as this player (refreshed at most every few minutes)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class GuestVisit(Base):
    """Someone playing without signing in. `id` is a random id their browser made up and keeps (localStorage).
    No name, email or IP: only when that browser first and last played. Old rows are pruned."""

    __tablename__ = "guest_visits"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    first_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Save(Base):
    """The player's save. Phase 2 stores it whole; phase 3 splits server-owned fields into their own tables."""

    __tablename__ = "saves"
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), primary_key=True)
    data: Mapped[dict] = mapped_column(JsonType)
    client_updated_at: Mapped[int] = mapped_column(BigInteger, default=0)
    version: Mapped[int] = mapped_column(Integer, default=1)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class LeaderboardEntry(Base):
    """Opt-in: a row exists only while the player has the leaderboard switched on."""

    __tablename__ = "leaderboard"
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), primary_key=True)
    entry: Mapped[dict] = mapped_column(JsonType)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Event(Base):
    """Append-only log (answers, deaths, claims). Used later for the server-owned rules and for spotting cheaters."""

    __tablename__ = "events"
    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(40))
    data: Mapped[dict] = mapped_column(JsonType, default=dict)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class CoopReward(Base):
    """Embers a phantom earned in someone else's world, one row per correct answer.
    Written by the server during the session; the phantom's game claims them when it returns home."""

    __tablename__ = "coop_rewards"
    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), index=True)
    session_id: Mapped[str] = mapped_column(String(40))
    embers: Mapped[int] = mapped_column(Integer)
    event: Mapped[str] = mapped_column(String(80))
    claimed: Mapped[bool] = mapped_column(Boolean, default=False)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Echo(Base):
    """A short stretch of someone's walk (or a whole platformer run), replayed as a faint ghost in other players' worlds.
    Only positions and the walker's look are kept. Old ones are pruned on upload."""

    __tablename__ = "echoes"
    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), index=True)
    area: Mapped[str] = mapped_column(String(40), index=True)
    kind: Mapped[str] = mapped_column(String(8))
    data: Mapped[dict] = mapped_column(JsonType)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


# ---------- Languageborne (a separate game on its own site, sharing players and sign-in) ----------


class LbSave(Base):
    """A player's Languageborne save. Kept apart from `saves` so the two games can never overwrite each other."""

    __tablename__ = "lb_saves"
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), primary_key=True)
    data: Mapped[dict] = mapped_column(JsonType)
    client_updated_at: Mapped[int] = mapped_column(BigInteger, default=0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class LbStats(Base):
    """Languageborne counters, one row per player and language. Only the server changes them (from posted events)."""

    __tablename__ = "lb_stats"
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), primary_key=True)
    lang: Mapped[str] = mapped_column(String(8), primary_key=True)
    level: Mapped[str] = mapped_column(String(4), default="A1")
    words_learned: Mapped[int] = mapped_column(Integer, default=0)
    tests_passed: Mapped[int] = mapped_column(Integer, default=0)
    tests_failed: Mapped[int] = mapped_column(Integer, default=0)
    deaths: Mapped[int] = mapped_column(Integer, default=0)
    bosses_beaten: Mapped[int] = mapped_column(Integer, default=0)
    seconds_played: Mapped[int] = mapped_column(Integer, default=0)
    region: Mapped[str] = mapped_column(String(40), default="")
    first_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_seen: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class LbWord(Base):
    """A word a player has learned in Languageborne (so `words_learned` counts each word once)."""

    __tablename__ = "lb_words"
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), primary_key=True)
    lang: Mapped[str] = mapped_column(String(8), primary_key=True)
    word_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class LbBoss(Base):
    """A boss a player has beaten in Languageborne (counted once, however often it is beaten again)."""

    __tablename__ = "lb_bosses"
    player_id: Mapped[str] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), primary_key=True)
    lang: Mapped[str] = mapped_column(String(8), primary_key=True)
    boss_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
