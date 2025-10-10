# Database Migrations Guide

## Overview
This project uses Alembic for SQLAlchemy database migrations. Migrations are automatically run when the application starts.

## Setup Complete ✅

Your database migrations are now fully configured and ready to use!

### What Was Set Up

1. **Alembic Configuration**
   - `alembic.ini` - Alembic configuration file
   - `alembic/env.py` - Environment configuration (imports all models)
   - `alembic/versions/` - Migration files directory

2. **Migration Utilities**
   - `app/migrations.py` - Programmatic migration functions
   - `manage_db.py` - CLI utility for database management

3. **Auto-Migration on Startup**
   - `app/main.py` - Modified to run migrations automatically when app starts

4. **Initial Migration Created**
   - All models (User, Tenant, Stream, StreamSession) are tracked
   - Database is stamped with current revision

## Current Models

```python
- User (users table)
- Tenant (tenants table)
- Stream (streams table)
- StreamSession (stream_sessions table)
```

## Database Status

Current revision: `f63537c74fae`
Status: ✅ Up to date

## How Migrations Work

### Automatic Migration on App Startup

When you start the FastAPI app, migrations run automatically:

```bash
cd backend
uvicorn app.main:app --reload
```

The app will:
1. Check for pending migrations
2. Run them automatically
3. Log the results
4. Start the API server

### Manual Migration Management

Use the `manage_db.py` utility for manual operations:

#### Check Database Status
```bash
python manage_db.py status
```

Output:
- Which tables exist
- Current migration revision
- Whether migrations are needed

#### Run Migrations Manually
```bash
python manage_db.py migrate
```

or using alembic directly:
```bash
alembic upgrade head
```

#### Create New Migration

When you modify models, create a new migration:

```bash
python manage_db.py makemigration "Add new field to User model"
```

or:
```bash
alembic revision --autogenerate -m "Add new field to User model"
```

This will:
- Detect changes in your models
- Generate migration file in `alembic/versions/`
- Create upgrade() and downgrade() functions

#### View Migration History
```bash
python manage_db.py history
```

or:
```bash
alembic history
```

#### Downgrade Database
```bash
# Go back one migration
python manage_db.py downgrade

# Go back to specific revision
python manage_db.py downgrade --revision abc123

# Downgrade all
alembic downgrade base
```

#### Initialize Fresh Database
```bash
python manage_db.py init
```

This will:
- Drop all existing tables (asks for confirmation)
- Run all migrations from scratch
- Perfect for development reset

#### Stamp Database
```bash
python manage_db.py stamp --revision head
```

Use this when you have existing tables and want to mark them as migrated without running migrations.

## Common Workflows

### 1. Starting Fresh (Development)

```bash
# Drop everything and start clean
python manage_db.py init

# Or manually:
python manage_db.py drop
alembic upgrade head
```

### 2. Adding a New Field to a Model

```python
# 1. Edit the model (e.g., app/models/user.py)
class User(Base):
    # ... existing fields ...
    bio = Column(String, nullable=True)  # NEW FIELD
```

```bash
# 2. Create migration
python manage_db.py makemigration "Add bio field to User"

# 3. Review generated migration in alembic/versions/

# 4. Run migration
python manage_db.py migrate

# OR just restart the app (migrations run automatically)
```

### 3. Adding a New Model

```python
# 1. Create new model file (e.g., app/models/comment.py)
class Comment(Base):
    __tablename__ = "comments"
    id = Column(Integer, primary_key=True)
    # ... fields ...

# 2. Import in app/models/__init__.py
from .comment import Comment
__all__ = [..., "Comment"]
```

```bash
# 3. Create migration
python manage_db.py makemigration "Add Comment model"

# 4. Run migration (or restart app)
python manage_db.py migrate
```

### 4. Production Deployment

```bash
# 1. Pull latest code
git pull origin main

# 2. Activate venv
source venv/bin/activate

# 3. Run migrations
python manage_db.py migrate

# 4. Restart application
# (or just start it - migrations run automatically)
```

## Migration Files

Migration files are stored in `alembic/versions/` and look like:

```python
"""Add bio field to User

Revision ID: abc123def456
Revises: f63537c74fae
Create Date: 2025-10-10 14:34:34.058095
"""

def upgrade() -> None:
    # Add column
    op.add_column('users', sa.Column('bio', sa.String(), nullable=True))

def downgrade() -> None:
    # Remove column
    op.drop_column('users', 'bio')
```

## Configuration

### Database URL

