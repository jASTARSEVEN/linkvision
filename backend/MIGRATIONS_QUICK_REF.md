# Database Migrations - Quick Reference

## ✅ Setup Complete!

Migrations are configured and run automatically when the app starts.

## Most Common Commands

### Check Status
```bash
python manage_db.py status
```

### Create New Migration (After Modifying Models)
```bash
python manage_db.py makemigration "Description of changes"
```

### Run Migrations Manually
```bash
python manage_db.py migrate
# OR
alembic upgrade head
```

### Development Reset (Fresh Start)
```bash
python manage_db.py init
```

## Workflow for Model Changes

1. **Edit your model** (e.g., `app/models/user.py`)
2. **Create migration**: `python manage_db.py makemigration "Add field X"`
3. **Restart app** (migrations run automatically) OR `python manage_db.py migrate`
4. **Done!** ✅

## Key Files

- `alembic/versions/` - Migration files
- `app/migrations.py` - Migration utilities
- `manage_db.py` - Database management CLI
- `app/main.py` - Runs migrations on startup

## Auto-Migration

Migrations run automatically when you start the app:
```bash
uvicorn app.main:app --reload
```

Look for: `✅ Database migrations completed successfully`

## Troubleshooting

**Tables already exist?**
```bash
python manage_db.py stamp --revision head
```

**Need to rollback?**
```bash
python manage_db.py downgrade
```

**Fresh start?**
```bash
python manage_db.py init
```

## Full Documentation

See `MIGRATIONS_GUIDE.md` for complete documentation.

