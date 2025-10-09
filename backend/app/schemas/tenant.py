"""
Tenant schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, Any
from datetime import datetime


class TenantBase(BaseModel):
    """Base tenant schema"""
    name: str = Field(..., min_length=2, max_length=100)
    slug: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None


class TenantCreate(TenantBase):
    """Tenant creation schema"""
    max_users: int = Field(default=100, ge=1)
    max_streams: int = Field(default=50, ge=1)
    max_concurrent_streams: int = Field(default=10, ge=1)
    settings: Dict[str, Any] = Field(default_factory=dict)


class TenantUpdate(BaseModel):
    """Tenant update schema"""
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = None
    is_active: Optional[bool] = None
    max_users: Optional[int] = Field(None, ge=1)
    max_streams: Optional[int] = Field(None, ge=1)
    max_concurrent_streams: Optional[int] = Field(None, ge=1)
    settings: Optional[Dict[str, Any]] = None


class TenantResponse(TenantBase):
    """Tenant response schema"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    is_active: bool
    max_users: int
    max_streams: int
    max_concurrent_streams: int
    settings: Dict[str, Any]
    created_at: datetime
    updated_at: Optional[datetime] = None

