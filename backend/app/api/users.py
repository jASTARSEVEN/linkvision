"""
User API routes
"""
from re import A
from typing import List, Optional 
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
import logging
import asyncio

from app.database import get_db
from app.schemas.user import UserResponse, UserUpdate, UserCreate, AdminPasswordUpdate
from app.schemas.cloudflare import CloudflareSettingsUpdate, CloudflareSettingsResponse
from app.services.user import UserService
from app.services.assign_manager import AssignManagerService
from app.dependencies import get_current_user, require_admin
from app.models.user import User, UserRole
from app.models.output_stream import OutputStream
from app.models.cloudflare_token import Cloudflare
from app.websocket import manager
from app.services.auth import AuthService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Create a new user (admin only)
    
    Admins can create users and assign them to tenants.
    """
    try:
        user = UserService.create_user(db, user_data)
        logger.info(f"User created by admin: {user.id} ({user.email})")
        return user
    except ValueError as e:
        logger.error(f"Failed to create user: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/managerCreateUser", response_model=UserResponse)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db) 
): 
    try:
        user = UserService.create_user(db, user_data)
        logger.info(f"User created by admin: {user.id} ({user.email})")
        return user
    except ValueError as e:
        logger.error(f"Failed to create user: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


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

@router.get("/tenantId")
def get_current_user_tenant_id(current_user: User = Depends(get_current_user)): 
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
    role: str = None,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    List all users (admin only)
    
    Query Parameters:
    - skip: Number of records to skip (pagination)
    - limit: Maximum number of records to return
    - role: Optional role filter (super_admin, tenant_admin, user)
    """
    from app.models.user import UserRole 
    role_filter = None
    if role:
        try:
            role_filter = [role] 
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid role: {role}. Must be one of: super_admin, tenant_admin, user"
            )
    else:
        role_filter = [UserRole.USER, UserRole.TENANT_ADMIN, UserRole.VIDEO_CONTRIBUTOR]
    
    users = UserService.get_users(db, skip=skip, limit=limit, role=role_filter)
    return users


@router.get("/available-managers", response_model=List[UserResponse])
def list_available_managers(
    skip: int = 0,
    limit: int = 100, 
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Get users who can be assigned as managers (admin only)
    
    Returns users with super_admin or tenant_admin roles who don't have a tenant assigned yet.
    These users are available to be assigned as managers for tenants.
    """
    users = UserService.get_available_managers(db, skip=skip, limit=limit)
    return users


@router.get("/by-tenant/{tenant_id}", response_model=List[UserResponse])
def get_users_by_tenant(
    tenant_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all users belonging to a specific tenant
    
    **Authentication Required:** Yes (Bearer Token)
    
    **Permissions:**
    - Tenant admins and users can only access users from their own tenant
    - Super admins can access users from any tenant
    
    **Query Parameters:**
    - tenant_id: The tenant ID to filter users (path parameter)
    - skip: Number of records to skip for pagination (default: 0)
    - limit: Maximum number of records to return (default: 100)
    
    **Returns:**
    List of users belonging to the specified tenant
    """
    from app.models.user import UserRole
    
    # Check permissions: non-super-admins can only view users from their own tenant
    if current_user.role != UserRole.SUPER_ADMIN and current_user.tenant_id != tenant_id:
        logger.warning(f"User {current_user.id} attempted to access users from tenant {tenant_id} without permission")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view users from your own tenant"
        )
    
    logger.info(f"User {current_user.id} ({current_user.role}) fetching users for tenant {tenant_id}")
    users = UserService.get_users_by_tenant_id(db, tenant_id=tenant_id, skip=skip, limit=limit)
    logger.info(f"Found {len(users)} users for tenant {tenant_id}")
    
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
    else:
        assign_user_to_tenant = AssignManagerService.get_assignments_by_manager(db, user.id)
        if not assign_user_to_tenant:
            UserService.delete_user(db, user)
        else:
            raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="The tenant manager was assigned in tenant.\n If you delete this user, please remove assign from tenant."
        )  

    
    # UserService.delete_user(db, user)
    return None


