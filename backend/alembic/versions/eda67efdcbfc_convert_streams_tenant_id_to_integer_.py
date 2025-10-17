"""convert streams.tenant_id to Integer and add FK

Revision ID: eda67efdcbfc
Revises: b5970477b3e2
Create Date: 2025-10-17 08:00:06.136979

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'eda67efdcbfc'
down_revision: Union[str, None] = 'b5970477b3e2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop existing FK only if it exists
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_fks = inspector.get_foreign_keys('streams')
    for fk in existing_fks:
        if fk.get('name') == 'streams_tenant_id_fkey':
            op.drop_constraint('streams_tenant_id_fkey', 'streams', type_='foreignkey')
            break

    # Normalize non-numeric tenant_id values to NULL to avoid cast errors
    op.execute(
        """
        UPDATE streams
        SET tenant_id = NULL
        WHERE tenant_id IS NOT NULL AND tenant_id !~ '^\\d+$';
        """
    )

    # Alter column type from String to Integer, keep it nullable
    op.alter_column(
        'streams',
        'tenant_id',
        existing_type=sa.String(),
        type_=sa.Integer(),
        existing_nullable=True,
        postgresql_using='tenant_id::integer'
    )

    # Recreate foreign key to tenants.id (nullable)
    op.create_foreign_key(
        'streams_tenant_id_fkey',
        'streams',
        'tenants',
        ['tenant_id'],
        ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    # Drop FK
    try:
        op.drop_constraint('streams_tenant_id_fkey', 'streams', type_='foreignkey')
    except Exception:
        pass

    # Convert back to String
    op.alter_column(
        'streams',
        'tenant_id',
        existing_type=sa.Integer(),
        type_=sa.String(),
        existing_nullable=True,
        postgresql_using='tenant_id::text'
    )

    # (Optionally) no FK after downgrade to match prior state
