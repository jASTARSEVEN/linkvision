"""
Output Stream schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime
from app.models.output_stream import OutputProtocol, OutputStatus


class OutputStreamBase(BaseModel):
    """Base output stream schema"""
    protocol: OutputProtocol = OutputProtocol.HLS
    output_protocol: Optional[str] = None
    audio_enabled: bool = True
    status: bool = True
    webrtc_playback_url: Optional[str] = None
    hls_playback_url: Optional[str] = None
    dash_playback_url: Optional[str] = None
    srt_playback_url: Optional[str] = None
    rtmp_playback_url: Optional[str] = None
    input_uid: Optional[str] = None
    display_order: Optional[int] = 0


class OutputStreamCreate(OutputStreamBase):
    """Output stream creation schema"""
    pass


class OutputStreamUpdate(BaseModel):
    """Output stream update schema"""
    protocol: Optional[OutputProtocol] = None
    output_protocol: Optional[str] = None
    audio_enabled: Optional[bool] = None
    status: Optional[bool] = None
    webrtc_playback_url: Optional[str] = None
    hls_playback_url: Optional[str] = None
    dash_playback_url: Optional[str] = None
    srt_playback_url: Optional[str] = None
    rtmp_playback_url: Optional[str] = None
    input_uid: Optional[str] = None
    display_order: Optional[int] = None


class OutputStreamResponse(OutputStreamBase):
    """Output stream response schema"""
    model_config = ConfigDict(from_attributes=True)

    id: int
    protocol: OutputProtocol
    output_protocol: Optional[str] = None
    status: bool
    tenant_id: Optional[int] = None
    tenant_name: Optional[str] = None
    stream_name: Optional[str] = None
    display_order: Optional[int] = 0
    created_at: datetime
    updated_at: Optional[datetime] = None


class OutputStreamStats(BaseModel):
    """Output stream statistics"""
    total_outputs: int
    active_outputs: int
    inactive_outputs: int
    error_outputs: int

