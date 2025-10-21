"""
Authentication API routes
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from app.database import get_db
from app.schemas.user import UserCreate, UserLogin, UserResponse, Token, ImpersonationTokenRequest, ImpersonationTokenResponse, ImpersonationLoginRequest
from app.services.auth import AuthService
from app.services.user import UserService
from app.dependencies import get_current_user


router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user
    """
    try:
        user = UserService.create_user(db, user_data)
        return user
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """
    Login and get access token
    """
    print(f"🔐 Login attempt for: {credentials.email}")
    
    user = AuthService.authenticate_user(db, credentials.email, credentials.password)
    
    if not user:
        print(f"❌ Login failed for: {credentials.email}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    print(f"✅ User authenticated: {user.id} ({user.email}), role: {user.role}")
    
    # Create tokens - ensure role is converted to string
    role_value = user.role.value if hasattr(user.role, 'value') else str(user.role)
    
    access_token = AuthService.create_access_token(
        data={"sub": user.id, "email": user.email, "role": role_value}
    )
    refresh_token = AuthService.create_refresh_token(
        data={"sub": user.id}
    )
    
    print(f"✅ Tokens created for user {user.id}")
    
    return Token(access_token=access_token, refresh_token=refresh_token)


@router.post("/refresh", response_model=Token)
def refresh_token(token: str, db: Session = Depends(get_db)):
    """
    Refresh access token
    """
    token_data = AuthService.verify_token(token)
    
    if not token_data or not token_data.user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    
    user = UserService.get_user_by_id(db, token_data.user_id)
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )
    
    # Create new tokens
    access_token = AuthService.create_access_token(
        data={"sub": user.id, "email": user.email, "role": user.role}
    )
    refresh_token = AuthService.create_refresh_token(
        data={"sub": user.id}
    )
    
    return Token(access_token=access_token, refresh_token=refresh_token)


@router.post("/impersonate", response_model=ImpersonationTokenResponse)
def create_impersonation_token(
    request: ImpersonationTokenRequest,
    db: Session = Depends(get_db),
    current_user: UserResponse = Depends(get_current_user)
):
    """
    Create impersonation token for a target user
    Only super_admin and tenant_admin can impersonate users
    """
    print(f"🎭 Impersonation request from user {current_user.id} for user {request.target_user_id}")
    
    # Check if current user has permission to impersonate
    if current_user.role not in ["super_admin", "tenant_admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can impersonate users"
        )
    
    # Get target user
    target_user = UserService.get_user_by_id(db, request.target_user_id)
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target user not found"
        )
    
    if not target_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot impersonate inactive user"
        )
    
    # For tenant_admin, check if they can impersonate this user
    if current_user.role == "tenant_admin":
        # Tenant admin can only impersonate users in their tenant
        if target_user.tenant_id != current_user.tenant_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot impersonate users from other tenants"
            )
    
    # Create impersonation token
    role_value = target_user.role.value if hasattr(target_user.role, 'value') else str(target_user.role)
    
    impersonation_token = AuthService.create_impersonation_token(
        data={
            "sub": target_user.id,
            "email": target_user.email,
            "role": role_value,
            "impersonator_id": current_user.id
        }
    )
    
    print(f"✅ Impersonation token created for user {target_user.id}")
    
    return ImpersonationTokenResponse(
        impersonation_token=impersonation_token,
        target_user=target_user,
        expires_at=datetime.utcnow() + timedelta(hours=1)
    )


@router.post("/impersonate-login", response_model=Token)
def login_with_impersonation_token(
    request: ImpersonationLoginRequest,
    db: Session = Depends(get_db)
):
    """
    Login using impersonation token
    """
    print(f"🎭 Impersonation login attempt with token: {request.impersonation_token[:30]}...")
    
    # Verify impersonation token
    token_data = AuthService.verify_impersonation_token(request.impersonation_token)
    
    if not token_data or not token_data.user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid impersonation token"
        )
    
    # Get the target user
    user = UserService.get_user_by_id(db, token_data.user_id)
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )
    
    print(f"✅ Impersonation login successful for user {user.id}")
    
    # Create regular access and refresh tokens for the impersonated user
    role_value = user.role.value if hasattr(user.role, 'value') else str(user.role)
    
    access_token = AuthService.create_access_token(
        data={"sub": user.id, "email": user.email, "role": role_value}
    )
    refresh_token = AuthService.create_refresh_token(
        data={"sub": user.id}
    )
    
    return Token(access_token=access_token, refresh_token=refresh_token)