@router.put("/{user_id}/assign-tenant/{tenant_id}", response_model=UserResponse)
def assign_user_to_tenant(
    user_id: int,
    tenant_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Assign a user to a tenant (admin only)
    
    Updates the user's tenant_id to link them as a manager for the specified tenant.
    This is typically used to assign tenant managers (super_admin or tenant_admin roles) to tenants.
    """
    from app.services.tenant import TenantService
    
    # Get user
    user = UserService.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Get tenant
    tenant = TenantService.get_tenant_by_id(db, tenant_id)
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant not found"
        )
    
    # Check if user can be assigned (should be super_admin or tenant_admin)
    from app.models.user import UserRole
    if user.role not in [UserRole.SUPER_ADMIN, UserRole.TENANT_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only users with super_admin or tenant_admin roles can be assigned as managers"
        )
    
    # Assign user to tenant
    user.tenant_id = tenant_id
    db.commit()
    db.refresh(user)
    
    logger.info(f"User {user_id} assigned to tenant {tenant_id}")
    return user


@router.delete("/{user_id}/unassign-tenant", response_model=UserResponse)
def unassign_user_from_tenant(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Unassign a user from their tenant (admin only)

    Sets the user's tenant_id to NULL, removing their manager assignment.
    """
    user = UserService.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Unassign user from tenant
    user.tenant_id = None
    db.commit()
    db.refresh(user)

    logger.info(f"User {user_id} unassigned from tenant")
    return user


@router.get("/globalManager/my-managed-users", response_model=List[UserResponse])
def get_my_managed_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all users from tenants managed by the current user (tenant managers only)

    **Authentication Required:** Yes (Bearer Token)

    **Permissions:**
    - tenant managers (users with tenant_admin or super_admin role) can view users from all tenants they manage
    - Regular users can only access users from their own tenant

    **Query Parameters:**
    - skip: Number of records to skip for pagination (default: 0)
    - limit: Maximum number of records to return (default: 100)

    **Returns:**
    List of users from all tenants managed by the current user
    """
    from app.models.user import UserRole
    from app.models.assign_manager import AssignManager

    # Check if user is a manager (has tenant_admin or super_admin role)
    if current_user.role not in [UserRole.TENANT_ADMIN, UserRole.SUPER_ADMIN]:
        logger.warning(f"User {current_user.id} attempted to access managed users without manager permissions")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You need manager permissions to view users from managed tenants"
        )

    # Get all tenant IDs that this manager has access to
    if current_user.role == UserRole.SUPER_ADMIN:
        # Super admins can access all tenants
        managed_tenant_ids = db.query(AssignManager.tenant_id).all()
        managed_tenant_ids = [tenant_id for (tenant_id,) in managed_tenant_ids]
    else:
        # Tenant admins can only access tenants they're assigned to
        assignments = db.query(AssignManager).filter(
            AssignManager.global_manager_id == current_user.id
        ).all()

        if not assignments:
            logger.info(f"Manager {current_user.id} has no tenant assignments")
            return []

        managed_tenant_ids = [assignment.tenant_id for assignment in assignments]

    if not managed_tenant_ids:
        logger.info(f"Manager {current_user.id} has no managed tenants")
        return []

    logger.info(f"Manager {current_user.id} fetching users from {len(managed_tenant_ids)} managed tenants: {managed_tenant_ids}")

    # Get all users from managed tenants
    users = UserService.get_users_from_multiple_tenants(
        db, tenant_ids=managed_tenant_ids, skip=skip, limit=limit
    )

    logger.info(f"Found {len(users)} users across {len(managed_tenant_ids)} managed tenants")
    return users

# cloudflare webhook endpoint
# {
# 	'name': 'ligstream-webhook', 
# 	'text': 'Notification type: Stream Live Input\nInput ID: 99b36e6cd8d86987e5643558df0928b1\nEvent type: live_input.disconnected\nUpdated at: 2025-10-24T13:41:58.719612102Z', 
# 	'data': {
# 		'event_type': 'live_input.disconnected', 
# 		'input_id': '99b36e6cd8d86987e5643558df0928b1', 
# 		'notification_name': 'Stream Live Input', 
# 		'updated_at': '2025-10-24T13:41:58.719612102Z'
# 	}, 
# 	'ts': 1761313320, 
# 	'policy_id': '0d36e1e1478b4753810ad434f9c8d045', 
# 	'policy_name': 'ligstream-webhook', 
# 	'alert_type': 'stream_live_notifications'
# }

@router.put("/admin/password")
def update_admin_password( 
    password: str,
    email: Optional[str] = None, 
    db: Session = Depends(get_db)
):
    """
    Update username and password for a user with admin role
    
    **Query Parameters:**
    - admin_role: Role of the admin user (super_admin or tenant_admin) (required)
    - password: New password (minimum 8 characters) (required)
    - email: Email of the admin user to update (optional, used to find user if multiple admins with same role)
    - username: New username to set (optional, if not provided, username won't be updated)
    
    **Returns:**
    Success message with updated user information
    
    **Errors:**
    - 404: Admin user with specified role (and email if provided) not found
    - 400: Invalid input data or username already taken
    """
    try: 
        role_enum = "super_admin"
        
        # Validate password length
        if len(password) < 8:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must be at least 8 characters long"
            )
        
        # Find user by role (and email if provided)
        query = db.query(User).filter(User.role == role_enum) 
        user = query.first()
         
        
        # If email is provided, check if it's already taken and update it
        if email:
            if len(email) < 3 or len(email) > 50:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="email must be between 3 and 50 characters long"
                )
            
            # Check if new email is already taken by another user
            existing_user = db.query(User).filter(
                User.email == email,
                User.id != user.id
            ).first()
            
            if existing_user:
                logger.warning(f"email '{email}' is already taken")
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"email '{email}' is already taken"
                )
            
            user.email = email
        
        # Hash the new password
        hashed_password = AuthService.get_password_hash(password)
        user.hashed_password = hashed_password
        
        db.commit()
        db.refresh(user)
        
        logger.info(f"Password updated for admin user: {user.id} (role: {user.role}, email: {user.email})")
        
        return {
            "success": True,
            "message": f"Password updated successfully for admin user with role '{user.role}'",
            "user_id": user.id,
            "email": user.email, 
            "role": user.role
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating admin password: {e}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update password: {str(e)}"
        )


@router.get("/admin/cloudflare-settings", response_model=CloudflareSettingsResponse)
def get_cloudflare_settings(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Get Cloudflare API settings
    
    **Authentication Required:** Yes (Admin only)
    
    **Returns:**
    Cloudflare settings with api_token and account_id
    
    **Errors:**
    - 404: Cloudflare settings not found (should be auto-created during seeding)
    - 401: Not authenticated
    - 403: Not an admin
    """
    try:
        cloudflare_settings = db.query(Cloudflare).first()
        
        if not cloudflare_settings:
            # Auto-create if doesn't exist (shouldn't happen in normal operation)
            logger.warning("Cloudflare settings not found, creating new record")
            cloudflare_settings = Cloudflare(
                api_token=None,
                account_id=None
            )
            db.add(cloudflare_settings)
            db.commit()
            db.refresh(cloudflare_settings)
        
        logger.info(f"Cloudflare settings retrieved by admin user")
        return cloudflare_settings
        
    except Exception as e:
        logger.error(f"Error retrieving Cloudflare settings: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve Cloudflare settings: {str(e)}"
        )


@router.put("/admin/cloudflare-settings", response_model=CloudflareSettingsResponse)
def update_cloudflare_settings(
    settings_data: CloudflareSettingsUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin)
):
    """
    Update Cloudflare API settings
    
    **Authentication Required:** Yes (Admin only)
    
    **Request Body:**
    - api_token: Cloudflare API token (optional)
    - account_id: Cloudflare account ID (optional)
    
    **Returns:**
    Updated Cloudflare settings
    
    **Errors:**
    - 404: Cloudflare settings not found
    - 401: Not authenticated
    - 403: Not an admin
    - 400: Invalid input data
    """
    try:
        cloudflare_settings = db.query(Cloudflare).first()
        
        if not cloudflare_settings:
            # Auto-create if doesn't exist
            logger.warning("Cloudflare settings not found, creating new record")
            cloudflare_settings = Cloudflare(
                api_token=settings_data.api_token,
                account_id=settings_data.account_id
            )
            db.add(cloudflare_settings)
        else:
            # Update existing record
            if settings_data.api_token is not None:
                cloudflare_settings.api_token = settings_data.api_token
            if settings_data.account_id is not None:
                cloudflare_settings.account_id = settings_data.account_id
        
        db.commit()
        db.refresh(cloudflare_settings)
        
        logger.info(f"Cloudflare settings updated by admin user")
        
        return cloudflare_settings
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating Cloudflare settings: {e}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update Cloudflare settings: {str(e)}"
        )


