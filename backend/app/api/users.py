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

