"""add password_hash to users

Revision ID: 4f7f2f2b1d1a
Revises: 98930e35840e
Create Date: 2026-04-03 22:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "4f7f2f2b1d1a"
down_revision: Union[str, None] = "98930e35840e"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("password_hash", sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "password_hash")
