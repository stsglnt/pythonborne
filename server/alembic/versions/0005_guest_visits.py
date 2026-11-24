"""guest_visits: people playing without signing in (random browser id + times), for the owner's admin panel

Revision ID: 0005
Revises: 0004
"""
import sqlalchemy as sa
from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "guest_visits",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("first_seen", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("last_seen", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE guest_visits ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_table("guest_visits")
