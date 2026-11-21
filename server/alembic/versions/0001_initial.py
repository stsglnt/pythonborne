"""players, saves, leaderboard, events

Revision ID: 0001
Revises:
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

json_type = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")


def upgrade() -> None:
    op.create_table(
        "players",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("email", sa.String(320), nullable=False, server_default=""),
        sa.Column("handle", sa.String(32), nullable=False, server_default=""),
        sa.Column("is_admin", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        "saves",
        sa.Column("player_id", sa.String(64), sa.ForeignKey("players.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("data", json_type, nullable=False),
        sa.Column("client_updated_at", sa.BigInteger(), nullable=False, server_default="0"),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        "leaderboard",
        sa.Column("player_id", sa.String(64), sa.ForeignKey("players.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("entry", json_type, nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        "events",
        sa.Column("id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), primary_key=True, autoincrement=True),
        sa.Column("player_id", sa.String(64), sa.ForeignKey("players.id", ondelete="CASCADE"), nullable=False),
        sa.Column("kind", sa.String(40), nullable=False),
        sa.Column("data", json_type, nullable=False),
        sa.Column("at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_events_player_id", "events", ["player_id"])
    # The tables live in Supabase's public schema. Row Level Security on, with no policies, means
    # Supabase's own REST API (anon/publishable key) can't read or write them; only this server can.
    if op.get_bind().dialect.name == "postgresql":
        for t in ("players", "saves", "leaderboard", "events"):
            op.execute(f"ALTER TABLE {t} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_index("ix_events_player_id", "events")
    for t in ("events", "leaderboard", "saves", "players"):
        op.drop_table(t)
