"""
Stream database models
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum, JSON, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from app.database import Base


class StreamStatus(str, enum.Enum):
    """Stream status enumeration"""
    OFFLINE = "offline"
    STARTING = "starting"
    LIVE = "live"
    STOPPING = "stopping"
    ERROR = "error"


class StreamQuality(str, enum.Enum):
    """Stream quality presets"""
    LOW = "low"          # 480p
    MEDIUM = "medium"    # 720p
    HIGH = "high"        # 1080p
    ULTRA = "ultra"      # 4K


class Stream(Base):
    """Stream configuration model"""
    
    __tablename__ = "streams"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    
    # Stream identification
    stream_key = Column(String, unique=True, index=True, nullable=False)
    stream_url = Column(String, nullable=True)
    
    # Owner and tenant
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=True)
    
    # Status
    status = Column(Enum(StreamStatus), default=StreamStatus.OFFLINE, nullable=False)
    is_public = Column(Boolean, default=True, nullable=False)
    
    # Configuration
    quality = Column(Enum(StreamQuality), default=StreamQuality.MEDIUM, nullable=False)
    max_viewers = Column(Integer, default=1000, nullable=False)
    current_viewers = Column(Integer, default=0, nullable=False)
    
    # Settings (bitrate, codec, etc.)
    settings = Column(JSON, default={}, nullable=False)
    
    # Thumbnail
    thumbnail_url = Column(String, nullable=True)
    
    # Statistics
    total_views = Column(Integer, default=0, nullable=False)
    total_duration = Column(Float, default=0.0, nullable=False)  # in seconds
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_live_at = Column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    owner = relationship("User", back_populates="streams")
    tenant = relationship("Tenant", back_populates="streams")
    sessions = relationship("StreamSession", back_populates="stream", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Stream(id={self.id}, title={self.title}, status={self.status})>"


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

