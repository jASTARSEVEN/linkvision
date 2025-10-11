"""
AssignManager database model for tenant-manager relationships
"""
from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class AssignManager(Base):
    """AssignManager model for many-to-many relationship between tenants and managers"""
    
    __tablename__ = "assign_managers"
    
    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    global_manager_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    tenant = relationship("Tenant", backref="manager_assignments")
    manager = relationship("User", backref="tenant_assignments")
    
    # Ensure unique tenant-manager pairs
    __table_args__ = (
        UniqueConstraint('tenant_id', 'global_manager_id', name='uix_tenant_manager'),
    )
    
    def __repr__(self):
        return f"<AssignManager(id={self.id}, tenant_id={self.tenant_id}, manager_id={self.global_manager_id})>"