Configured in `app/config.py`:
```python
database_url: str = "postgresql://postgres:root@localhost:5432/ligstream_db"
```

Can be overridden with environment variable:
```bash
export DATABASE_URL="postgresql://user:pass@host:port/db"
```

### Alembic Configuration

`alembic.ini` - Main configuration
- Script location
- Logging settings
- Database URL (set programmatically from app.config)

`alembic/env.py` - Environment setup
- Imports all models for autogenerate
- Sets database URL from settings
- Configures migration context

## Troubleshooting

### Tables Already Exist

If you have existing tables created with `Base.metadata.create_all()`:

```bash
# Option 1: Stamp database (mark as migrated)
python manage_db.py stamp --revision head

# Option 2: Drop and recreate with migrations
python manage_db.py init
```

### Migration Failed

```bash
# Check status
python manage_db.py status

# View last migration
alembic history

# Downgrade one step
python manage_db.py downgrade

# Fix the issue and try again
python manage_db.py migrate
```

### Empty Migration Generated

If alembic generates empty migrations:
- Verify models are imported in `alembic/env.py`
- Check that models inherit from `Base`
- Ensure database connection is working

### Can't Connect to Database

```bash
# Check database is running
pg_isready -h localhost -p 5432

# Test connection
python -c "from app.database import engine; engine.connect()"

# Check DATABASE_URL setting
python -c "from app.config import settings; print(settings.database_url)"
```

## Best Practices

### 1. Always Review Generated Migrations
```bash
alembic revision --autogenerate -m "message"
# Review the file in alembic/versions/ before applying
```

### 2. Test Migrations Both Ways
```bash
# Test upgrade
alembic upgrade head

# Test downgrade
alembic downgrade -1

# Re-apply
alembic upgrade head
```

### 3. Use Descriptive Messages
```bash
# Good
alembic revision --autogenerate -m "Add email_verified field to User model"

# Bad
alembic revision --autogenerate -m "update"
```

### 4. Backup Before Production Migrations
```bash
# PostgreSQL backup
pg_dump ligstream_db > backup_$(date +%Y%m%d).sql

# Run migration
alembic upgrade head

# If problems, restore
psql ligstream_db < backup_20251010.sql
```

### 5. Version Control
- Commit migration files to git
- Never edit applied migrations
- Create new migration for changes

## API Integration

### Startup Behavior

When the FastAPI app starts:

```python
# In app/main.py
@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        run_migrations()  # ← Runs automatically
        logger.info("✅ Database migrations completed")
    except Exception as e:
        logger.error(f"❌ Migration failed: {e}")
```

### Programmatic Usage

```python
from app.migrations import (
    run_migrations,
    create_migration,
    get_current_revision
)

# Run migrations
run_migrations()

# Check status
status = get_current_revision()
print(f"Current: {status['current']}")
print(f"Up to date: {status['up_to_date']}")
```

## Environment Variables

```bash
# .env file
DATABASE_URL=postgresql://user:pass@localhost:5432/ligstream_db
```

## Quick Reference

| Command | Description |
|---------|-------------|
| `python manage_db.py status` | Check database status |
| `python manage_db.py migrate` | Run pending migrations |
| `python manage_db.py makemigration "msg"` | Create new migration |
| `python manage_db.py init` | Fresh database setup |
| `python manage_db.py history` | Show migration history |
| `python manage_db.py downgrade` | Rollback one migration |
| `python manage_db.py check` | List existing tables |
| `python manage_db.py drop` | Drop all tables |
| `python manage_db.py stamp` | Mark database as migrated |
| `alembic upgrade head` | Apply all migrations |
| `alembic downgrade -1` | Rollback one migration |
| `alembic history` | Show migration history |
| `alembic current` | Show current revision |

## Files Created

```
backend/
├── alembic/                    # Migration directory
│   ├── versions/               # Migration files
│   │   └── f63537c74fae_*.py  # Initial migration
│   ├── env.py                  # Environment config
│   ├── README                  # Alembic readme
│   └── script.py.mako         # Migration template
├── alembic.ini                 # Alembic configuration
├── manage_db.py               # Database management CLI
└── app/
    ├── migrations.py          # Migration utilities
    └── main.py               # Modified to run migrations
```

## Summary

✅ **Alembic is configured and ready**
✅ **Migrations run automatically on app startup**
✅ **All current models are tracked**
✅ **Database is up to date**
✅ **Management tools available**

Your application will now automatically:
1. Run pending migrations on startup
2. Keep database schema in sync with models
3. Log migration status

Just develop your models and create migrations - the rest happens automatically! 🚀

