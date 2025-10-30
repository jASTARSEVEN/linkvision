"""change streams.status to Boolean

Revision ID: f1a2b3c4d5e6
Revises: eda67efdcbfc
Create Date: 2025-10-30 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f1a2b3c4d5e6'
down_revision: Union[str, None] = 'eda67efdcbfc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop existing default to avoid cast conflicts
    op.execute("ALTER TABLE streams ALTER COLUMN status DROP DEFAULT")

    # Convert Integer status to Boolean: 2 -> TRUE (live), others -> FALSE (offline)
    op.alter_column(
        'streams',
        'status',
        existing_type=sa.Integer(),
        type_=sa.Boolean(),
        existing_nullable=False,
        postgresql_using='CASE WHEN status = 2 THEN TRUE ELSE FALSE END'
    )

    # Set new default
    op.execute("ALTER TABLE streams ALTER COLUMN status SET DEFAULT TRUE")


def downgrade() -> None:
    # Drop existing default to avoid cast conflicts
    op.execute("ALTER TABLE streams ALTER COLUMN status DROP DEFAULT")

    # Convert Boolean back to Integer: TRUE -> 2 (live), FALSE -> 0 (offline)
    op.alter_column(
        'streams',
        'status',
        existing_type=sa.Boolean(),
        type_=sa.Integer(),
        existing_nullable=False,
        postgresql_using='CASE WHEN status = TRUE THEN 2 ELSE 0 END'
    )

    # Restore integer default
    op.execute("ALTER TABLE streams ALTER COLUMN status SET DEFAULT 0")


