"""
Output Stream database models
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from app.database import Base


class OutputProtocol(str, enum.Enum):
    """Output stream protocol enumeration"""
    HLS = "HLS"
    DASH = "DASH"
    WEBRTC = "WebRTC"
    RTMP = "RTMP"
    SRT = "SRT"


class OutputStatus(str, enum.Enum):
    """Output stream status enumeration"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    ERROR = "error"


class OutputStream(Base):
    """Output Stream configuration model"""
    
    __tablename__ = "output_streams"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    protocol = Column(Enum(OutputProtocol), nullable=False, default=OutputProtocol.HLS)
    linked_input_id = Column(Integer, ForeignKey("input_streams.id"), nullable=False)
    target_url = Column(String, nullable=False)
    status = Column(Enum(OutputStatus), default=OutputStatus.INACTIVE, nullable=False)
    audio_enabled = Column(Boolean, default=True, nullable=False)
    
    # Owner and tenant
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    owner = relationship("User", back_populates="output_streams")
    tenant = relationship("Tenant", back_populates="output_streams")
    linked_input = relationship("InputStream", back_populates="outputs")
    
    def __repr__(self):
        return f"<OutputStream(id={self.id}, name={self.name}, protocol={self.protocol})>"

