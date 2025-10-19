"""
UserTenant service for managing user-tenant assignments
"""
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.user_tenant import UserTenant
from app.models.user import User
from app.models.tenant import Tenant


class UserTenantService:
    """Service for managing user-tenant assignments"""

    @staticmethod
    def invite_user_to_tenant(db: Session, user_id: int, tenant_id: int) -> UserTenant:
        """Invite a user to a tenant (create assignment)"""
        # Check if user exists
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ValueError(f"User with ID {user_id} not found")

        # Check if tenant exists
        tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
        if not tenant:
            raise ValueError(f"Tenant with ID {tenant_id} not found")

        # Check if assignment already exists
        existing_assignment = db.query(UserTenant).filter(
            UserTenant.user_id == user_id,
            UserTenant.tenant_id == tenant_id
        ).first()

        if existing_assignment:
            raise ValueError("User is already assigned to this tenant")

        # Create the assignment
        assignment = UserTenant(
            user_id=user_id,
            tenant_id=tenant_id
        )

        db.add(assignment)

        try:
            db.commit()
            db.refresh(assignment)
            return assignment
        except IntegrityError as e:
            db.rollback()
            if "unique_user_tenant_assignment" in str(e.orig):
                raise ValueError("User is already assigned to this tenant")
            raise ValueError("Failed to create user-tenant assignment")

    @staticmethod
    def remove_user_from_tenant(db: Session, user_id: int, tenant_id: int) -> bool:
        """Remove a user from a tenant"""
        assignment = db.query(UserTenant).filter(
            UserTenant.user_id == user_id,
            UserTenant.tenant_id == tenant_id
        ).first()

        if not assignment:
            raise ValueError("User is not assigned to this tenant")

        db.delete(assignment)
        db.commit()
        return True

    @staticmethod
    def get_user_tenants(db: Session, user_id: int) -> List[Tenant]:
        """Get all tenants a user is assigned to"""
        assignments = db.query(UserTenant).filter(UserTenant.user_id == user_id).all()
        return [assignment.tenant for assignment in assignments]

    @staticmethod
    def get_tenant_users(db: Session, tenant_id: int) -> List[User]:
        """Get all users assigned to a tenant"""
        assignments = db.query(UserTenant).filter(UserTenant.tenant_id == tenant_id).all()
        return [assignment.user for assignment in assignments]

    @staticmethod
    def get_assignment_by_id(db: Session, assignment_id: int) -> Optional[UserTenant]:
        """Get assignment by ID"""
        return db.query(UserTenant).filter(UserTenant.id == assignment_id).first()

    @staticmethod
    def get_all_assignments(db: Session, skip: int = 0, limit: int = 100) -> List[UserTenant]:
        """Get all user-tenant assignments with pagination"""
        return db.query(UserTenant).offset(skip).limit(limit).all()
