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

    # Input configuration
    input_protocol = Column(String, nullable=False)
    input_url = Column(String, nullable=False)

    # Output configuration
    output_protocol = Column(String, nullable=False)
    output_url = Column(String, nullable=False)

    # Stream identification
    stream_key = Column(String, unique=True, index=True, nullable=False)
    input_uid = Column(String, unique=True, index=True, nullable=True)

    # Settings
    audio_enabled = Column(Boolean, default=True, nullable=False)
    encryption = Column(Boolean, default=False, nullable=False)
    status = Column(Integer, default=0, nullable=False)  # 0=offline, 1=starting, 2=live, 3=stopping, 4=error

    # Owner and tenant
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    owner = relationship("User", back_populates="streams")
    tenant = relationship("Tenant", back_populates="streams")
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

