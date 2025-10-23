"""
MFA Recovery Code schemas for API validation
"""
from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class MFARecoveryCodeBase(BaseModel):
    """Base MFA recovery code schema"""
    code_hash: str
    used: bool = False


class MFARecoveryCodeCreate(MFARecoveryCodeBase):
    """MFA recovery code creation schema"""
    user_id: int


class MFARecoveryCodeUpdate(BaseModel):
    """MFA recovery code update schema"""
    used: Optional[bool] = None


class MFARecoveryCodeResponse(MFARecoveryCodeBase):
    """MFA recovery code response schema"""
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    user_id: int
    created_at: datetime


class MFARecoveryCodeGenerate(BaseModel):
    """Request to generate recovery codes"""
    count: int = 10

