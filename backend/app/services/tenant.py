"""
Tenant service for multi-tenancy
"""
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.tenant import Tenant
from app.schemas.tenant import TenantCreate, TenantUpdate


class TenantService:
    """Service for managing tenants"""
    
    @staticmethod
    def create_tenant(db: Session, tenant_data: TenantCreate) -> Tenant:
        """Create a new tenant"""
        # Check if name or slug already exists
        existing_name = db.query(Tenant).filter(Tenant.name == tenant_data.name).first()
        if existing_name:
            raise ValueError("Tenant name already exists")
        
        existing_slug = db.query(Tenant).filter(Tenant.slug == tenant_data.slug).first()
        if existing_slug:
            raise ValueError("Tenant slug already exists")
        
        # Create tenant
        tenant = Tenant(
            name=tenant_data.name,
            slug=tenant_data.slug,
            description=tenant_data.description,
            max_users=tenant_data.max_users,
            max_streams=tenant_data.max_streams,
            max_concurrent_streams=tenant_data.max_concurrent_streams,
            settings=tenant_data.settings
        )
        
        db.add(tenant)
        db.commit()
        db.refresh(tenant)
        
        return tenant
    
    @staticmethod
    def get_tenant_by_id(db: Session, tenant_id: int) -> Optional[Tenant]:
        """Get tenant by ID"""
        return db.query(Tenant).filter(Tenant.id == tenant_id).first()
    
    @staticmethod
    def get_tenant_by_slug(db: Session, slug: str) -> Optional[Tenant]:
        """Get tenant by slug"""
        return db.query(Tenant).filter(Tenant.slug == slug).first()
    
    @staticmethod
    def get_tenants(db: Session, skip: int = 0, limit: int = 100) -> List[Tenant]:
        """Get all tenants with pagination"""
        return db.query(Tenant).offset(skip).limit(limit).all()
    
    @staticmethod
    def update_tenant(db: Session, tenant: Tenant, tenant_data: TenantUpdate) -> Tenant:
        """Update a tenant"""
        update_data = tenant_data.model_dump(exclude_unset=True)
        
        for field, value in update_data.items():
            setattr(tenant, field, value)
        
        db.commit()
        db.refresh(tenant)
        
        return tenant
    
    @staticmethod
    def delete_tenant(db: Session, tenant: Tenant) -> None:
        """Delete a tenant"""
        db.delete(tenant)
        db.commit()

