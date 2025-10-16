"""
AssignManager service for business logic
"""
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.assign_manager import AssignManager
from app.models.user import User, UserRole
from app.models.tenant import Tenant
from app.schemas.assign_manager import AssignManagerCreate


class AssignManagerService:
    """Service for managing tenant-manager assignments"""
    
    @staticmethod
    def create_assignment(db: Session, assignment_data: AssignManagerCreate) -> AssignManager:
        """
        Create a new manager assignment
        
        Args:
            db: Database session
            assignment_data: Assignment creation data
            
        Returns:
            Created AssignManager instance
            
        Raises:
            ValueError: If validation fails or assignment already exists
        """
        # Validate tenant exists
        tenant = db.query(Tenant).filter(Tenant.id == assignment_data.tenant_id).first()
        if not tenant:
            raise ValueError(f"Tenant with ID {assignment_data.tenant_id} not found")
        
        # Validate user exists and has appropriate role
        manager = db.query(User).filter(User.id == assignment_data.global_manager_id).first()
        if not manager:
            raise ValueError(f"User with ID {assignment_data.global_manager_id} not found")
        
        # Check if user has manager role (super_admin or tenant_admin)
        if manager.role not in [UserRole.SUPER_ADMIN, UserRole.TENANT_ADMIN]:
            raise ValueError(f"User must have super_admin or tenant_admin role to be assigned as manager")
        
        # Check if assignment already exists
        # Block multiple managers per tenant
        tenant_manager_count = db.query(AssignManager).filter(
            AssignManager.tenant_id == assignment_data.tenant_id
        ).count()
        if tenant_manager_count > 0:
            raise ValueError("This Tenant already have tenant manager")

        # Allow clearer message if the exact pair already exists
        existing = db.query(AssignManager).filter(
            AssignManager.tenant_id == assignment_data.tenant_id,
            AssignManager.global_manager_id == assignment_data.global_manager_id
        ).first()
        
        if existing:
            raise ValueError("This manager is already assigned to this tenant")
        
        # Create assignment
        assignment = AssignManager(
            tenant_id=assignment_data.tenant_id,
            global_manager_id=assignment_data.global_manager_id
        )
        
        try:
            db.add(assignment)
            db.commit()
            db.refresh(assignment)
            return assignment
        except IntegrityError as e:
            db.rollback()
            raise ValueError(f"Failed to create assignment: {str(e)}")
    
    @staticmethod
    def get_assignment_by_id(db: Session, assignment_id: int) -> Optional[AssignManager]:
        """Get assignment by ID"""
        return db.query(AssignManager).filter(AssignManager.id == assignment_id).first()
    
    @staticmethod
    def get_assignments_by_tenant(db: Session, tenant_id: int) -> List[AssignManager]:
        """Get all manager assignments for a specific tenant"""
        return db.query(AssignManager).filter(
            AssignManager.tenant_id == tenant_id
        ).all()
    
    @staticmethod
    def get_assignments_by_manager(db: Session, manager_id: int) -> List[AssignManager]:
        """Get all tenant assignments for a specific manager"""
        return db.query(AssignManager).filter(
            AssignManager.global_manager_id == manager_id
        ).all()
    
    @staticmethod
    def get_managers_for_tenant(db: Session, tenant_id: int) -> List[User]:
        """Get all managers assigned to a specific tenant"""
        assignments = db.query(AssignManager).filter(
            AssignManager.tenant_id == tenant_id
        ).all()
        
        manager_ids = [assignment.global_manager_id for assignment in assignments]
        
        if not manager_ids:
            return []
        
        return db.query(User).filter(User.id.in_(manager_ids)).all()
    
    @staticmethod
    def get_tenants_for_manager(db: Session, manager_id: int) -> List[Tenant]:
        """Get all tenants assigned to a specific manager"""
        assignments = db.query(AssignManager).filter(
            AssignManager.global_manager_id == manager_id
        ).all()
        
        tenant_ids = [assignment.tenant_id for assignment in assignments]
        
        if not tenant_ids:
            return []
        
        return db.query(Tenant).filter(Tenant.id.in_(tenant_ids)).all()
    
    @staticmethod
    def delete_assignment(db: Session, assignment_id: int) -> bool:
        """
        Delete a manager assignment
        
        Args:
            db: Database session
            assignment_id: ID of the assignment to delete
            
        Returns:
            True if deleted, False if not found
        """
        assignment = db.query(AssignManager).filter(
            AssignManager.id == assignment_id
        ).first()
        
        if not assignment:
            return False
        
        db.delete(assignment)
        db.commit()
        return True
    
    @staticmethod
    def delete_assignment_by_ids(
        db: Session, 
        tenant_id: int, 
        manager_id: int
    ) -> bool:
        """
        Delete a manager assignment by tenant_id and manager_id
        
        Args:
            db: Database session
            tenant_id: ID of the tenant
            manager_id: ID of the manager
            
        Returns:
            True if deleted, False if not found
        """
        assignment = db.query(AssignManager).filter(
            AssignManager.tenant_id == tenant_id,
            AssignManager.global_manager_id == manager_id
        ).first()
        
        if not assignment:
            return False
        
        db.delete(assignment)
        db.commit()
        return True
    
    @staticmethod
    def get_all_assignments(
        db: Session, 
        skip: int = 0, 
        limit: int = 100
    ) -> List[AssignManager]:
        """Get all manager assignments with pagination"""
        return db.query(AssignManager).offset(skip).limit(limit).all()

