"""
Database seeding utilities
"""
import logging
from sqlalchemy.orm import Session
from passlib.context import CryptContext

from app.database import SessionLocal
from app.models.user import User, UserRole
from app.models.tenant import Tenant
from app.models.cloudflare_token import Cloudflare

logger = logging.getLogger(__name__)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Hash a password"""
    return pwd_context.hash(password)


def create_super_admin(
    db: Session,
    email: str = "admin@ligstream.com",
    username: str = "admin",
    password: str = "admin123",
    full_name: str = "Super Administrator"
) -> User:
    """
    Create or update super admin user
    
    Args:
        db: Database session
        email: Admin email (default: admin@ligstream.com)
        username: Admin username (default: admin)
        password: Admin password (default: admin123)
        full_name: Admin full name
    
    Returns:
        User object
    """
    # Check if super admin already exists
    existing_admin = db.query(User).filter(
        User.email == email
    ).first()
    
    if existing_admin:
        logger.info(f"✅ Super admin already exists: {email}")
        logger.info(f"   Username: {existing_admin.username}")
        logger.info(f"   Role: {existing_admin.role}")
        return existing_admin
    
    # Create super admin
    hashed_password = hash_password(password)
    
    super_admin = User(
        email=email,
        username=username,
        hashed_password=hashed_password,
        full_name=full_name,
        role=UserRole.SUPER_ADMIN,
        is_active=True,
        is_verified=True,
        mfa_enabled=False,
        tenant_id=None  # Super admin has no tenant
    )
    
    db.add(super_admin)
    db.commit()
    db.refresh(super_admin)
    
    logger.info(f"✅ Super admin created successfully!")
    logger.info(f"   Email: {email}")
    logger.info(f"   Username: {username}")
    logger.info(f"   Password: {password}")
    logger.info(f"   Role: {UserRole.SUPER_ADMIN}")
    
    return super_admin


def create_demo_tenant(
    db: Session,
    name: str = "Demo Tenant",
    description: str = "Demo tenant for testing"
) -> Tenant:
    """
    Create or get demo tenant
    
    Args:
        db: Database session
        name: Tenant name
        description: Tenant description
    
    Returns:
        Tenant object
    """
    # Check if tenant exists
    existing_tenant = db.query(Tenant).filter(
        Tenant.name == name
    ).first()
    
    if existing_tenant:
        logger.info(f"✅ Tenant already exists: {name}")
        return existing_tenant
    
    # Create tenant
    tenant = Tenant(
        name=name,
        description=description,
        is_active=True,
        max_users=100,
        max_streams=50,
        max_concurrent_streams=10,
        settings={}
    )
    
    db.add(tenant)
    db.commit()
    db.refresh(tenant)
    
    logger.info(f"✅ Demo tenant created: {name}")
    
    return tenant


def create_tenant_admin(
    db: Session,
    tenant: Tenant,
    email: str = "manager@demo.com",
    username: str = "manager",
    password: str = "manager123",
    full_name: str = "Demo Manager"
) -> User:
    """
    Create or update tenant admin user
    
    Args:
        db: Database session
        tenant: Tenant object
        email: Manager email
        username: Manager username
        password: Manager password
        full_name: Manager full name
    
    Returns:
        User object
    """
    # Check if user exists
    existing_user = db.query(User).filter(
        User.email == email
    ).first()
    
    if existing_user:
        logger.info(f"✅ Tenant admin already exists: {email}")
        return existing_user
    
    # Create tenant admin
    hashed_password = hash_password(password)
    
    tenant_admin = User(
        email=email,
        username=username,
        hashed_password=hashed_password,
        full_name=full_name,
        role=UserRole.TENANT_ADMIN,
        is_active=True,
        is_verified=True,
        mfa_enabled=False,
        tenant_id=tenant.id
    )
    
    db.add(tenant_admin)
    db.commit()
    db.refresh(tenant_admin)
    
    logger.info(f"✅ Tenant admin created successfully!")
    logger.info(f"   Email: {email}")
    logger.info(f"   Username: {username}")
    logger.info(f"   Password: {password}")
    logger.info(f"   Tenant: {tenant.name}")
    
    return tenant_admin


def create_demo_user(
    db: Session,
    tenant: Tenant,
    email: str = "user@demo.com",
    username: str = "demouser",
    password: str = "user123",
    full_name: str = "Demo User"
) -> User:
    """
    Create or update demo regular user
    
    Args:
        db: Database session
        tenant: Tenant object
        email: User email
        username: Username
        password: Password
        full_name: Full name
    
    Returns:
        User object
    """
    # Check if user exists
    existing_user = db.query(User).filter(
        User.email == email
    ).first()
    
    if existing_user:
        logger.info(f"✅ Demo user already exists: {email}")
        return existing_user
    
    # Create regular user
    hashed_password = hash_password(password)
    
    demo_user = User(
        email=email,
        username=username,
        hashed_password=hashed_password,
        full_name=full_name,
        role=UserRole.USER,
        is_active=True,
        is_verified=True,
        mfa_enabled=False,
        tenant_id=tenant.id
    )
    
    db.add(demo_user)
    db.commit()
    db.refresh(demo_user)
    
    logger.info(f"✅ Demo user created successfully!")
    logger.info(f"   Email: {email}")
    logger.info(f"   Username: {username}")
    logger.info(f"   Password: {password}")
    logger.info(f"   Tenant: {tenant.name}")
    
    return demo_user


def create_cloudflare_config(db: Session) -> Cloudflare:
    """
    Create or get Cloudflare configuration (only 1 record)
    
    Args:
        db: Database session
    
    Returns:
        Cloudflare object
    """
    # Check if Cloudflare config already exists
    existing_config = db.query(Cloudflare).first()
    
    if existing_config:
        logger.info(f"✅ Cloudflare config already exists (ID: {existing_config.id})")
        return existing_config
    
    # Create Cloudflare config with NULL values
    cloudflare_config = Cloudflare(
        api_token="NULL",
        account_id="NULL"
    )
    
    db.add(cloudflare_config)
    db.commit()
    db.refresh(cloudflare_config)
    
    logger.info(f"✅ Cloudflare config created with NULL values")
    
    return cloudflare_config


def seed_database(
    create_admin: bool = True,
    create_demo_data: bool = False,
    admin_email: str = "admin@ligstream.com",
    admin_username: str = "admin",
    admin_password: str = "admin123"
):
    """
    Seed the database with initial data
    
    Args:
        create_admin: Whether to create super admin
        create_demo_data: Whether to create demo tenant and users
        admin_email: Super admin email
        admin_username: Super admin username
        admin_password: Super admin password
    """
    db = SessionLocal()
    
    try:
        logger.info("🌱 Starting database seeding...")
        
        # Create Cloudflare config (always create, only 1 record)
        logger.info("\n📌 Creating Cloudflare Config...")
        cloudflare_config = create_cloudflare_config(db)
        
        # Create super admin
        if create_admin:
            logger.info("\n📌 Creating Super Admin...")
            super_admin = create_super_admin(
                db,
                email=admin_email,
                username=admin_username,
                password=admin_password
            )
        
        # Create demo data
        if create_demo_data:
            logger.info("\n📌 Creating Demo Data...")
            
            # Create demo tenant
            demo_tenant = create_demo_tenant(db)
            
            # Create tenant admin
            tenant_admin = create_tenant_admin(
                db,
                tenant=demo_tenant
            )
            
            # Create demo user
            demo_user = create_demo_user(
                db,
                tenant=demo_tenant
            )
        
        logger.info("\n✅ Database seeding completed successfully!")
        
        # Print summary
        logger.info("\n" + "=" * 60)
        logger.info("📋 SEED DATA SUMMARY")
        logger.info("=" * 60)
        
        logger.info("\n☁️  Cloudflare Config:")
        logger.info(f"   API Token:  NULL")
        logger.info(f"   Account ID: NULL")
        logger.info(f"   Note: Update these values via admin panel or database")
        
        if create_admin:
            logger.info("\n🔐 Super Admin Account:")
            logger.info(f"   Email:    {admin_email}")
            logger.info(f"   Username: {admin_username}")
            logger.info(f"   Password: {admin_password}")
            logger.info(f"   Role:     super_admin")
        
        if create_demo_data:
            logger.info("\n🏢 Demo Tenant:")
            logger.info(f"   Name: Demo Tenant")
            logger.info(f"   Slug: demo")
            
            logger.info("\n👤 Tenant Admin Account:")
            logger.info(f"   Email:    manager@demo.com")
            logger.info(f"   Username: manager")
            logger.info(f"   Password: manager123")
            logger.info(f"   Role:     tenant_admin")
            
            logger.info("\n👤 Demo User Account:")
            logger.info(f"   Email:    user@demo.com")
            logger.info(f"   Username: demouser")
            logger.info(f"   Password: user123")
            logger.info(f"   Role:     user")
        
        logger.info("\n" + "=" * 60)
        logger.info("⚠️  IMPORTANT: Change these passwords in production!")
        logger.info("=" * 60 + "\n")
        
        return True
        
    except Exception as e:
        logger.error(f"❌ Seeding failed: {str(e)}")
        logger.exception(e)
        db.rollback()
        return False
    finally:
        db.close()


def seed_admin_only(
    email: str = "admin@ligstream.com",
    username: str = "admin",
    password: str = "admin123"
):
    """
    Quick function to seed only super admin
    """
    return seed_database(
        create_admin=True,
        create_demo_data=False,
        admin_email=email,
        admin_username=username,
        admin_password=password
    )


def seed_all(
    admin_email: str = "admin@ligstream.com",
    admin_username: str = "admin",
    admin_password: str = "admin123"
):
    """
    Seed all data (admin + demo data)
    """
    return seed_database(
        create_admin=True,
        create_demo_data=True,
        admin_email=admin_email,
        admin_username=admin_username,
        admin_password=admin_password
    )

