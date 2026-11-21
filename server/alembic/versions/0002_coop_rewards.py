"""coop_rewards: embers phantoms earn in other players' worlds

Revision ID: 0002
Revises: 0001
"""
import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "coop_rewards",
        sa.Column("id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), primary_key=True, autoincrement=True),
        sa.Column("player_id", sa.String(64), sa.ForeignKey("players.id", ondelete="CASCADE"), nullable=False),
        sa.Column("session_id", sa.String(40), nullable=False),
        sa.Column("embers", sa.Integer(), nullable=False),
        sa.Column("event", sa.String(80), nullable=False),
        sa.Column("claimed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_coop_rewards_player_id", "coop_rewards", ["player_id"])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE coop_rewards ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_index("ix_coop_rewards_player_id", "coop_rewards")
    op.drop_table("coop_rewards")
