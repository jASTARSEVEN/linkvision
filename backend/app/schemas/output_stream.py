"""
Output Stream schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime
from app.models.output_stream import OutputProtocol, OutputStatus


class OutputStreamBase(BaseModel):
    """Base output stream schema"""
    name: str = Field(..., min_length=1, max_length=200)
    protocol: OutputProtocol = OutputProtocol.HLS
    linked_input_id: int = Field(..., ge=1)
    target_url: str = Field(..., min_length=1)
    audio_enabled: bool = True


class OutputStreamCreate(OutputStreamBase):
    """Output stream creation schema"""
    pass


class OutputStreamUpdate(BaseModel):
    """Output stream update schema"""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    protocol: Optional[OutputProtocol] = None
    linked_input_id: Optional[int] = Field(None, ge=1)
    target_url: Optional[str] = Field(None, min_length=1)
    audio_enabled: Optional[bool] = None


class OutputStreamResponse(OutputStreamBase):
    """Output stream response schema"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    status: OutputStatus
    owner_id: int
    tenant_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class OutputStreamStats(BaseModel):
    """Output stream statistics"""
    total_outputs: int
    active_outputs: int
    inactive_outputs: int
    error_outputs: int

