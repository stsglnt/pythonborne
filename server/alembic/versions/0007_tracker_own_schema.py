"""tracker_progress moves to its own schema, "study"

So Supabase's Data API only needs to expose the "study" schema (Settings → Data API → Exposed schemas) and the game's
own tables in "public" stay unreachable from the browser. The RLS policies and grants move with the table.
Postgres only; skipped on SQLite.

Revision ID: 0007
Revises: 0006
"""
from alembic import op

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None

UPGRADE_SQL = [
    "CREATE SCHEMA IF NOT EXISTS study",
    "REVOKE ALL ON SCHEMA study FROM PUBLIC",
    "GRANT USAGE ON SCHEMA study TO authenticated",
    "ALTER TABLE public.tracker_progress SET SCHEMA study",
]


def upgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    for sql in UPGRADE_SQL:
        op.execute(sql)


def downgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    op.execute("ALTER TABLE study.tracker_progress SET SCHEMA public")
    op.execute("DROP SCHEMA IF EXISTS study")
