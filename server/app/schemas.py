from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class PlayerOut(BaseModel):
    id: str
    email: str
    handle: str
    is_admin: bool


class MeOut(BaseModel):
    player: PlayerOut
    has_save: bool
    # true only for the admin panel's owner (the server checks again on every admin call)
    is_owner: bool = False


class GuestPing(BaseModel):
    # a random id the guest's browser made up (a UUID); nothing else is sent
    id: str = Field(pattern=r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


class AdminPlayerOut(BaseModel):
    # true for someone who played without signing in (email and handle are then empty)
    guest: bool = False
    email: str
    handle: str
    first_seen: datetime | None
    last_seen: datetime | None
    save_updated: datetime | None


class SaveIn(BaseModel):
    # the whole save for now (phase 2); phase 3 accepts only the client-owned fields
    state: dict[str, Any]
    updated_at: int = Field(ge=0, le=2**63 - 1)  # stored as BIGINT


class SaveOut(BaseModel):
    state: dict[str, Any]
    updated_at: int


class LeaderboardIn(BaseModel):
    on: bool
    entry: dict[str, Any] | None = None


class LeaderboardRow(BaseModel):
    id: str
    entry: dict[str, Any]


class CoopClaimOut(BaseModel):
    embers: int
    answers: int


class EchoIn(BaseModel):
    """One recording. `points` are [x, y] pixel positions sampled at a fixed rate (`every` milliseconds)."""
    area: str = Field(pattern=r"^[a-z0-9][a-z0-9:-]{0,39}$")
    kind: str = Field(pattern=r"^(walk|run)$")
    every: int = Field(ge=50, le=1000)
    points: list[list[int]] = Field(min_length=10, max_length=8000)
    look: dict[str, Any] = Field(default_factory=dict)


class EchoOut(BaseModel):
    id: int
    kind: str
    every: int
    points: list[list[int]]
    look: dict[str, Any]
