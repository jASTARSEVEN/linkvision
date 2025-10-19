"""
UserTenant API routes for managing user-tenant assignments
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
import logging

from app.database import get_db
from app.services.user_tenant import UserTenantService
from app.services.user import UserService
from app.services.tenant import TenantService
from app.dependencies import get_current_user, require_admin
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/user-tenants", tags=["User-Tenant Assignments"])


class InviteUserToTenantRequest(BaseModel):
    """Request model for inviting a user to a tenant"""
    user_id: int
    tenant_id: int


class RemoveUserFromTenantRequest(BaseModel):
    """Request model for removing a user from a tenant"""
    user_id: int
    tenant_id: int


@router.post("/invite", status_code=status.HTTP_201_CREATED)
def invite_user_to_tenant(
    request: InviteUserToTenantRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """
    Invite a user to a tenant (admin only)

    Creates a new user-tenant assignment, allowing the user to access the tenant's resources.
    """
    try:
        assignment = UserTenantService.invite_user_to_tenant(db, request.user_id, request.tenant_id)
        logger.info(f"User {request.user_id} invited to tenant {request.tenant_id} by admin {current_user.id}")
        return {
            "message": "User successfully invited to tenant",
            "assignment": {
                "id": assignment.id,
                "user_id": assignment.user_id,
                "tenant_id": assignment.tenant_id,
                "created_at": assignment.created_at
            }
        }
    except ValueError as e:
        logger.error(f"Failed to invite user {request.user_id} to tenant {request.tenant_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/remove")
def remove_user_from_tenant(
    request: RemoveUserFromTenantRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """
    Remove a user from a tenant (admin only)

    Removes the user-tenant assignment, revoking the user's access to the tenant's resources.
    """
    try:
        UserTenantService.remove_user_from_tenant(db, request.user_id, request.tenant_id)
        logger.info(f"User {request.user_id} removed from tenant {request.tenant_id} by admin {current_user.id}")
        return {"message": "User successfully removed from tenant"}
    except ValueError as e:
        logger.error(f"Failed to remove user {request.user_id} from tenant {request.tenant_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/user/{user_id}/tenants", response_model=List[dict])
def get_user_tenants(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all tenants a user is assigned to

    **Authentication Required:** Yes (Bearer Token)

    **Permissions:**
    - Users can view their own tenant assignments
    - Admins can view any user's tenant assignments
    """
    # Check permissions
    if current_user.role not in ['super_admin', 'tenant_admin'] and current_user.id != user_id:
        logger.warning(f"User {current_user.id} attempted to view tenant assignments for user {user_id}")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own tenant assignments"
        )

    try:
        tenants = UserTenantService.get_user_tenants(db, user_id)
        return [
            {
                "id": tenant.id,
                "name": tenant.name,
                "slug": tenant.slug,
                "is_active": tenant.is_active
            }
            for tenant in tenants
        ]
    except Exception as e:
        logger.error(f"Failed to get tenants for user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve user tenants"
        )


@router.get("/tenant/{tenant_id}/users", response_model=List[dict])
def get_tenant_users(
    tenant_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all users assigned to a tenant

    **Authentication Required:** Yes (Bearer Token)

    **Permissions:**
    - Users can view users from their own tenants
    - Tenant admins can view users from their managed tenants
    - Super admins can view users from any tenant
    """
    # Check permissions
    if current_user.role == 'super_admin':
        # Super admins can view any tenant
        pass
    elif current_user.role == 'tenant_admin':
        # Check if this admin manages the tenant
        managed_tenant_ids = [assignment.tenant_id for assignment in current_user.user_tenants]
        if tenant_id not in managed_tenant_ids:
            logger.warning(f"Tenant admin {current_user.id} attempted to view users from unauthorized tenant {tenant_id}")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only view users from tenants you manage"
            )
    else:
        # Regular users can only view users from their own tenant
        user_tenants = UserTenantService.get_user_tenants(db, current_user.id)
        user_tenant_ids = [tenant.id for tenant in user_tenants]
        if tenant_id not in user_tenant_ids:
            logger.warning(f"User {current_user.id} attempted to view users from unauthorized tenant {tenant_id}")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only view users from your own tenants"
            )

    try:
        users = UserTenantService.get_tenant_users(db, tenant_id)
        return [
            {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "full_name": user.full_name,
                "role": user.role,
                "is_active": user.is_active
            }
            for user in users
        ]
    except Exception as e:
        logger.error(f"Failed to get users for tenant {tenant_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve tenant users"
        )


@router.get("/assignments", response_model=List[dict])
def get_all_assignments(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """
    Get all user-tenant assignments (admin only)

    **Query Parameters:**
    - skip: Number of records to skip (default: 0)
    - limit: Maximum number of records to return (default: 100, max: 1000)
    """
    limit = min(limit, 1000)  # Cap at 1000 for performance

    try:
        assignments = UserTenantService.get_all_assignments(db, skip=skip, limit=limit)
        return [
            {
                "id": assignment.id,
                "user_id": assignment.user_id,
                "tenant_id": assignment.tenant_id,
                "created_at": assignment.created_at,
                "updated_at": assignment.updated_at
            }
            for assignment in assignments
        ]
    except Exception as e:
        logger.error(f"Failed to get user-tenant assignments: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve assignments"
        )
