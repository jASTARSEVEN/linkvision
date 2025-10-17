"""
Stream database models
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Float, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Stream(Base):
    """Unified Stream configuration model"""

    __tablename__ = "streams"   

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)

    # Input/Output protocol configuration (strings)
    input_protocol = Column(String, nullable=True)
    output_protocol = Column(String, nullable=True)

    # Cloudflare Live Input details (strings)
    input_uid = Column(String, unique=True, index=True, nullable=True)
    input_url_rtmp = Column(String, nullable=True)
    input_url_rtmp_streamkey = Column(String, nullable=True)
    input_url_srt = Column(String, nullable=True)
    input_url_srt_streamid = Column(String, nullable=True)
    input_url_srt_passphrase = Column(String, nullable=True)
    input_url_webRTC = Column(String, nullable=True)

    # Settings (integer-typed status)
    status = Column(Integer, default=0, nullable=False)  # 0=offline, 1=starting, 2=live, 3=stopping, 4=error

    # Tenant (integer id)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=True)

    # Optional timestamps related to live sessions
    last_live_at = Column(DateTime(timezone=True), nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    sessions = relationship("StreamSession", back_populates="stream", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Stream(id={self.id}, name={self.name}, status={self.status})>"


class StreamSession(Base):
    """Stream session/history model"""
    
    __tablename__ = "stream_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    stream_id = Column(Integer, ForeignKey("streams.id"), nullable=False)
    
    # Session info
    session_id = Column(String, unique=True, index=True, nullable=False)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    ended_at = Column(DateTime(timezone=True), nullable=True)
    duration = Column(Float, default=0.0, nullable=False)  # in seconds
    
    # Statistics
    peak_viewers = Column(Integer, default=0, nullable=False)
    total_unique_viewers = Column(Integer, default=0, nullable=False)
    avg_bitrate = Column(Float, nullable=True)
    
    # Quality metrics
    dropped_frames = Column(Integer, default=0, nullable=False)
    encoding_quality = Column(Float, nullable=True)
    
    # Session data
    session_metadata = Column(JSON, default={}, nullable=False)
    
    # Relationship
    stream = relationship("Stream", back_populates="sessions")
    
    def __repr__(self):
        return f"<StreamSession(id={self.id}, stream_id={self.stream_id}, session_id={self.session_id})>"

