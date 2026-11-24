import pytest

pytestmark = pytest.mark.asyncio


def walk(area="python-core", n=20, x0=100, look=None):
    return {"area": area, "kind": "walk", "every": 200, "points": [[x0 + i * 4, 200] for i in range(n)], "look": look or {"skin": "pale"}}


async def test_echoes_need_sign_in(as_user):
    async with as_user(None) as c:
        assert (await c.get("/v1/echoes", params={"area": "python-core"})).status_code == 401
        assert (await c.post("/v1/me/echoes", json=walk())).status_code == 401


async def test_you_never_see_your_own_echo(as_user):
    async with as_user("alice") as c:
        r = await c.post("/v1/me/echoes", json=walk())
        assert r.status_code == 201 and isinstance(r.json()["id"], int)
        assert (await c.get("/v1/echoes", params={"area": "python-core"})).json() == []
    async with as_user("owner") as c:
        rows = (await c.get("/v1/echoes", params={"area": "python-core"})).json()
        assert len(rows) == 1 and rows[0]["every"] == 200 and rows[0]["points"][0] == [100, 200]
        assert rows[0]["look"] == {"skin": "pale"} and "player_id" not in rows[0]
        # other areas and the other kind stay empty
        assert (await c.get("/v1/echoes", params={"area": "ng-js"})).json() == []
        assert (await c.get("/v1/echoes", params={"area": "python-core", "kind": "run"})).json() == []


async def test_only_newest_few_kept_and_one_per_player(as_user):
    async with as_user("alice") as c:
        for i in range(7):
            await c.post("/v1/me/echoes", json=walk(x0=i))
        run = {**walk(area="city:eternal", n=50), "kind": "run", "every": 125}
        for _ in range(3):
            await c.post("/v1/me/echoes", json=run)
    from sqlalchemy import func, select
    from app.db import SessionLocal
    from app.models import Echo
    async with SessionLocal() as db:
        walks = (await db.execute(select(func.count()).select_from(Echo).where(Echo.kind == "walk"))).scalar()
        runs = (await db.execute(select(func.count()).select_from(Echo).where(Echo.kind == "run"))).scalar()
    assert walks == 4 and runs == 2
    async with as_user("owner") as c:
        got = (await c.get("/v1/echoes", params={"area": "python-core"})).json()
        assert len(got) == 2  # at most two per player in one fetch
        assert len((await c.get("/v1/echoes", params={"area": "city:eternal", "kind": "run"})).json()) == 2
        # walks this browser already replayed are skipped
        skip = ",".join(str(r["id"]) for r in got)
        rest = (await c.get("/v1/echoes", params={"area": "python-core", "skip": skip})).json()
        assert len(rest) == 2 and not {r["id"] for r in rest} & {r["id"] for r in got}
        skip += "," + ",".join(str(r["id"]) for r in rest)
        assert (await c.get("/v1/echoes", params={"area": "python-core", "skip": skip})).json() == []


async def test_bad_echoes_rejected_and_look_cleaned(as_user):
    async with as_user("alice") as c:
        assert (await c.post("/v1/me/echoes", json=walk(n=3))).status_code == 422  # too short
        assert (await c.post("/v1/me/echoes", json={**walk(), "area": "Bad Area!"})).status_code == 422
        assert (await c.post("/v1/me/echoes", json={**walk(), "points": [[1, 2, 3]] * 12})).status_code == 422
        assert (await c.post("/v1/me/echoes", json={**walk(), "points": [[-5, 2]] * 12})).status_code == 422
        await c.post("/v1/me/echoes", json=walk(look={"skin": "pale", "gear": ["cape", 5], "x": "y" * 99, "n": 3}))
    async with as_user("owner") as c:
        assert (await c.get("/v1/echoes", params={"area": "python-core"})).json()[0]["look"] == {"skin": "pale", "gear": ["cape"]}


async def test_same_email_on_another_account_is_still_you(as_user):
    from app.auth import Claims, get_claims
    from app.main import app
    async with as_user("alice") as c:
        await c.post("/v1/me/echoes", json=walk())
    app.dependency_overrides[get_claims] = lambda: Claims(sub="u-alice-2", email="alice@example.com")
    from httpx import ASGITransport, AsyncClient
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        assert (await c.get("/v1/echoes", params={"area": "python-core"})).json() == []
