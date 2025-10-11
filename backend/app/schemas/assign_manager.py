"""
AssignManager Pydantic schemas
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class AssignManagerBase(BaseModel):
    """Base schema for AssignManager"""
    tenant_id: int
    global_manager_id: int


class AssignManagerCreate(AssignManagerBase):
    """Schema for creating a new manager assignment"""
    pass


class AssignManagerResponse(AssignManagerBase):
    """Schema for AssignManager response"""
    id: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class AssignManagerDetail(AssignManagerResponse):
    """Detailed schema with manager and tenant information"""
    manager_username: Optional[str] = None
    manager_email: Optional[str] = None
    manager_full_name: Optional[str] = None
    tenant_name: Optional[str] = None
    tenant_subdomain: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

