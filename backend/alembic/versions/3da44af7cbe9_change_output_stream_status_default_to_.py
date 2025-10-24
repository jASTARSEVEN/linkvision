"""change_output_stream_status_default_to_false

Revision ID: 3da44af7cbe9
Revises: 9572ac5f4e65
Create Date: 2025-10-24 17:34:19.406391

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3da44af7cbe9'
down_revision: Union[str, None] = '9572ac5f4e65'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Change the server default from 'true' to 'false'
    op.alter_column('output_streams', 'status',
                    server_default='false')


def downgrade() -> None:
    # Revert the server default back to 'true'
    op.alter_column('output_streams', 'status',
                    server_default='true')
