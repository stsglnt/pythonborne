"""tracker_progress: Study Quest tracker progress, one row per user and topic

The browser reads and writes this table directly through Supabase (the /tracker page), so unlike every other
table it has row-level security POLICIES: a signed-in user can see and change only rows where user_id is
their own Supabase user id. The anon role gets nothing. The FastAPI server does not use this table.
Postgres only (it needs Supabase's auth schema and roles); skipped on SQLite.

Revision ID: 0006
Revises: 0005
"""
from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None

# kept as constants so tests/test_tracker_rls.py runs exactly this SQL against a local Postgres
UPGRADE_SQL = [
    """
    CREATE TABLE tracker_progress (
        user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
        topic_id text NOT NULL CHECK (length(topic_id) BETWEEN 1 AND 64),
        studied_at timestamptz,
        reviewed_at timestamptz,
        half_life real,
        refill integer,
        reviews integer,
        last_score real,
        last_attempt_at timestamptz,
        attempts integer NOT NULL DEFAULT 0,
        due_at timestamptz,
        history jsonb NOT NULL DEFAULT '[]'::jsonb,
        questions jsonb NOT NULL DEFAULT '{}'::jsonb,
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, topic_id)
    )
    """,
    "CREATE INDEX tracker_progress_due ON tracker_progress (due_at) WHERE due_at IS NOT NULL",
    "ALTER TABLE tracker_progress ENABLE ROW LEVEL SECURITY",
    "REVOKE ALL ON tracker_progress FROM PUBLIC",
    "REVOKE ALL ON tracker_progress FROM anon",
    "REVOKE ALL ON tracker_progress FROM authenticated",
    "GRANT SELECT, INSERT, UPDATE, DELETE ON tracker_progress TO authenticated",
    "CREATE POLICY tracker_select_own ON tracker_progress FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id)",
    "CREATE POLICY tracker_insert_own ON tracker_progress FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id)",
    "CREATE POLICY tracker_update_own ON tracker_progress FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id)",
    "CREATE POLICY tracker_delete_own ON tracker_progress FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id)",
]


def upgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    for sql in UPGRADE_SQL:
        op.execute(sql)


def downgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    op.execute("DROP TABLE IF EXISTS tracker_progress")
