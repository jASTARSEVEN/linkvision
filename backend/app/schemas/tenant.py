"""
Tenant schemas for API validation
"""
from pydantic import BaseModel, Field, ConfigDict, field_validator, computed_field
from typing import Optional, Dict, Any
from datetime import datetime


class TenantBase(BaseModel):
    """Base tenant schema"""
    name: str = Field(..., min_length=2, max_length=100)
    subdomain: str = Field(..., min_length=2, max_length=100, alias="slug")
    description: Optional[str] = None
    
    @field_validator('subdomain')
    @classmethod
    def validate_subdomain(cls, v: str) -> str:
        """Validate subdomain format"""
        import re
        # Allow only lowercase letters, numbers, and hyphens
        if not re.match(r'^[a-z0-9-]+$', v):
            raise ValueError('Subdomain must contain only lowercase letters, numbers, and hyphens')
        if v.startswith('-') or v.endswith('-'):
            raise ValueError('Subdomain cannot start or end with a hyphen')
        return v


class TenantCreate(BaseModel):
    """Tenant creation schema"""
    name: str = Field(..., min_length=2, max_length=100)
    subdomain: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None
    status: str = Field(default="active", pattern="^(active|suspended)$")
    max_users: int = Field(default=100, ge=1)
    max_streams: int = Field(default=50, ge=1)
    max_concurrent_streams: int = Field(default=10, ge=1)
    settings: Dict[str, Any] = Field(default_factory=dict)
    
    @field_validator('subdomain')
    @classmethod
    def validate_subdomain(cls, v: str) -> str:
        """Validate subdomain format"""
        import re
        # Allow only lowercase letters, numbers, and hyphens
        if not re.match(r'^[a-z0-9-]+$', v):
            raise ValueError('Subdomain must contain only lowercase letters, numbers, and hyphens')
        if v.startswith('-') or v.endswith('-'):
            raise ValueError('Subdomain cannot start or end with a hyphen')
        return v


class TenantUpdate(BaseModel):
    """Tenant update schema"""
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    subdomain: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = None
    status: Optional[str] = Field(None, pattern="^(active|suspended)$")
    max_users: Optional[int] = Field(None, ge=1)
    max_streams: Optional[int] = Field(None, ge=1)
    max_concurrent_streams: Optional[int] = Field(None, ge=1)
    settings: Optional[Dict[str, Any]] = None
    
    @field_validator('subdomain')
    @classmethod
    def validate_subdomain(cls, v: Optional[str]) -> Optional[str]:
        """Validate subdomain format"""
        if v is None:
            return v
        import re
        # Allow only lowercase letters, numbers, and hyphens
        if not re.match(r'^[a-z0-9-]+$', v):
            raise ValueError('Subdomain must contain only lowercase letters, numbers, and hyphens')
        if v.startswith('-') or v.endswith('-'):
            raise ValueError('Subdomain cannot start or end with a hyphen')
        return v


class TenantResponse(BaseModel):
    """Tenant response schema"""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    
    id: int
    name: str
    subdomain: str  # Will be populated from slug
    description: Optional[str] = None
    status: str  # Will be computed from is_active
    max_users: int
    max_streams: int
    max_concurrent_streams: int
    settings: Dict[str, Any]
    created_at: datetime
    updated_at: Optional[datetime] = None
    user_count: int = 0
    stream_count: int = 0
    
    @classmethod
    def from_tenant(cls, tenant, user_count: int = 0, stream_count: int = 0):
        """Create response from tenant model"""
        return cls(
            id=tenant.id,
            name=tenant.name,
            subdomain=tenant.slug,
            description=tenant.description,
            status="active" if tenant.is_active else "suspended",
            max_users=tenant.max_users,
            max_streams=tenant.max_streams,
            max_concurrent_streams=tenant.max_concurrent_streams,
            settings=tenant.settings,
            created_at=tenant.created_at,
            updated_at=tenant.updated_at,
            user_count=user_count,
            stream_count=stream_count
        )

    @classmethod
    def from_tenant_individual(cls, id, name, subdomain, description, status, max_users, max_streams, max_concurrent_streams, settings, created_at, updated_at, user_count: int = 0, stream_count: int = 0):
        """Create response from tenant model"""
        return cls(
            id=id,
            name=name,
            subdomain=subdomain,
            description=description,
            status="active" if status else "suspended",
            max_users=max_users,
            max_streams=max_streams,
            max_concurrent_streams=max_concurrent_streams,
            settings=settings,
            created_at=created_at,
            updated_at=updated_at,
            user_count=user_count,
            stream_count=stream_count
        )
