"""Languageborne: its own save, stats, learned words and beaten bosses (additive; Pythonborne tables untouched)

Revision ID: 0009
Revises: 0008
"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None

TABLES = ["lb_saves", "lb_stats", "lb_words", "lb_bosses"]


def _player_fk() -> sa.Column:
    return sa.Column("player_id", sa.String(64), sa.ForeignKey("players.id", ondelete="CASCADE"), primary_key=True)


def upgrade() -> None:
    json = sa.JSON().with_variant(JSONB(), "postgresql")
    op.create_table(
        "lb_saves",
        _player_fk(),
        sa.Column("data", json, nullable=False),
        sa.Column("client_updated_at", sa.BigInteger, nullable=False, server_default="0"),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        "lb_stats",
        _player_fk(),
        sa.Column("lang", sa.String(8), primary_key=True),
        sa.Column("level", sa.String(4), nullable=False, server_default="A1"),
        *[sa.Column(c, sa.Integer, nullable=False, server_default="0")
          for c in ("words_learned", "tests_passed", "tests_failed", "deaths", "bosses_beaten", "seconds_played")],
        sa.Column("region", sa.String(40), nullable=False, server_default=""),
        sa.Column("first_seen", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("last_seen", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        "lb_words",
        _player_fk(),
        sa.Column("lang", sa.String(8), primary_key=True),
        sa.Column("word_id", sa.String(64), primary_key=True),
        sa.Column("at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        "lb_bosses",
        _player_fk(),
        sa.Column("lang", sa.String(8), primary_key=True),
        sa.Column("boss_id", sa.String(64), primary_key=True),
        sa.Column("at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    if op.get_bind().dialect.name == "postgresql":
        for t in TABLES:
            op.execute(f"ALTER TABLE {t} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    for t in reversed(TABLES):
        op.drop_table(t)
