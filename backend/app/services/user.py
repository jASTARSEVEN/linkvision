"""
User service
"""
import string
from typing import List, Optional
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.user_tenant import UserTenant
from app.models.assign_manager import AssignManager
from app.schemas.user import UserCreate, UserUpdate
from app.services.auth import AuthService
from app.services.user_tenant import UserTenantService
from app.services.tenant import TenantService
from app.services.assign_manager import AssignManagerService


class UserService:
    """Service for managing users"""
    
    @staticmethod
    def create_user(db: Session, user_data: UserCreate) -> User:
        """Create a new user"""
        # Check if email already exists
        existing_user = db.query(User).filter(User.email == user_data.email).first()
        if existing_user:
            raise ValueError("Email already registered")

        # Check if username already exists
        existing_username = db.query(User).filter(User.username == user_data.username).first()
        if existing_username:
            raise ValueError("Username already taken")

        # Validate tenant exists if tenant_id is provided
        if user_data.tenant_id:
            tenant = TenantService.get_tenant_by_id(db, user_data.tenant_id)
            if not tenant:
                raise ValueError(f"Tenant with ID {user_data.tenant_id} not found")

        # Hash password
        hashed_password = AuthService.get_password_hash(user_data.password)

        # Create user
        user = User(
            email=user_data.email,
            username=user_data.username,
            full_name=user_data.full_name,
            hashed_password=hashed_password,
            role=user_data.role if user_data.role else UserRole.USER, 
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        # Create UserTenant assignment if tenant_id is provided
        if user_data.tenant_id:
            try:
                UserTenantService.invite_user_to_tenant(db, user.id, user_data.tenant_id)
                AssignManagerService.get_managers_for_tenant(db, user_data.tenant_id)
            except ValueError as e:
                # If UserTenant creation fails, rollback and delete the user
                db.rollback()
                db.delete(user)
                db.commit()
                raise ValueError(f"Failed to assign user to tenant: {str(e)}")

        return user
    
    @staticmethod
    def get_user_by_id(db: Session, user_id: int) -> Optional[User]:
        """Get user by ID"""
        return db.query(User).filter(User.id == user_id).first() 

    @staticmethod
    def get_users_by_tenant_id(db: Session, tenant_id: int, skip: int = 0, limit: int = 100) -> List[User]:
        """Get all users by tenant ID with pagination"""
        query = db.query(User).join(UserTenant, User.id == UserTenant.user_id).filter(
            UserTenant.tenant_id == tenant_id
        ).distinct()
        return query.offset(skip).limit(limit).all()

    @staticmethod
    def get_user_by_email(db: Session, email: str) -> Optional[User]:
        """Get user by email"""
        return db.query(User).filter(User.email == email).first()
    
    @staticmethod
    def get_users(db: Session, skip: int = 0, limit: int = 100, role: Optional[UserRole] = None) -> List[User]:
        """Get all users with pagination, optionally filtered by role"""
        query = db.query(User)
        
        if role is not None:
            query = query.filter(User.role.in_(role))
        
        return query.offset(skip).limit(limit).all()
    
    @staticmethod
    def get_users_by_role(db: Session, role: UserRole, skip: int = 0, limit: int = 100) -> List[User]:
        """Get users filtered by role"""
        return db.query(User).filter(User.role == role).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_available_managers(db: Session, skip: int = 0, limit: int = 100) -> List[User]:
        """
        Get users who can be assigned as managers
        Returns users with tenant_admin role who have no tenant assignments
        """
        return (
            db.query(User)
            .outerjoin(AssignManager, AssignManager.global_manager_id == User.id)
            .filter(
                User.role == UserRole.TENANT_ADMIN,
                AssignManager.id.is_(None)
            )
            .offset(skip)
            .limit(limit)
            .all()
        )
    
    @staticmethod
    def search_users(
        db: Session, 
        query: str, 
        skip: int = 0, 
        limit: int = 100,
        tenant_id: Optional[int] = None,
        current_user_role: Optional[UserRole] = None
    ) -> List[User]:
        """
        Search users by name, email, or username
        
        Args:
            db: Database session
            query: Search query string
            skip: Number of records to skip (pagination)
            limit: Maximum number of records to return
            tenant_id: Optional tenant_id to filter users by tenant
            current_user_role: Role of the user performing the search
            
        Returns:
            List of users matching the search criteria
            
        Role-based filtering:
            - super_admin: Can see all users
            - tenant_admin: Can only see users with role='user'
            - user: Can see users based on tenant filtering
        """
        search_filter = f"%{query.lower()}%"
        
        base_query = db.query(User).filter(
            (User.email.ilike(search_filter)) |
            (User.username.ilike(search_filter)) |
            (User.full_name.ilike(search_filter))
        )
        
        # Filter by tenant if specified
        if tenant_id is not None:
            base_query = base_query.join(UserTenant, User.id == UserTenant.user_id).filter(
                UserTenant.tenant_id == tenant_id
            ).distinct()
        
        # Role-based filtering
        if current_user_role == UserRole.TENANT_ADMIN:
            # Tenant admins can only see users with role='user'
            base_query = base_query.filter(User.role == UserRole.USER)
        # super_admin can see all users (no additional filter needed)
        
        return base_query.offset(skip).limit(limit).all()
    
    @staticmethod
    def update_user(db: Session, user: User, user_data: UserUpdate) -> User:
        """Update a user"""
        update_data = user_data.model_dump(exclude_unset=True)
        
        print("####MFA@@@ update_user update_data", update_data);
        # Handle password separately
        if "password" in update_data:
            update_data["hashed_password"] = AuthService.get_password_hash(
                update_data.pop("password")
            )
        if "mfa_enabled" in update_data:
            if update_data["mfa_enabled"] is False: 
                user.mfa_enabled = False
                user.mfa_registered_at = None
                user.mfa_secret = None 
        
        for field, value in update_data.items():
            setattr(user, field, value)
        
        db.commit()
        db.refresh(user)
        
        return user
    
    @staticmethod
    def delete_user(db: Session, user: User) -> None:
        """Delete a user"""
        db.delete(user)
        db.commit()

    @staticmethod
    def get_users_from_multiple_tenants(
        db: Session,
        tenant_ids: List[int],
        skip: int = 0,
        limit: int = 100
    ) -> List[User]:
        """
        Get users from multiple tenants

        Args:
            db: Database session
            tenant_ids: List of tenant IDs to get users from
            skip: Number of records to skip (pagination)
            limit: Maximum number of records to return

        Returns:
            List of users from the specified tenants
        """
        if not tenant_ids:
            return []

        # Get users from all specified tenants
        # Users can belong to tenants in two ways:
        # 1. Through primary tenant_id field
        # 2. Through user_tenants relationship
        query = (
            db.query(User)
            .outerjoin(UserTenant, User.id == UserTenant.user_id)
            .filter(
                or_(
                    User.tenant_id.in_(tenant_ids),
                    UserTenant.tenant_id.in_(tenant_ids)
                ),
                User.role == UserRole.USER  # Only regular users, not managers
            )
            .distinct()
        )

        return query.offset(skip).limit(limit).all()

