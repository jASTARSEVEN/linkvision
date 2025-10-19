"""
UserTenant database model for managing user-tenant assignments
"""
from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class UserTenant(Base):
    """UserTenant model for managing user-tenant assignments"""

    __tablename__ = "user_tenants"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Ensure a user can only be assigned to a tenant once
    __table_args__ = (
        UniqueConstraint('user_id', 'tenant_id', name='unique_user_tenant_assignment'),
    )

    # Relationships
    user = relationship("User", back_populates="user_tenants")
    tenant = relationship("Tenant", back_populates="user_tenants")

    def __repr__(self):
        return f"<UserTenant(id={self.id}, user_id={self.user_id}, tenant_id={self.tenant_id})>"
