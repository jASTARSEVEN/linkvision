"""
User schemas for API validation
"""
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional
from datetime import datetime
from app.models.user import UserRole


# Base schema
class UserBase(BaseModel):
    """Base user schema"""
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    full_name: Optional[str] = None


# Create schema
class UserCreate(UserBase):
    """User creation schema"""
    password: str = Field(..., min_length=8)
    role: Optional[UserRole] = None
    tenant_id: Optional[int] = None


# Update schema
class UserUpdate(BaseModel):
    """User update schema"""
    email: Optional[EmailStr] = None
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    full_name: Optional[str] = None
    password: Optional[str] = Field(None, min_length=8)
    is_active: Optional[bool] = None
    role: Optional[UserRole] = None
    mode: Optional[int] = None
    mfa_enabled: Optional[bool] = None


# Response schema
class UserResponse(UserBase):
    """User response schema"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    role: UserRole
    is_active: bool
    is_verified: bool
    mfa_enabled: bool
    tenant_id: Optional[int] = None
    mode: Optional[int] = None
    created_at: datetime
    last_login: Optional[datetime] = None


# Login schema
class UserLogin(BaseModel):
    """User login schema"""
    email: EmailStr
    password: str


# Token schemas
class Token(BaseModel):
    """Access token response"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    """Token payload data"""
    user_id: Optional[int] = None
    email: Optional[str] = None
    role: Optional[UserRole] = None
    impersonator_id: Optional[int] = None


# Impersonation schemas
class ImpersonationTokenRequest(BaseModel):
    """Request to create impersonation token"""
    target_user_id: int


class ImpersonationTokenResponse(BaseModel):
    """Response with impersonation token"""
    impersonation_token: str
    target_user: UserResponse
    expires_at: datetime


class ImpersonationLoginRequest(BaseModel):
    """Request to login with impersonation token"""
    impersonation_token: str


class AdminPasswordUpdate(BaseModel):
    """Schema for updating admin username and password"""
    admin_role: UserRole
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8)

