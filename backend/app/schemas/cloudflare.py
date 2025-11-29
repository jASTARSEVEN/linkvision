"""
Cloudflare settings schemas for API validation
"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class CloudflareSettingsUpdate(BaseModel):
    """Schema for updating Cloudflare settings"""
    api_token: Optional[str] = Field(None, min_length=1)
    account_id: Optional[str] = Field(None, min_length=1)


class CloudflareSettingsResponse(BaseModel):
    """Schema for Cloudflare settings response"""
    id: int
    api_token: Optional[str] = None
    account_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

