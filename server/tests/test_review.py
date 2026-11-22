"""Regression tests for bugs found in review."""
import asyncio
import time

import jwt
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.auth import verify_token
from app.config import Settings
from app.main import app

SECRET = "test-secret-at-least-32-bytes-long!!"


def _hs(payload: dict) -> str:
    return jwt.encode(payload, SECRET, algorithm="HS256")


def _settings() -> Settings:
    return Settings(supabase_jwt_secret=SECRET, supabase_url="https://x.supabase.co")


def test_token_without_sub_is_401_not_500():
    token = _hs({"aud": "authenticated", "exp": int(time.time()) + 60, "email": "a@x.io"})
    with pytest.raises(HTTPException) as e:
        verify_token(token, _settings())
    assert e.value.status_code == 401


def test_token_without_expiry_is_refused():
    token = _hs({"aud": "authenticated", "sub": "u1", "email": "a@x.io"})
    with pytest.raises(HTTPException) as e:
        verify_token(token, _settings())
    assert e.value.status_code == 401


def test_valid_hs_token_still_accepted():
    token = _hs({"aud": "authenticated", "sub": "u1", "email": "A@x.io", "exp": int(time.time()) + 60})
    c = verify_token(token, _settings())
    assert c.sub == "u1" and c.email == "a@x.io"


@pytest.mark.asyncio
async def test_save_timestamp_beyond_bigint_is_rejected_not_500(as_user):
    async with as_user("alice") as c:
        r = await c.put("/v1/me/save", json={"state": {"embers": 1}, "updated_at": 2**63})
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_save_with_nan_is_rejected_not_500(as_user):
    async with as_user("alice") as c:
        r = await c.put("/v1/me/save", content='{"state": {"embers": NaN}, "updated_at": 1}', headers={"Content-Type": "application/json"})
        assert r.status_code == 422
        assert (await c.get("/v1/me/save")).status_code == 404


@pytest.mark.asyncio
async def test_leaderboard_entry_with_nan_is_rejected(as_user):
    async with as_user("alice") as c:
        r = await c.put("/v1/me/leaderboard", content='{"on": true, "entry": {"handle": "A", "lands": NaN}}',
                        headers={"Content-Type": "application/json"})
        assert r.status_code == 422
    async with as_user(None) as c:
        r = await c.get("/v1/leaderboard")
    assert r.status_code == 200 and r.json() == []


@pytest.mark.asyncio
async def test_leaderboard_entry_size_is_capped(as_user):
    async with as_user("alice") as c:
        r = await c.put("/v1/me/leaderboard", json={"on": True, "entry": {"handle": "A", "lands": "x" * 100_000}})
        assert r.status_code == 422
        assert (await c.get("/v1/leaderboard")).json() == []

