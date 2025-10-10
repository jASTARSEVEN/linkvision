"""
Authentication API routes
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.user import UserCreate, UserLogin, UserResponse, Token
from app.services.auth import AuthService
from app.services.user import UserService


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