@router.post("/webhook/cloudflare")
async def cloudflare_webhook(request: Request, db: Session = Depends(get_db)):
    try:
        payload = await request.json()
        input_id = payload["data"]["input_id"]
        event_type = payload["data"]["event_type"] 
        
        logger.info(f"Webhook received: {payload}")
        
        if not input_id or not event_type:
            logger.error(f"Missing required fields in webhook payload: input_id={input_id}, event_type={event_type}")
            raise HTTPException(status_code=400, detail="Missing required fields")
        
        # Find the output stream by input_uid
        output_stream = db.query(OutputStream).filter(OutputStream.input_uid == input_id).first()
        
        if not output_stream:
            logger.warning(f"Output stream not found for input_id: {input_id}")
            return {"success": False, "message": "Output stream not found"}
        
        # Update status based on event type
        if event_type == "live_input.connected":
            output_stream.status = True
            logger.info(f"Updated output stream {output_stream.id} status to True (connected)")
        elif event_type == "live_input.disconnected":
            output_stream.status = False
            logger.info(f"Updated output stream {output_stream.id} status to False (disconnected)")
        else:
            logger.warning(f"Unknown event type: {event_type}")
            return {"success": False, "message": f"Unknown event type: {event_type}"}
        
        db.commit()
        db.refresh(output_stream)

        # # Get protocol and status values from output_stream
        # protocol = output_stream.protocol
        # logger.info(f"Retrieved output stream {output_stream.id}: protocol={protocol}, status={status}")

        # if protocol == "WEBRTC":
        #     asyncio.create_task(manager.broadcast({
        #         "event": "stream_status_changed",
        #         "stream_id": output_stream.input_uid,
        #         "status": output_stream.status,
        #         "tenant_id": output_stream.tenant_id
        #     }))
        # elif protocol == "HLS":
        #     asyncio.create_task(manager.broadcast({
        #         "event": "stream_status_changed",
        #         "stream_id": output_stream.input_uid,
        #         "status": output_stream.status,
        #         "tenant_id": output_stream.tenant_id
        #     }))
        # Broadcast status change via WebSocket
        asyncio.create_task(manager.broadcast({
            "event": "stream_status_changed",
            "stream_id": output_stream.input_uid,
            "status": output_stream.status,
            "tenant_id": output_stream.tenant_id
        }))
        logger.info(f"Broadcasted stream status change via WebSocket for stream {output_stream.id}")
         
        return {"success": True, "message": f"Updated output stream {output_stream.id} status"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing webhook: {e}")
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
