"""echoes: recorded walks and platformer runs, replayed as ghosts for other players

Revision ID: 0003
Revises: 0002
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

json_type = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")


def upgrade() -> None:
    op.create_table(
        "echoes",
        sa.Column("id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), primary_key=True, autoincrement=True),
        sa.Column("player_id", sa.String(64), sa.ForeignKey("players.id", ondelete="CASCADE"), nullable=False),
        sa.Column("area", sa.String(40), nullable=False),
        sa.Column("kind", sa.String(8), nullable=False),
        sa.Column("data", json_type, nullable=False),
        sa.Column("at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_echoes_player_id", "echoes", ["player_id"])
    op.create_index("ix_echoes_area", "echoes", ["area"])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE echoes ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_index("ix_echoes_area", "echoes")
    op.drop_index("ix_echoes_player_id", "echoes")
    op.drop_table("echoes")
