"""
Authentication service
"""
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.config import settings
from app.models.user import User
from app.schemas.user import TokenData


class AuthService:
    """Authentication and authorization service"""
    
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a password against its hash"""
        return AuthService.pwd_context.verify(plain_password, hashed_password)
    
    @staticmethod
    def get_password_hash(password: str) -> str:
        """Hash a password"""
        return AuthService.pwd_context.hash(password)
    
    @staticmethod
    def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
        """Create JWT access token"""
        to_encode = data.copy()
        
        # Convert 'sub' (user_id) to string - JWT requires string
        if 'sub' in to_encode:
            to_encode['sub'] = str(to_encode['sub'])
        
        # Convert role enum to string if present
        if 'role' in to_encode and hasattr(to_encode['role'], 'value'):
            to_encode['role'] = to_encode['role'].value
        
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(
                minutes=settings.access_token_expire_minutes
            )
        
        to_encode.update({"exp": expire, "type": "access"})
        
        print(f"🔐 Creating access token with data: {to_encode}")
        
        try:
            encoded_jwt = jwt.encode(
                to_encode,
                settings.secret_key,
                algorithm=settings.algorithm
            )
            print(f"✅ Token created successfully: {encoded_jwt[:50]}...")
            return encoded_jwt
        except Exception as e:
            print(f"❌ Error creating token: {type(e).__name__}: {str(e)}")
            raise
    
    @staticmethod
    def create_refresh_token(data: dict) -> str:
        """Create JWT refresh token"""
        to_encode = data.copy()
        
        # Convert 'sub' (user_id) to string - JWT requires string
        if 'sub' in to_encode:
            to_encode['sub'] = str(to_encode['sub'])
        
        expire = datetime.utcnow() + timedelta(days=settings.refresh_token_expire_days)
        to_encode.update({"exp": expire, "type": "refresh"})
        
        print(f"🔐 Creating refresh token with data: {to_encode}")
        
        try:
            encoded_jwt = jwt.encode(
                to_encode,
                settings.secret_key,
                algorithm=settings.algorithm
            )
            print(f"✅ Refresh token created successfully")
            return encoded_jwt
        except Exception as e:
            print(f"❌ Error creating refresh token: {type(e).__name__}: {str(e)}")
            raise
    
    @staticmethod
    def verify_token(token: str) -> Optional[TokenData]:
        """Verify and decode JWT token"""
        try:
            print(f"🔍 Attempting to decode token: {token[:30]}...")
            print(f"🔑 Using SECRET_KEY: {settings.secret_key[:10]}...")
            print(f"🔧 Using algorithm: {settings.algorithm}")
            
            payload = jwt.decode(
                token,
                settings.secret_key,
                algorithms=[settings.algorithm]
            )
            
            print(f"✅ Token decoded successfully!")
            print(f"📦 Payload: {payload}")
            
            # Extract data from payload
            user_id_str = payload.get("sub")
            email: str = payload.get("email")
            role: str = payload.get("role")
            if "impersonator_id" in payload:
                impersonator_id = payload.get("impersonator_id")
            else:
                impersonator_id = None
            
            print(f"👤 Extracted data (raw) - user_id: {user_id_str}, email: {email}, role: {role} impersonator_id: {impersonator_id}")
            
            if user_id_str is None:
                print("❌ user_id (sub) is None in token payload")
                return None
            
            # Convert user_id back to integer
            try:
                user_id = int(user_id_str)
                print(f"✅ Converted user_id to int: {user_id}")
            except (ValueError, TypeError) as e:
                print(f"❌ Failed to convert user_id to int: {e}")
                return None
            
            token_data = TokenData(user_id=user_id, email=email, role=role, impersonator_id=impersonator_id)
            print(f"✅ TokenData created: {token_data}")
            return token_data
            
        except JWTError as e:
            print(f"❌ JWTError occurred: {type(e).__name__}: {str(e)}")
            return None
        except Exception as e:
            print(f"❌ Unexpected error in verify_token: {type(e).__name__}: {str(e)}")
            return None
    
    @staticmethod
    def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
        """Authenticate user with email and password"""
        user = db.query(User).filter(User.email == email).first()
        
        if not user:
            return None
        
        if not AuthService.verify_password(password, user.hashed_password):
            return None
        
        if not user.is_active:
            return None
        
        # Update last login
        user.last_login = datetime.utcnow()
        db.commit()
        
        return user
    
    @staticmethod
    def create_impersonation_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
        """Create JWT impersonation token"""
        to_encode = data.copy()
        
        # Convert 'sub' (user_id) to string - JWT requires string
        if 'sub' in to_encode:
            to_encode['sub'] = str(to_encode['sub'])
        
        # Convert role enum to string if present
        if 'role' in to_encode and hasattr(to_encode['role'], 'value'):
            to_encode['role'] = to_encode['role'].value
        
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(hours=1)  # Impersonation tokens expire in 1 hour
        
        to_encode.update({"exp": expire, "type": "impersonation"})
        
        print(f"🔐 Creating impersonation token with data: {to_encode}")
        
        try:
            encoded_jwt = jwt.encode(
                to_encode,
                settings.secret_key,
                algorithm=settings.algorithm
            )
            print(f"✅ Impersonation token created successfully")
            return encoded_jwt
        except Exception as e:
            print(f"❌ Error creating impersonation token: {type(e).__name__}: {str(e)}")
            raise
    
    @staticmethod
    def verify_impersonation_token(token: str) -> Optional[TokenData]:
        """Verify and decode JWT impersonation token"""
        try:
            print(f"🔍 Attempting to decode impersonation token: {token[:30]}...")
            
            payload = jwt.decode(
                token,
                settings.secret_key,
                algorithms=[settings.algorithm]
            )
            
            # Check if this is an impersonation token
            if payload.get("type") != "impersonation":
                print("❌ Token is not an impersonation token")
                return None
            
            print(f"✅ Impersonation token decoded successfully!")
            print(f"📦 Payload: {payload}")
            
            # Extract data from payload
            user_id_str = payload.get("sub")
            email: str = payload.get("email")
            role: str = payload.get("role")
            impersonator_id = payload.get("impersonator_id")
            
            print(f"👤 Extracted data - user_id: {user_id_str}, email: {email}, role: {role}, impersonator_id: {impersonator_id}")
            
            if user_id_str is None:
                print("❌ user_id (sub) is None in token payload")
                return None
            
            # Convert user_id back to integer
            try:
                user_id = int(user_id_str)
                print(f"✅ Converted user_id to int: {user_id}")
            except (ValueError, TypeError) as e:
                print(f"❌ Failed to convert user_id to int: {e}")
                return None
            
            token_data = TokenData(user_id=user_id, email=email, role=role)
            # Store impersonator_id in token_data for reference
            token_data.impersonator_id = int(impersonator_id) if impersonator_id else None
            print(f"✅ TokenData created: {token_data}")
            return token_data
            
        except JWTError as e:
            print(f"❌ JWTError occurred: {type(e).__name__}: {str(e)}")
            return None
        except Exception as e:
            print(f"❌ Unexpected error in verify_impersonation_token: {type(e).__name__}: {str(e)}")
            return None

