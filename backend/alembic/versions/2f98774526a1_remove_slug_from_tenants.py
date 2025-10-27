"""remove_slug_from_tenants

Revision ID: 2f98774526a1
Revises: 3da44af7cbe9
Create Date: 2025-10-27 14:00:42.383066

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '2f98774526a1'
down_revision: Union[str, None] = '3da44af7cbe9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop unique index on slug
    op.drop_index('ix_tenants_slug', table_name='tenants')
    
    # Drop the slug column
    op.drop_column('tenants', 'slug')


def downgrade() -> None:
    # Re-add the slug column
    op.add_column('tenants', sa.Column('slug', sa.String(), nullable=False))
    
    # Create unique index on slug
    op.create_index(op.f('ix_tenants_slug'), 'tenants', ['slug'], unique=True)
