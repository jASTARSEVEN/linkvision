"""
Tenant database model for multi-tenancy
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Tenant(Base):
    """Tenant model for multi-tenancy"""
    
    __tablename__ = "tenants"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    slug = Column(String, unique=True, index=True, nullable=False)
    description = Column(String, nullable=True)
    
    # Status
    is_active = Column(Boolean, default=True, nullable=False)
    
    # Limits and quotas
    max_users = Column(Integer, default=100, nullable=False)
    max_streams = Column(Integer, default=50, nullable=False)
    max_concurrent_streams = Column(Integer, default=10, nullable=False)
    
    # Settings (stored as JSON)
    settings = Column(JSON, default={}, nullable=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    users = relationship("User", back_populates="tenant")
    user_tenants = relationship("UserTenant", back_populates="tenant", cascade="all, delete-orphan")
    input_streams = relationship("InputStream", back_populates="tenant")
    output_streams = relationship("OutputStream", back_populates="tenant")
    
    def __repr__(self):
        return f"<Tenant(id={self.id}, name={self.name}, slug={self.slug})>"

