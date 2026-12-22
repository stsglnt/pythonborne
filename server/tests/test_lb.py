"""Languageborne endpoints: own save, server-kept stats, owner-only admin view, Pythonborne save untouched."""
import pytest

from app.auth import Claims, get_claims
from app.main import app

pytestmark = pytest.mark.asyncio

OWNER = Claims(sub="u-stan", email="stsglnt@gmail.com", providers=("google",))


async def test_lb_save_is_separate_from_pythonborne_save(as_user):
    async with as_user("alice") as c:
        assert (await c.get("/v1/lb/me/save")).status_code == 404
        await c.put("/v1/me/save", json={"state": {"embers": 7}, "updated_at": 5})
        r = await c.put("/v1/lb/me/save", json={"state": {"map": "centralna", "slowa": 3}, "updated_at": 10})
        assert r.status_code == 200
        # older write is ignored
        await c.put("/v1/lb/me/save", json={"state": {"map": "old"}, "updated_at": 9})
        assert (await c.get("/v1/lb/me/save")).json() == {"state": {"map": "centralna", "slowa": 3}, "updated_at": 10}
        assert (await c.get("/v1/me/save")).json()["state"] == {"embers": 7}
        assert (await c.put("/v1/lb/me/save", json={"state": {"x": "a" * 600_000}, "updated_at": 11})).status_code == 413


async def test_events_build_stats_on_the_server(as_user):
    async with as_user("alice") as c:
        r = await c.post("/v1/lb/me/events", json={"lang": "pl", "level": "A1", "events": [
            {"kind": "test", "id": "greet-1", "ok": True},
            {"kind": "test", "id": "greet-2", "ok": False},
            {"kind": "word", "id": "dzien-dobry"}, {"kind": "word", "id": "dzien-dobry"}, {"kind": "word", "id": "bilet"},
            {"kind": "death", "id": "centralna"},
            {"kind": "boss", "id": "straznik-peronu"},
            {"kind": "region", "id": "centralna"},
            {"kind": "play", "seconds": 60},
        ]})
        assert r.status_code == 200
        s = r.json()
        assert (s["tests_passed"], s["tests_failed"], s["words_learned"], s["deaths"], s["bosses_beaten"]) == (1, 1, 2, 1, 1)
        assert s["region"] == "centralna" and s["seconds_played"] == 60
        # the same word and boss again don't count twice; play time can't run ahead of real time
        r = await c.post("/v1/lb/me/events", json={"events": [
            {"kind": "word", "id": "bilet"}, {"kind": "boss", "id": "straznik-peronu"}, {"kind": "play", "seconds": 3600}]})
        s = r.json()
        assert s["words_learned"] == 2 and s["bosses_beaten"] == 1
        assert 60 < s["seconds_played"] <= 60 + 31
        mine = (await c.get("/v1/lb/me/stats")).json()
        assert len(mine) == 1 and mine[0]["lang"] == "pl"


async def test_events_are_validated(as_user):
    async with as_user("alice") as c:
        assert (await c.post("/v1/lb/me/events", json={"events": [{"kind": "cheat"}]})).status_code == 422
        assert (await c.post("/v1/lb/me/events", json={"events": [{"kind": "word", "id": "Bad Id!"}]})).status_code == 422
        assert (await c.post("/v1/lb/me/events", json={"events": [{"kind": "death"}] * 51})).status_code == 422
        assert (await c.post("/v1/lb/me/events", json={"lang": "polish", "events": []})).status_code == 422
    async with as_user(None) as c:
        assert (await c.post("/v1/lb/me/events", json={"events": []})).status_code == 401


async def test_admin_lb_is_owner_only_and_lists_players(as_user):
    async with as_user("alice") as c:
        await c.post("/v1/lb/me/events", json={"events": [{"kind": "test", "id": "t1", "ok": True}]})
        await c.put("/v1/lb/me/save", json={"state": {}, "updated_at": 1})
        assert (await c.get("/v1/admin/lb")).status_code == 404
    async with as_user(None) as c:
        assert (await c.get("/v1/admin/lb")).status_code == 401
        app.dependency_overrides[get_claims] = lambda: OWNER
        rows = (await c.get("/v1/admin/lb")).json()
    assert len(rows) == 1
    row = rows[0]
    assert row["email"] == "alice@example.com" and row["tests_passed"] == 1
    assert row["last_seen"] and row["first_seen"] and row["last_sign_in"] and row["save_updated"]


async def test_languageborne_site_may_call_the_api(as_user):
    ask = {"Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization"}
    async with as_user(None) as c:
        ok = await c.options("/v1/me", headers={"Origin": "https://languageborne.pages.dev", **ask})
        no = await c.options("/v1/me", headers={"Origin": "https://elsewhere.example", **ask})
    assert ok.headers["access-control-allow-origin"] == "https://languageborne.pages.dev"
    assert "access-control-allow-origin" not in no.headers
