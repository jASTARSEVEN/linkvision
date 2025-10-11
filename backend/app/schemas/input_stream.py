"""
Input Stream schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime
from app.models.input_stream import InputProtocol, InputStatus


class InputStreamBase(BaseModel):
    """Base input stream schema"""
    name: str = Field(..., min_length=1, max_length=200)
    protocol: InputProtocol = InputProtocol.RTMP
    url: str = Field(..., min_length=1)
    port: str = Field(..., min_length=1)
    stream_key: Optional[str] = None
    latency: Optional[int] = Field(default=2000, ge=0)
    encryption: bool = False
    audio_enabled: bool = True


class InputStreamCreate(InputStreamBase):
    """Input stream creation schema"""
    pass


class InputStreamUpdate(BaseModel):
    """Input stream update schema"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    protocol: Optional[InputProtocol] = None
    url: Optional[str] = Field(None, min_length=1)
    port: Optional[str] = Field(None, min_length=1)
    stream_key: Optional[str] = None
    latency: Optional[int] = Field(None, ge=0)
    encryption: Optional[bool] = None
    audio_enabled: Optional[bool] = None


class InputStreamResponse(InputStreamBase):
    """Input stream response schema"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    status: InputStatus
    owner_id: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    linked_outputs: int = 0  # Computed field


class InputStreamStats(BaseModel):
    """Input stream statistics"""
    total_inputs: int
    online_inputs: int
    offline_inputs: int
    error_inputs: int

