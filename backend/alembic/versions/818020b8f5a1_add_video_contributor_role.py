"""add_video_contributor_role

Revision ID: 818020b8f5a1
Revises: ddcfb909dce2
Create Date: 2025-12-10 02:44:09.199729

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '818020b8f5a1'
down_revision: Union[str, None] = 'ddcfb909dce2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add video_contributor to the UserRole enum in PostgreSQL
    op.execute("ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'video_contributor'")


def downgrade() -> None:
    # Note: PostgreSQL does not support removing enum values directly
    # To downgrade, you would need to:
    # 1. Create a new enum without the value
    # 2. Alter the column to use the new enum
    # 3. Drop the old enum
    # This is complex and not implemented here for safety
    pass
