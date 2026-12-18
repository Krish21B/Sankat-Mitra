
"""add user token version

Revision ID: 08265e81557d
Revises: 20261215_0001
Create Date: 2026-12-15 21:31:12.620776

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "08265e81557d"
down_revision: Union[str, Sequence[str], None] = "20261215_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "token_version",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "token_version")
