"""
Database migration utilities
"""
import logging
from alembic import command
from alembic.config import Config
from pathlib import Path

logger = logging.getLogger(__name__)


def get_alembic_config() -> Config:
    """
    Get Alembic configuration
    """
    # Get the backend directory (parent of app directory)
    backend_dir = Path(__file__).parent.parent
    alembic_ini_path = backend_dir / "alembic.ini"
    
    if not alembic_ini_path.exists():
        raise FileNotFoundError(f"Alembic config not found at {alembic_ini_path}")
    
    alembic_cfg = Config(str(alembic_ini_path))
    
    # Set the script location (alembic directory)
    alembic_cfg.set_main_option('script_location', str(backend_dir / 'alembic'))
    
    return alembic_cfg


def run_migrations():
    """
    Run all pending database migrations
    """
    try:
        logger.info("🔄 Running database migrations...")
        alembic_cfg = get_alembic_config()
        
        # Run migrations to head (latest)
        command.upgrade(alembic_cfg, "head")
        
        logger.info("✅ Database migrations completed successfully")
        return True
    except Exception as e:
        logger.error(f"❌ Migration failed: {str(e)}")
        logger.exception(e)
        raise


def create_migration(message: str, autogenerate: bool = True):
    """
    Create a new migration
    
    Args:
        message: Migration message/description
        autogenerate: Whether to auto-generate migration from model changes
    """
    try:
        logger.info(f"📝 Creating new migration: {message}")
        alembic_cfg = get_alembic_config()
        
        command.revision(
            alembic_cfg,
            message=message,
            autogenerate=autogenerate
        )
        
        logger.info("✅ Migration file created successfully")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to create migration: {str(e)}")
        logger.exception(e)
        raise


def get_current_revision():
    """
    Get the current database revision
    """
    try:
        alembic_cfg = get_alembic_config()
        from alembic.script import ScriptDirectory
        from alembic.runtime.migration import MigrationContext
        from sqlalchemy import create_engine
        from app.config import settings
        
        # Get script directory
        script = ScriptDirectory.from_config(alembic_cfg)
        
        # Get current revision from database
        engine = create_engine(settings.database_url)
        with engine.connect() as connection:
            context = MigrationContext.configure(connection)
            current_rev = context.get_current_revision()
        
        # Get head revision from scripts
        head_rev = script.get_current_head()
        
        return {
            "current": current_rev,
            "head": head_rev,
            "up_to_date": current_rev == head_rev
        }
    except Exception as e:
        logger.error(f"Failed to get current revision: {str(e)}")
        return {
            "current": None,
            "head": None,
            "up_to_date": False,
            "error": str(e)
        }


def downgrade_migration(revision: str = "-1"):
    """
    Downgrade database to a specific revision
    
    Args:
        revision: Target revision (default: -1 for one step back)
    """
    try:
        logger.info(f"⬇️  Downgrading database to revision: {revision}")
        alembic_cfg = get_alembic_config()
        
        command.downgrade(alembic_cfg, revision)
        
        logger.info("✅ Database downgrade completed successfully")
        return True
    except Exception as e:
        logger.error(f"❌ Downgrade failed: {str(e)}")
        logger.exception(e)
        raise


def show_migration_history():
    """
    Show migration history
    """
    try:
        alembic_cfg = get_alembic_config()
        command.history(alembic_cfg, verbose=True)
        return True
    except Exception as e:
        logger.error(f"Failed to show history: {str(e)}")
        return False

