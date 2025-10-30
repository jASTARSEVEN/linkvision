"""merge heads f1a2b3c4d5e6 and 2f98774526a1

Revision ID: m123456789ab
Revises: 2f98774526a1, f1a2b3c4d5e6
Create Date: 2025-10-30 00:05:00.000000

"""
from typing import Sequence, Union

# No operations, this is a merge revision

# revision identifiers, used by Alembic.
revision: str = 'm123456789ab'
down_revision: Union[str, Sequence[str], None] = ('2f98774526a1', 'f1a2b3c4d5e6')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass


