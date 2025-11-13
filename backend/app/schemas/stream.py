"""
Stream schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class StreamBase(BaseModel):
    """Base stream schema"""
    name: str = Field(..., min_length=1, max_length=200)
    input_uid: Optional[str] = Field(None, max_length=100)
    input_protocol: Optional[str] = Field(None, max_length=100)
    input_url_rtmp: Optional[str] = Field(None, max_length=500)
    input_url_rtmp_streamkey: Optional[str] = Field(None, max_length=500)
    input_url_srt: Optional[str] = Field(None, max_length=500)
    input_url_srt_streamid: Optional[str] = Field(None, max_length=500)
    input_url_srt_passphrase: Optional[str] = Field(None, max_length=500)
    input_url_webRTC: Optional[str] = Field(None, max_length=500)
    tenant_id: Optional[int] = None


class StreamCreate(StreamBase):
    """Stream creation schema"""
    output_protocol: Optional[str] = Field(None, max_length=100)


class StreamUpdate(BaseModel):
    """Stream update schema"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    input_uid: Optional[str] = Field(None, max_length=100)
    input_protocol: Optional[str] = Field(None, max_length=100)
    output_protocol: Optional[str] = Field(None, max_length=100)
    input_url_rtmp: Optional[str] = Field(None, max_length=500)
    input_url_rtmp_streamkey: Optional[str] = Field(None, max_length=500)
    input_url_srt: Optional[str] = Field(None, max_length=500)
    input_url_srt_streamid: Optional[str] = Field(None, max_length=500)
    input_url_srt_passphrase: Optional[str] = Field(None, max_length=500)
    input_url_webRTC: Optional[str] = Field(None, max_length=500)
    tenant_id: Optional[int] = None
    status: Optional[bool] = None


class StreamResponse(StreamBase):
    """Stream response schema"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: bool
    tenant_id: Optional[int] = None
    tenant_name: Optional[str] = None
    input_uid: Optional[str] = None
    input_protocol: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    # Output stream fields
    protocol: Optional[str] = None
    output_status: Optional[bool] = None
    display_order: Optional[int] = None
    webrtc_playback_url: Optional[str] = None
    hls_playback_url: Optional[str] = None
    dash_playback_url: Optional[str] = None
    srt_playback_url: Optional[str] = None
    rtmp_playback_url: Optional[str] = None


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

