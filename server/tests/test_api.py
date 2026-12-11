import pytest

pytestmark = pytest.mark.asyncio


async def test_health(as_user):
    async with as_user(None) as c:
        r = await c.get("/health")
    assert r.json() == {"ok": True}


async def test_requires_sign_in(as_user):
    async with as_user(None) as c:
        r = await c.get("/v1/me")
    assert r.status_code == 401


async def test_me_creates_player_and_flags_admins(as_user):
    async with as_user("alice") as c:
        me = (await c.get("/v1/me")).json()
    assert me["player"]["email"] == "alice@example.com" and me["player"]["is_admin"] is False and me["has_save"] is False
    async with as_user("owner") as c:
        assert (await c.get("/v1/me")).json()["player"]["is_admin"] is True


async def test_save_round_trip_and_stale_writes_ignored(as_user):
    async with as_user("alice") as c:
        assert (await c.get("/v1/me/save")).status_code == 404
        await c.put("/v1/me/save", json={"state": {"embers": 10}, "updated_at": 200})
        # an older tab writing later must not overwrite newer progress
        r = await c.put("/v1/me/save", json={"state": {"embers": 1}, "updated_at": 100})
        assert r.json() == {"state": {"embers": 10}, "updated_at": 200}
        assert (await c.get("/v1/me/save")).json()["state"] == {"embers": 10}
        assert (await c.get("/v1/me")).json()["has_save"] is True


async def test_saves_are_private(as_user):
    async with as_user("alice") as c:
        await c.put("/v1/me/save", json={"state": {"embers": 10}, "updated_at": 1})
    async with as_user("owner") as c:
        assert (await c.get("/v1/me/save")).status_code == 404


async def test_leaderboard_opt_in_filters_fields(as_user):
    async with as_user("alice") as c:
        await c.put("/v1/me/leaderboard", json={"on": True, "entry": {"handle": "Alice", "lands": 2, "evil": "x" * 10}})
        rows = (await c.get("/v1/leaderboard")).json()
        assert rows == [{"id": "u-alice", "entry": {"handle": "Alice", "lands": 2}}]
        await c.put("/v1/me/leaderboard", json={"on": False})
        assert (await c.get("/v1/leaderboard")).json() == []


async def test_leaderboard_keeps_one_board_per_path(as_user):
    async with as_user("alice") as c:
        entry = {"handle": "Alice", "lands": 1, "paths": {"python": {"lands": 1, "handle": "x"}, "angular": {"lands": 3, "evil": 1}, "llm": {"lands": 2}, "forest": {"lands": 4}, "sd": {"lands": 1}, "oracle": {"lands": 9}}}
        await c.put("/v1/me/leaderboard", json={"on": True, "entry": entry})
        rows = (await c.get("/v1/leaderboard")).json()
        assert rows[0]["entry"]["paths"] == {"python": {"lands": 1}, "angular": {"lands": 3}, "llm": {"lands": 2}, "forest": {"lands": 4}, "sd": {"lands": 1}}


async def test_coop_claim_hands_out_rewards_once(as_user):
    from app.coop.store import DbStore
    async with as_user("alice") as c:
        await c.get("/v1/me")  # creates the player
        await DbStore().credit("u-alice", "s1", 10, "quest:pc-zen:zen1")
        await DbStore().credit("u-alice", "s1", 20, "boss:pc-ouroboros:x")
        r = await c.post("/v1/me/coop/claim")
        assert r.json() == {"embers": 30, "answers": 2}
        assert (await c.post("/v1/me/coop/claim")).json() == {"embers": 0, "answers": 0}
