"""Add runtime_config singleton.

Revision ID: d4e5f6a1b2c3
Revises: c3d4e5f6a1b2
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "d4e5f6a1b2c3"
down_revision: Union[str, Sequence[str], None] = "c3d4e5f6a1b2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "runtime_config",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "allowed_admin_cidrs",
            postgresql.JSONB().with_variant(sa.JSON(), "sqlite"),
            nullable=True,
        ),
        sa.Column("event_mode", sa.String(length=32), nullable=False, server_default="lan_offline"),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_by_id", sa.Integer(), nullable=True),
        sa.CheckConstraint("id = 1", name="ck_runtime_config_singleton"),
        sa.ForeignKeyConstraint(
            ["updated_by_id"], ["admin_users.id"], name="fk_runtime_config_updated_by_id_admin_users",
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_runtime_config"),
    )


def downgrade() -> None:
    op.drop_table("runtime_config")
