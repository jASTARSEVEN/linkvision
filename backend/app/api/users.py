"""
User API routes
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import logging

from app.database import get_db
from app.schemas.user import UserResponse, UserUpdate
from app.services.user import UserService
from app.dependencies import get_current_user, require_admin
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """
    Get current authenticated user information using access_token
    
    This endpoint validates the Bearer token from the Authorization header,
    decodes the JWT token, verifies the user exists and is active,
    then returns the user's profile information.
    
    **Authentication Required:** Yes (Bearer Token)
    
    **Returns:**
    - id: User ID
    - email: User email address
    - username: Username
    - full_name: User's full name
    - role: User role (user, tenant_admin, super_admin)
    - is_active: Whether user account is active
    - is_verified: Whether email is verified
    - mfa_enabled: Whether MFA is enabled
    - tenant_id: Associated tenant ID
    - created_at: Account creation timestamp
    - last_login: Last login timestamp
    
    **Errors:**
    - 401: Invalid or expired token
    - 403: User account is inactive
    """
    logger.info(f"GET /users/me PPP- User {current_user.id} ({current_user.email}) accessing their profile")
    return current_user


@router.put("/me", response_model=UserResponse)
def update_current_user(
    user_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update current authenticated user information using access_token
    
    Allows users to update their own profile information including:
    - email
    - username
    - full_name
    - password
    
    **Authentication Required:** Yes (Bearer Token)
    
    **Note:** Users cannot update their own role. Role changes must be done by an admin.
    
    **Errors:**
    - 400: Invalid data or email/username already taken
    - 401: Invalid or expired token
    - 403: Attempting to update own role or user inactive
    """
    logger.info(f"PUT /users/me - User {current_user.id} ({current_user.email}) updating their profile")
    
    # Users can't update their own role
    if user_data.role is not None:
        logger.warning(f"User {current_user.id} attempted to update their own role")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot update own role"
        )
    
    try:
        updated_user = UserService.update_user(db, current_user, user_data)
        logger.info(f"User {current_user.id} profile updated successfully")
        return updated_user
    except ValueError as e:
        logger.error(f"Failed to update user {current_user.id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e) 
        )


@router.get("/search", response_model=List[UserResponse])
def search_users(
    q: str,
    skip: int = 0,
    limit: int = 100,
    tenant_id: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Search users by name, email, or username
    
    **Query Parameters:**
    - q: Search query string (required)
    - skip: Number of results to skip for pagination (default: 0)
    - limit: Maximum number of results to return (default: 100, max: 100)
    - tenant_id: Optional tenant ID to filter users (admin only)
    
    **Authentication Required:** Yes (Bearer Token)
    
    **Permissions:**
    - Regular users: Can only search users in their own tenant
    - Tenant admins: Can search users in their tenant with role='user' only
    - Super admins: Can search all users across all tenants
    
    **Returns:**
    List of users matching the search criteria
    
    **Example:**
    ```
    GET /api/v1/users/search?q=john
    GET /api/v1/users/search?q=john@example.com&limit=10
    GET /api/v1/users/search?q=smith&tenant_id=1  (super admin only)
    ```
    """
    logger.info(f"User {current_user.id} ({current_user.role}) searching users with query: '{q}'")
    
    # Limit results to max 100
    limit = min(limit, 100)
    
    # If not admin, restrict to own tenant
    if current_user.role not in ['super_admin', 'tenant_admin']:
        tenant_id = current_user.tenant_id
        logger.info(f"Non-admin user, restricting search to tenant {tenant_id}")
    elif tenant_id is None and current_user.tenant_id:
        # If admin but no tenant_id specified, default to their tenant
        tenant_id = current_user.tenant_id
    
    # Pass current user's role to the service for role-based filtering
    users = UserService.search_users(
        db, 
        query=q, 
        skip=skip, 
        limit=limit,
        tenant_id=tenant_id,
        current_user_role=current_user.role
    )
    
    logger.info(f"Found {len(users)} users matching query '{q}' (role filter: {current_user.role})")
    return users


@router.get("/", response_model=List[UserResponse])
def list_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    List all users (admin only)
    """
    users = UserService.get_users(db, skip=skip, limit=limit)
    return users


@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Get user by ID (admin only)
    """
    user = UserService.get_user_by_id(db, user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return user


@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Update user by ID (admin only)
    """
    user = UserService.get_user_by_id(db, user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    try:
        updated_user = UserService.update_user(db, user, user_data)
        return updated_user
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Delete user by ID (admin only)
    """
    user = UserService.get_user_by_id(db, user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    UserService.delete_user(db, user)
    return None

