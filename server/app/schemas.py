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
