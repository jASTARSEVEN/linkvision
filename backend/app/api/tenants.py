"""
Tenant API routes
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.tenant import TenantCreate, TenantUpdate, TenantResponse
from app.schemas.user import UserResponse
from app.services.tenant import TenantService
from app.dependencies import require_super_admin
from app.models.user import User


router = APIRouter(prefix="/tenants", tags=["Tenants"])


@router.post("/", response_model=TenantResponse, status_code=status.HTTP_201_CREATED)
def create_tenant(
    tenant_data: TenantCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Create a new tenant (super admin only)
    """
    try:
        tenant = TenantService.create_tenant(db, tenant_data)
        user_count, stream_count = TenantService.get_tenant_counts(db, tenant)
        return TenantResponse.from_tenant(tenant, user_count, stream_count)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=List[TenantResponse])
def list_tenants(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    List all tenants (super admin only)
    """
    tenants = TenantService.get_tenants(db, skip=skip, limit=limit)
    return [
        TenantResponse.from_tenant(
            tenant, 
            *TenantService.get_tenant_counts(db, tenant)
        ) 
        for tenant in tenants
    ]


@router.get("/{tenant_id}", response_model=TenantResponse)
def get_tenant(
    tenant_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Get tenant by ID (super admin only)
    """
    tenant = TenantService.get_tenant_by_id(db, tenant_id)
    
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
    
    user_count, stream_count = TenantService.get_tenant_counts(db, tenant)
    return TenantResponse.from_tenant(tenant, user_count, stream_count)


@router.put("/{tenant_id}", response_model=TenantResponse)
def update_tenant(
    tenant_id: int,
    tenant_data: TenantUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Update tenant (super admin only)
    """
    tenant = TenantService.get_tenant_by_id(db, tenant_id)
    
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
    
    try:
        updated_tenant = TenantService.update_tenant(db, tenant, tenant_data)
        user_count, stream_count = TenantService.get_tenant_counts(db, updated_tenant)
        return TenantResponse.from_tenant(updated_tenant, user_count, stream_count)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{tenant_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tenant(
    tenant_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Delete tenant (super admin only)
    """
    tenant = TenantService.get_tenant_by_id(db, tenant_id)
    
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
    
    TenantService.delete_tenant(db, tenant)
    return None


@router.get("/{tenant_id}/managers", response_model=List[UserResponse])
def get_tenant_managers(
    tenant_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Get all managers assigned to a tenant (super admin only)
    
    Returns all users with super_admin or tenant_admin roles who are assigned to this tenant.
    """
    from app.models.user import UserRole
    
    # Check if tenant exists
    tenant = TenantService.get_tenant_by_id(db, tenant_id)
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
    
    # Get users assigned to this tenant with manager roles
    managers = db.query(User).filter(
        User.tenant_id == tenant_id,
        User.role.in_([UserRole.SUPER_ADMIN, UserRole.TENANT_ADMIN])
    ).all()
    
    return managers

