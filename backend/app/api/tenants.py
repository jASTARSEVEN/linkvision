"""
Tenant API routes
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.tenant import TenantCreate, TenantUpdate, TenantResponse
from app.schemas.user import UserResponse
from app.schemas.assign_manager import AssignManagerCreate, AssignManagerResponse
from app.services.tenant import TenantService
from app.services.assign_manager import AssignManagerService 

from app.dependencies import get_current_user, require_super_admin
from app.models.user import User, UserRole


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
    # tenants = TenantService.get_tenants_with_user_counts(db)
    # return [
    #     TenantResponse.from_tenant_individual(
    #         tenant.id,
    #         tenant.name,
    #         tenant.slug,
    #         tenant.description,
    #         tenant.is_active,
    #         tenant.max_users,
    #         tenant.max_streams,
    #         tenant.max_concurrent_streams,
    #         tenant.settings,
    #         tenant.created_at,
    #         tenant.updated_at,
    #         tenant.user_count,
    #         tenant.stream_count
    #     ) 
    #     for tenant in tenants
    # ]
    tenants = TenantService.get_tenants(db, skip=skip, limit=limit)
    return [TenantResponse.from_tenant(tenant) for tenant in tenants] 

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
    tenant_assingManagers = AssignManagerService.get_assignments_by_tenant(db, tenant_id)
    
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
    
    TenantService.delete_tenant(db, tenant, tenant_assingManagers)
    return None


@router.get("/{tenant_id}/managers", response_model=List[UserResponse])
def get_tenant_managers(
    tenant_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Get all managers assigned to a tenant (super admin only)
    
    Returns all managers assigned to this tenant via the AssignManager table.
    """
    # Check if tenant exists
    tenant = TenantService.get_tenant_by_id(db, tenant_id)
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
    
    # Get managers assigned to this tenant
    managers = AssignManagerService.get_managers_for_tenant(db, tenant_id)
    
    return managers


@router.post("/{tenant_id}/managers", response_model=AssignManagerResponse, status_code=status.HTTP_201_CREATED)
def assign_manager_to_tenant(
    tenant_id: int,
    manager_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Assign a manager to a tenant (super admin only)
    
    Creates a new AssignManager record to link a manager to a tenant.
    The manager must have super_admin or tenant_admin role.
    """
    assignment_data = AssignManagerCreate(
        tenant_id=tenant_id,
        global_manager_id=manager_id
    )
    
    try:
        assignment = AssignManagerService.create_assignment(db, assignment_data)
        return assignment
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{tenant_id}/managers/{manager_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_manager_from_tenant(
    tenant_id: int,
    manager_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_super_admin)
):
    """
    Remove a manager from a tenant (super admin only)

    Deletes the AssignManager record that links the manager to the tenant.
    """
    # Check if tenant exists
    tenant = TenantService.get_tenant_by_id(db, tenant_id)
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )

    # Check if manager exists
    manager = db.query(User).filter(User.id == manager_id).first()
    if not manager:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Manager not found"
        )

    # Delete assignment
    success = AssignManagerService.delete_assignment_by_ids(db, tenant_id, manager_id)

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Manager assignment not found"
        )

    return None


@router.get("/my-tenants/ids", response_model=List[TenantResponse])
def get_my_tenants(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):  
    if current_user.role == UserRole.SUPER_ADMIN:
        tenants = TenantService.get_tenants_with_user_counts(db)
    else:
        tenants = TenantService.get_tenants_with_counts_for_manager(db, current_user.id)

    return [
        TenantResponse.from_tenant_individual(
            tenant.id,
            tenant.name,
            tenant.slug,
            tenant.description,
            tenant.is_active,
            tenant.max_users,
            tenant.max_streams,
            tenant.max_concurrent_streams,
            tenant.settings,
            tenant.created_at,
            tenant.updated_at,
            tenant.user_count,
            tenant.stream_count
        )
        for tenant in tenants
    ]

