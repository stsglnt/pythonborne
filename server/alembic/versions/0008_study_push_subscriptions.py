"""study.push_subscriptions: browsers that asked for Study Quest review reminders

Written by the /tracker page straight through Supabase (RLS: a user sees and changes only their own rows).
Read by the server's reminder job (app/routers/reminders.py), which connects as the owner.
Postgres only; skipped on SQLite.

Revision ID: 0008
Revises: 0007
"""
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None

UPGRADE_SQL = [
    """
    CREATE TABLE study.push_subscriptions (
        user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
        endpoint text NOT NULL CHECK (endpoint LIKE 'https://%' AND length(endpoint) < 1000),
        p256dh text NOT NULL CHECK (length(p256dh) < 200),
        auth text NOT NULL CHECK (length(auth) < 100),
        tz text NOT NULL DEFAULT 'UTC' CHECK (length(tz) < 64),
        remind_hour smallint NOT NULL DEFAULT 9 CHECK (remind_hour BETWEEN 0 AND 23),
        last_sent_on date,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, endpoint)
    )
    """,
    "ALTER TABLE study.push_subscriptions ENABLE ROW LEVEL SECURITY",
    "REVOKE ALL ON study.push_subscriptions FROM PUBLIC",
    "REVOKE ALL ON study.push_subscriptions FROM anon",
    "REVOKE ALL ON study.push_subscriptions FROM authenticated",
    "GRANT SELECT, INSERT, UPDATE, DELETE ON study.push_subscriptions TO authenticated",
    "CREATE POLICY push_select_own ON study.push_subscriptions FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id)",
    "CREATE POLICY push_insert_own ON study.push_subscriptions FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id)",
    "CREATE POLICY push_update_own ON study.push_subscriptions FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id)",
    "CREATE POLICY push_delete_own ON study.push_subscriptions FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id)",
]


def upgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    for sql in UPGRADE_SQL:
        op.execute(sql)


def downgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    op.execute("DROP TABLE IF EXISTS study.push_subscriptions")
