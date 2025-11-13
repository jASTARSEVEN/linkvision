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
    protocol = Column(Enum(OutputProtocol), nullable=False, default=OutputProtocol.HLS)
    output_protocol = Column(String, nullable=True)  # Additional protocol specification for output
    audio_enabled = Column(Boolean, default=True, nullable=False)
    status = Column(Boolean, default=False, nullable=False)

    # Playback URLs
    webrtc_playback_url = Column(String, nullable=True)
    hls_playback_url = Column(String, nullable=True)
    dash_playback_url = Column(String, nullable=True)
    srt_playback_url = Column(String, nullable=True)
    rtmp_playback_url = Column(String, nullable=True)

    # Tenant
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=True)

    # Input UID for linking to input stream
    input_uid = Column(String, nullable=True, unique=True, index=True)

    # Display order for sorting
    display_order = Column(Integer, nullable=True, default=0)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    tenant = relationship("Tenant", back_populates="output_streams")

    def __repr__(self):
        return f"<OutputStream(id={self.id}, protocol={self.protocol})>"

