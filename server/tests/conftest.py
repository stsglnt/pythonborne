import os

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test.db"
os.environ["ADMIN_EMAILS"] = "owner@example.com"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.auth import Claims, get_claims
from app.db import engine
from app.main import app
from app.models import Base

USERS = {"alice": Claims(sub="u-alice", email="alice@example.com"), "owner": Claims(sub="u-owner", email="owner@example.com")}


@pytest_asyncio.fixture(autouse=True)
async def db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield


@pytest.fixture
def as_user():
    """as_user('alice') -> an HTTP client signed in as that user (token checks are stubbed)."""
    def make(name: str | None) -> AsyncClient:
        if name is None:
            app.dependency_overrides.pop(get_claims, None)
        else:
            app.dependency_overrides[get_claims] = lambda: USERS[name]
        return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
    yield make
    app.dependency_overrides.clear()
