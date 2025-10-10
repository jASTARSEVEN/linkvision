"""
Database management CLI utility
"""
import sys
import argparse
import logging
from sqlalchemy import inspect, text

# Setup path for imports
sys.path.insert(0, '.')

from app.database import engine, Base
from app.config import settings
from app.migrations import (
    run_migrations,
    create_migration,
    get_current_revision,
    downgrade_migration,
    show_migration_history
)
from app.seed import seed_database, seed_admin_only, seed_all

logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)


def check_tables():
    """Check which tables exist in the database"""
    inspector = inspect(engine)
    existing_tables = inspector.get_table_names()
    
    expected_tables = ['users', 'tenants', 'streams', 'stream_sessions']
    
    logger.info(f"🔍 Database: {settings.database_url.split('@')[1] if '@' in settings.database_url else settings.database_url}")
    logger.info(f"\n📊 Table Status:")
    
    for table in expected_tables:
        status = "✅ EXISTS" if table in existing_tables else "❌ MISSING"
        logger.info(f"  {table:20} {status}")
    
    if existing_tables:
        logger.info(f"\n📋 All existing tables: {', '.join(existing_tables)}")
    else:
        logger.info("\n📋 No tables found in database")
    
    return existing_tables


def drop_all_tables():
    """Drop all tables (careful!)"""
    response = input("⚠️  WARNING: This will DELETE ALL TABLES and DATA. Type 'yes' to confirm: ")
    if response.lower() != 'yes':
        logger.info("❌ Operation cancelled")
        return False
    
    logger.info("🗑️  Dropping all tables...")
    Base.metadata.drop_all(bind=engine)
    logger.info("✅ All tables dropped successfully")
    
    # Also need to drop alembic_version table
    try:
        with engine.connect() as conn:
            conn.execute(text("DROP TABLE IF EXISTS alembic_version"))
            conn.commit()
        logger.info("✅ Alembic version table dropped")
    except Exception as e:
        logger.warning(f"⚠️  Could not drop alembic_version: {e}")
    
    return True


def stamp_database(revision="head"):
    """Stamp database with a specific revision (without running migrations)"""
    logger.info(f"📌 Stamping database to revision: {revision}")
    from alembic import command
    from app.migrations import get_alembic_config
    
    try:
        alembic_cfg = get_alembic_config()
        command.stamp(alembic_cfg, revision)
        logger.info("✅ Database stamped successfully")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to stamp database: {e}")
        return False


def init_fresh_database():
    """Initialize a fresh database with migrations"""
    logger.info("🆕 Initializing fresh database...")
    
    # Check if tables exist
    existing_tables = check_tables()
    
    if existing_tables:
        logger.warning("\n⚠️  Tables already exist!")
        response = input("Do you want to drop all tables and recreate? (yes/no): ")
        if response.lower() != 'yes':
            logger.info("❌ Operation cancelled")
            return False
        
        if not drop_all_tables():
            return False
    
    # Run migrations
    logger.info("\n🔄 Running migrations...")
    try:
        run_migrations()
        logger.info("✅ Database initialized successfully with migrations")
        return True
    except Exception as e:
        logger.error(f"❌ Migration failed: {e}")
        return False


def show_status():
    """Show current migration status"""
    logger.info("📊 Migration Status")
    logger.info("=" * 50)
    
    # Check tables
    check_tables()
    
    # Check revision
    logger.info("\n🔄 Migration Revision:")
    revision_info = get_current_revision()
    
    if revision_info.get('error'):
        logger.error(f"❌ Error: {revision_info['error']}")
    else:
        logger.info(f"  Current revision: {revision_info.get('current', 'None')}")
        logger.info(f"  Head revision:    {revision_info.get('head', 'None')}")
        
        if revision_info.get('up_to_date'):
            logger.info("  Status: ✅ Up to date")
        else:
            logger.warning("  Status: ⚠️  Needs migration")


def main():
    parser = argparse.ArgumentParser(description='Database Management Utility')
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    # Status command
    subparsers.add_parser('status', help='Show database and migration status')
    
    # Check tables command
    subparsers.add_parser('check', help='Check which tables exist')
    
    # Migrate command
    subparsers.add_parser('migrate', help='Run pending migrations')
    
    # Init command
    subparsers.add_parser('init', help='Initialize fresh database with migrations')
    
    # Create migration command
    create_parser = subparsers.add_parser('makemigration', help='Create new migration')
    create_parser.add_argument('message', help='Migration message')
    
    # Downgrade command
    downgrade_parser = subparsers.add_parser('downgrade', help='Downgrade database')
    downgrade_parser.add_argument('--revision', default='-1', help='Target revision (default: -1)')
    
    # History command
    subparsers.add_parser('history', help='Show migration history')
    
    # Drop command
    subparsers.add_parser('drop', help='Drop all tables (DANGEROUS)')
    
    # Stamp command
    stamp_parser = subparsers.add_parser('stamp', help='Stamp database without running migrations')
    stamp_parser.add_argument('--revision', default='head', help='Revision to stamp (default: head)')
    
    # Seed commands
    seed_parser = subparsers.add_parser('seed', help='Seed database with initial data')
    seed_parser.add_argument('--admin-only', action='store_true', help='Create only super admin (no demo data)')
    seed_parser.add_argument('--email', default='admin@ligstream.com', help='Admin email (default: admin@ligstream.com)')
    seed_parser.add_argument('--username', default='admin', help='Admin username (default: admin)')
    seed_parser.add_argument('--password', default='admin123', help='Admin password (default: admin123)')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    # Execute command
    if args.command == 'status':
        show_status()
    
    elif args.command == 'check':
        check_tables()
    
    elif args.command == 'migrate':
        run_migrations()
    
    elif args.command == 'init':
        init_fresh_database()
    
    elif args.command == 'makemigration':
        create_migration(args.message)
    
    elif args.command == 'downgrade':
        downgrade_migration(args.revision)
    
    elif args.command == 'history':
        show_migration_history()
    
    elif args.command == 'drop':
        drop_all_tables()
    
    elif args.command == 'stamp':
        stamp_database(args.revision)
    
    elif args.command == 'seed':
        if args.admin_only:
            logger.info("🌱 Seeding super admin only...")
            seed_admin_only(
                email=args.email,
                username=args.username,
                password=args.password
            )
        else:
            logger.info("🌱 Seeding database with all demo data...")
            seed_all(
                admin_email=args.email,
                admin_username=args.username,
                admin_password=args.password
            )


if __name__ == '__main__':
    main()

