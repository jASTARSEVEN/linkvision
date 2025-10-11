"""
Input Stream database models
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from app.database import Base


class InputProtocol(str, enum.Enum):
    """Input stream protocol enumeration"""
    RTMP = "RTMP"
    SRT = "SRT"


class InputStatus(str, enum.Enum):
    """Input stream status enumeration"""
    ONLINE = "online"
    OFFLINE = "offline"
    ERROR = "error"


class InputStream(Base):
    """Input Stream configuration model"""
    
    __tablename__ = "input_streams"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    protocol = Column(Enum(InputProtocol), nullable=False, default=InputProtocol.RTMP)
    url = Column(String, nullable=False)
    port = Column(String, nullable=False)
    stream_key = Column(String, nullable=True)
    status = Column(Enum(InputStatus), default=InputStatus.OFFLINE, nullable=False)
    
    # Owner and tenant
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=True)
    
    # Configuration
    latency = Column(Integer, default=2000, nullable=True)  # in milliseconds
    encryption = Column(Boolean, default=False, nullable=False)
    audio_enabled = Column(Boolean, default=True, nullable=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    owner = relationship("User", back_populates="input_streams")
    tenant = relationship("Tenant", back_populates="input_streams")
    outputs = relationship("OutputStream", back_populates="linked_input", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<InputStream(id={self.id}, name={self.name}, protocol={self.protocol})>"

