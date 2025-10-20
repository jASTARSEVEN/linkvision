"""
Tenant service for multi-tenancy
"""
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.tenant import Tenant
from app.schemas.tenant import TenantCreate, TenantUpdate
from app.models.assign_manager import AssignManager
from app.models.user import User 
from app.models.stream import Stream
from app.models.output_stream import OutputStream
from app.services.stream import StreamService


class TenantService:
    """Service for managing tenants"""
    
    @staticmethod
    def create_tenant(db: Session, tenant_data: TenantCreate) -> Tenant:
        """Create a new tenant"""
        # Check if name or slug already exists
        existing_name = db.query(Tenant).filter(Tenant.name == tenant_data.name).first()
        if existing_name:
            raise ValueError("Tenant name already exists")
        
        existing_slug = db.query(Tenant).filter(Tenant.slug == tenant_data.subdomain).first()
        if existing_slug:
            raise ValueError("Tenant subdomain already exists")
        
        # Create tenant
        tenant = Tenant(
            name=tenant_data.name,
            slug=tenant_data.subdomain,
            description=tenant_data.description,
            is_active=(tenant_data.status == "active"),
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
    def get_tenants_with_user_counts(db: Session):
        """Return tenants with user counts"""
        return db.query(
            Tenant.id,
            Tenant.name,
            Tenant.slug,
            Tenant.description,
            Tenant.is_active,
            Tenant.max_users,
            Tenant.max_streams,
            Tenant.max_concurrent_streams,
            Tenant.settings,
            Tenant.created_at,
            Tenant.updated_at,
            func.count(func.distinct(User.id)).label("user_count"),
            func.count(func.distinct(Stream.id)).label("stream_count")
        ).outerjoin(User, Tenant.id == User.tenant_id)\
        .outerjoin(Stream, Tenant.id == Stream.tenant_id)\
        .group_by(Tenant.id)\
        .order_by(Tenant.id)\
        .all()

    @staticmethod
    def update_tenant(db: Session, tenant: Tenant, tenant_data: TenantUpdate) -> Tenant:
        """Update a tenant"""
        update_data = tenant_data.model_dump(exclude_unset=True)
        
        # Map subdomain to slug
        if 'subdomain' in update_data:
            update_data['slug'] = update_data.pop('subdomain')
            # Check if slug already exists (excluding current tenant)
            existing_slug = db.query(Tenant).filter(
                Tenant.slug == update_data['slug'],
                Tenant.id != tenant.id
            ).first()
            if existing_slug:
                raise ValueError("Tenant subdomain already exists")
        
        # Map status to is_active
        if 'status' in update_data:
            update_data['is_active'] = (update_data.pop('status') == 'active')
        
        for field, value in update_data.items():
            setattr(tenant, field, value)
        
        db.commit()
        db.refresh(tenant)
        
        return tenant
    
    @staticmethod
    def delete_tenant(db: Session, tenant: Tenant, assignManagers: List[AssignManager]) -> None:
        """Delete a tenant and clean up related data"""
        # 1) Delete streams belonging to this tenant (will cascade to sessions)
        streams = db.query(Stream).filter(Stream.tenant_id == tenant.id).all()
        for stream in streams:
            # Use StreamService to also remove Cloudflare live inputs and related output streams
            try:
                StreamService.delete_stream(db, stream)
            except Exception as e:
                # If Cloudflare deletion fails, continue cleanup but log the error
                print(f"⚠️ Failed to delete stream {stream.id} (input_uid={stream.input_uid}) from Cloudflare: {e}")

        # 2) Delete output streams belonging to this tenant
        output_streams = db.query(OutputStream).filter(OutputStream.tenant_id == tenant.id).all()
        for output_stream in output_streams:
            db.delete(output_stream)

        # 3) Remove manager assignments for this tenant
        for assignManager in assignManagers:
            db.delete(assignManager)

        # 4) Detach users from this tenant (set tenant_id to NULL)
        users = db.query(User).filter(User.tenant_id == tenant.id).all()
        for user in users:
            user.tenant_id = None

        # 5) Finally delete the tenant
        db.delete(tenant)

        db.commit()
    
    @staticmethod
    def get_tenant_counts(db: Session, tenant: Tenant) -> tuple[int, int]:
        """Get user and stream counts for a tenant"""
        from app.models.user import User
        from app.models.stream import Stream
        
        user_count = db.query(User).filter(User.tenant_id == tenant.id).count()
        stream_count = db.query(Stream).filter(Stream.tenant_id == tenant.id).count()
        
        return user_count, stream_count

    @staticmethod
    def get_tenants_with_counts_for_manager(db: Session, manager_id: int):
        """Return tenants with user and stream counts for a specific manager"""
        from app.models.assign_manager import AssignManager
        
        return db.query(
            Tenant.id,
            Tenant.name,
            Tenant.slug,
            Tenant.description,
            Tenant.is_active,
            Tenant.max_users,
            Tenant.max_streams,
            Tenant.max_concurrent_streams,
            Tenant.settings,
            Tenant.created_at,
            Tenant.updated_at,
            func.count(func.distinct(User.id)).label("user_count"),
            func.count(func.distinct(Stream.id)).label("stream_count")
        ).join(AssignManager, Tenant.id == AssignManager.tenant_id)\
        .filter(AssignManager.global_manager_id == manager_id)\
        .outerjoin(User, Tenant.id == User.tenant_id)\
        .outerjoin(Stream, Tenant.id == Stream.tenant_id)\
        .group_by(Tenant.id)\
        .order_by(Tenant.id)\
        .all()

