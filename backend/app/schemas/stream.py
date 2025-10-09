"""
Stream schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, Any
from datetime import datetime
from app.models.stream import StreamStatus, StreamQuality


class StreamBase(BaseModel):
    """Base stream schema"""
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    is_public: bool = True


class StreamCreate(StreamBase):
    """Stream creation schema"""
    quality: StreamQuality = StreamQuality.MEDIUM
    max_viewers: int = Field(default=1000, ge=1)
    settings: Dict[str, Any] = Field(default_factory=dict)


class StreamUpdate(BaseModel):
    """Stream update schema"""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    is_public: Optional[bool] = None
    quality: Optional[StreamQuality] = None
    max_viewers: Optional[int] = Field(None, ge=1)
    settings: Optional[Dict[str, Any]] = None


class StreamResponse(StreamBase):
    """Stream response schema"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    stream_key: str
    stream_url: Optional[str] = None
    owner_id: int
    tenant_id: Optional[int] = None
    status: StreamStatus
    quality: StreamQuality
    max_viewers: int
    current_viewers: int
    thumbnail_url: Optional[str] = None
    total_views: int
    total_duration: float
    created_at: datetime
    updated_at: Optional[datetime] = None
    last_live_at: Optional[datetime] = None


class StreamSessionResponse(BaseModel):
    """Stream session response schema"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    stream_id: int
    session_id: str
    started_at: datetime
    ended_at: Optional[datetime] = None
    duration: float
    peak_viewers: int
    total_unique_viewers: int
    avg_bitrate: Optional[float] = None
    dropped_frames: int
    encoding_quality: Optional[float] = None


class StreamStats(BaseModel):
    """Stream statistics"""
    total_streams: int
    active_streams: int
    total_viewers: int
    total_views: int
    avg_duration: float

