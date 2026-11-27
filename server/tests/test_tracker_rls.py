"""Row-level security of study.tracker_progress (migrations 0006-0008), checked against a real Postgres.

Skipped unless TRACKER_PG_URL points at a Postgres you may create databases on, e.g.
    TRACKER_PG_URL=postgresql://localhost/postgres python -m pytest -q tests/test_tracker_rls.py
It makes a throwaway database with a tiny stand-in for Supabase (the anon / authenticated roles, auth.users and
auth.uid() reading the request's JWT claims, as Supabase does), runs the migration's SQL, then acts as two users.
"""
import json
import os
import uuid

import asyncpg
import pytest

URL = os.environ.get("TRACKER_PG_URL")
pytestmark = pytest.mark.skipif(not URL, reason="set TRACKER_PG_URL to run the tracker RLS test against Postgres")

DB = "pb_tracker_rls_test"
A, B = str(uuid.uuid4()), str(uuid.uuid4())

SUPABASE_STANDIN = [
    "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$",
    "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$",
    "CREATE SCHEMA auth",
    "CREATE TABLE auth.users (id uuid PRIMARY KEY)",
    """CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
       $$ SELECT nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$""",
    "GRANT USAGE ON SCHEMA auth TO anon, authenticated",
    "GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated",
    "GRANT USAGE ON SCHEMA public TO anon, authenticated",
    # Supabase's default: new public tables are granted to the API roles; the migration must take that back
    "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated",
]


async def _as(conn, role: str, sub: str | None):
    await conn.execute(f"SET ROLE {role}")
    await conn.execute("SELECT set_config('request.jwt.claims', $1, false)", json.dumps({"sub": sub} if sub else {}))


@pytest.fixture
async def conns():
    # alembic/versions is not a package, so load the migration file by path
    import importlib.util
    path = os.path.join(os.path.dirname(__file__), "..", "alembic", "versions", "0006_tracker_progress.py")
    sql = []
    for name in ("0006_tracker_progress", "0007_tracker_own_schema", "0008_study_push_subscriptions"):
        spec = importlib.util.spec_from_file_location(name, path.replace("0006_tracker_progress", name))
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        sql += m.UPGRADE_SQL

    admin = await asyncpg.connect(URL)
    await admin.execute(f"DROP DATABASE IF EXISTS {DB}")
    await admin.execute(f"CREATE DATABASE {DB}")
    base = URL.rsplit("/", 1)[0]
    owner = await asyncpg.connect(f"{base}/{DB}")
    for q in SUPABASE_STANDIN + sql:
        await owner.execute(q)
    await owner.execute("INSERT INTO auth.users VALUES ($1), ($2)", A, B)
    a = await asyncpg.connect(f"{base}/{DB}")
    b = await asyncpg.connect(f"{base}/{DB}")
    anon = await asyncpg.connect(f"{base}/{DB}")
    await _as(a, "authenticated", A)
    await _as(b, "authenticated", B)
    await _as(anon, "anon", None)
    yield owner, a, b, anon
    for c in (a, b, anon, owner):
        await c.close()
    await admin.execute(f"DROP DATABASE IF EXISTS {DB}")
    await admin.close()


async def test_each_user_sees_and_changes_only_their_own_rows(conns):
    owner, a, b, anon = conns
    # user_id defaults to the caller
    await a.execute("INSERT INTO study.tracker_progress (topic_id, studied_at) VALUES ('zen', now())")
    await b.execute("INSERT INTO study.tracker_progress (user_id, topic_id, studied_at) VALUES ($1, 'zen', now())", B)
    assert [str(r["user_id"]) for r in await a.fetch("SELECT user_id FROM study.tracker_progress")] == [A]
    assert [str(r["user_id"]) for r in await b.fetch("SELECT user_id FROM study.tracker_progress")] == [B]

    # A can't write a row for B
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await a.execute("INSERT INTO study.tracker_progress (user_id, topic_id) VALUES ($1, 'exceptions')", B)
    # A's update / delete of B's row touches nothing
    assert await a.execute("UPDATE study.tracker_progress SET refill = 1 WHERE user_id = $1", B) == "UPDATE 0"
    assert await a.execute("DELETE FROM study.tracker_progress WHERE user_id = $1", B) == "DELETE 0"
    # A can't hand their row to B
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await a.execute("UPDATE study.tracker_progress SET user_id = $1 WHERE topic_id = 'zen'", B)
    # upsert over B's key is refused too
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await a.execute("INSERT INTO study.tracker_progress (user_id, topic_id) VALUES ($1, 'zen') ON CONFLICT (user_id, topic_id) DO UPDATE SET refill = 1", B)

    rows = await owner.fetch("SELECT user_id, refill FROM study.tracker_progress ORDER BY user_id")
    assert len(rows) == 2 and all(r["refill"] is None for r in rows)

    # A can change and delete their own row
    assert await a.execute("UPDATE study.tracker_progress SET refill = 100 WHERE topic_id = 'zen'") == "UPDATE 1"
    assert await a.execute("DELETE FROM study.tracker_progress WHERE topic_id = 'zen'") == "DELETE 1"
    assert len(await b.fetch("SELECT 1 FROM study.tracker_progress")) == 1


async def test_signed_out_visitors_get_nothing(conns):
    owner, a, b, anon = conns
    await a.execute("INSERT INTO study.tracker_progress (topic_id) VALUES ('zen')")
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await anon.fetch("SELECT * FROM study.tracker_progress")
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await anon.execute("INSERT INTO study.tracker_progress (user_id, topic_id) VALUES ($1, 'x')", A)


async def test_push_subscriptions_are_private_too(conns):
    owner, a, b, anon = conns
    await a.execute("INSERT INTO study.push_subscriptions (endpoint, p256dh, auth, tz) VALUES ('https://push.example/a', 'k', 'x', 'Europe/Kyiv')")
    assert len(await a.fetch("SELECT 1 FROM study.push_subscriptions")) == 1
    assert len(await b.fetch("SELECT 1 FROM study.push_subscriptions")) == 0
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await b.execute("INSERT INTO study.push_subscriptions (user_id, endpoint, p256dh, auth) VALUES ($1, 'https://push.example/b', 'k', 'x')", A)
    assert await b.execute("DELETE FROM study.push_subscriptions") == "DELETE 0"
    with pytest.raises(asyncpg.InsufficientPrivilegeError):
        await anon.fetch("SELECT * FROM study.push_subscriptions")
    assert len(await owner.fetch("SELECT 1 FROM study.push_subscriptions")) == 1
