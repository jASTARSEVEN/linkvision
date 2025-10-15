"""
Stream schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class StreamBase(BaseModel):
    """Base stream schema"""
    name: str = Field(..., min_length=1, max_length=200)
    input_protocol: str = Field(..., min_length=1, max_length=50)
    input_url: str = Field(..., min_length=1, max_length=500)
    output_protocol: str = Field(..., min_length=1, max_length=50)
    output_url: str = Field(..., min_length=1, max_length=500)
    stream_key: str = Field(..., min_length=1, max_length=100)
    input_uid: Optional[str] = Field(None, max_length=100)
    audio_enabled: bool = True
    encryption: bool = False


class StreamCreate(StreamBase):
    """Stream creation schema"""
    pass


class StreamUpdate(BaseModel):
    """Stream update schema"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    input_protocol: Optional[str] = Field(None, min_length=1, max_length=50)
    input_url: Optional[str] = Field(None, min_length=1, max_length=500)
    output_protocol: Optional[str] = Field(None, min_length=1, max_length=50)
    output_url: Optional[str] = Field(None, min_length=1, max_length=500)
    stream_key: Optional[str] = Field(None, min_length=1, max_length=100)
    input_uid: Optional[str] = Field(None, max_length=100)
    audio_enabled: Optional[bool] = None
    encryption: Optional[bool] = None
    status: Optional[int] = None


class StreamResponse(StreamBase):
    """Stream response schema"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: int
    owner_id: int
    tenant_id: Optional[int] = None
    input_uid: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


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

