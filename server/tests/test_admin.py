import pytest

from app.auth import Claims, get_claims
from app.main import app

pytestmark = pytest.mark.asyncio

OWNER = Claims(sub="u-stan", email="stsglnt@gmail.com", providers=("google",))


def as_claims(c: Claims):
    app.dependency_overrides[get_claims] = lambda: c


async def test_only_the_owner_signed_in_with_google_sees_players(as_user):
    async with as_user("alice") as c:
        await c.put("/v1/me/save", json={"state": {"embers": 1}, "updated_at": 1})
        assert (await c.get("/v1/admin/players")).status_code == 404
        assert (await c.get("/v1/me")).json()["is_owner"] is False
    # ADMIN_EMAILS does not open it either
    async with as_user("owner") as c:
        assert (await c.get("/v1/admin/players")).status_code == 404
    async with as_user(None) as c:
        assert (await c.get("/v1/admin/players")).status_code == 401
        # the right email but a password / magic-link sign-in (no verified Google identity): still no
        as_claims(Claims(sub="u-fake", email="stsglnt@gmail.com", providers=("email",)))
        assert (await c.get("/v1/admin/players")).status_code == 404
        as_claims(Claims(sub="u-fake2", email="STSGLNT@gmail.com.evil", providers=("google",)))
        assert (await c.get("/v1/admin/players")).status_code == 404
        as_claims(OWNER)
        assert (await c.get("/v1/me")).json()["is_owner"] is True
        rows = (await c.get("/v1/admin/players")).json()
    emails = [r["email"] for r in rows]
    assert "alice@example.com" in emails and "stsglnt@gmail.com" in emails
    alice = next(r for r in rows if r["email"] == "alice@example.com")
    assert alice["last_seen"] and alice["first_seen"] and alice["save_updated"]
    assert set(alice) == {"guest", "email", "handle", "first_seen", "last_seen", "save_updated"} and alice["guest"] is False


async def test_last_seen_is_recorded(as_user):
    from app.db import SessionLocal
    from app.models import Player
    async with as_user("alice") as c:
        await c.get("/v1/me")
    async with SessionLocal() as db:
        assert (await db.get(Player, "u-alice")).last_seen_at is not None


async def test_guests_show_up_as_guest_with_a_time(as_user):
    gid = "0b6f1c1e-5a7d-4c2e-9f3a-1d2e3f4a5b6c"
    async with as_user(None) as c:
        # no sign-in needed; only a random id is accepted
        assert (await c.post("/v1/guests/ping", json={"id": gid})).status_code == 204
        assert (await c.post("/v1/guests/ping", json={"id": gid})).status_code == 204  # same guest again: still one row
        assert (await c.post("/v1/guests/ping", json={"id": "stsglnt@gmail.com"})).status_code == 422
        assert (await c.post("/v1/guests/ping", json={"id": gid, "email": "x@y.z"})).status_code == 204  # extra fields ignored
        as_claims(OWNER)
        rows = (await c.get("/v1/admin/players")).json()
    guests = [r for r in rows if r["guest"]]
    assert len(guests) == 1 and guests[0]["email"] == "" and guests[0]["last_seen"] and guests[0]["first_seen"]
