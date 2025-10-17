"""convert streams.status to Integer

Revision ID: b5970477b3e2
Revises: e64596fc6235
Create Date: 2025-10-17 07:48:11.503323

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b5970477b3e2'
down_revision: Union[str, None] = 'e64596fc6235'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Ensure any non-numeric values are set to 0 before casting
    # This is Postgres-specific safeguard; harmless if already numeric
    op.execute("""
        UPDATE streams
        SET status = '0'
        WHERE status IS NULL OR status !~ '^\\d+$';
    """)

    # Alter column type from String to Integer, keep default 0
    op.alter_column(
        'streams',
        'status',
        existing_type=sa.String(),
        type_=sa.Integer(),
        existing_nullable=False,
        existing_server_default=sa.text('0'),
        postgresql_using='status::integer'
    )


def downgrade() -> None:
    # Change type back to String with default '0'
    op.alter_column(
        'streams',
        'status',
        existing_type=sa.Integer(),
        type_=sa.String(),
        existing_nullable=False,
        existing_server_default=sa.text('0'),
        postgresql_using='status::text'
    )
