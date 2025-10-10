# 📚 Database Management Documentation

Complete guide to database operations, migrations, and seeding for LigStream.

---

## 📖 Documentation Index

### Quick References (Start Here!)
1. **[SEED_QUICK_REF.md](SEED_QUICK_REF.md)** - Seed command quick reference
2. **[MIGRATIONS_QUICK_REF.md](MIGRATIONS_QUICK_REF.md)** - Migration command quick reference

### Comprehensive Guides
3. **[SEEDING_GUIDE.md](SEEDING_GUIDE.md)** - Complete database seeding guide
4. **[MIGRATIONS_GUIDE.md](MIGRATIONS_GUIDE.md)** - Complete migration guide

### Summaries
5. **[SEED_SETUP_SUMMARY.md](../SEED_SETUP_SUMMARY.md)** - Seeding implementation summary
6. **[MIGRATION_SETUP_SUMMARY.md](../MIGRATION_SETUP_SUMMARY.md)** - Migration setup summary

---

## 🚀 Quick Start

### First-Time Setup (Development)

```bash
# 1. Initialize database
python manage_db.py init

# 2. Seed with demo data
python manage_db.py seed

# 3. Verify
python manage_db.py status
```

### First-Time Setup (Production)

```bash
# 1. Run migrations
python manage_db.py migrate

# 2. Create super admin (secure password!)
python manage_db.py seed --admin-only \
  --email "admin@company.com" \
  --password "SecurePassword123!"

# 3. Verify
python manage_db.py status
```

---

## 📋 Common Commands

### Database Status
```bash
# Check database and migration status
python manage_db.py status

# Check which tables exist
python manage_db.py check
```

### Migrations
```bash
# Run pending migrations
python manage_db.py migrate

# Create new migration
python manage_db.py makemigration "description"

# View migration history
python manage_db.py history
```

### Seeding
```bash
# Create super admin only
python manage_db.py seed --admin-only

# Create admin + demo data
python manage_db.py seed

# Custom credentials
python manage_db.py seed --admin-only \
  --email "admin@company.com" \
  --password "SecurePass123!"
```

---

## 🎯 Default Credentials

### Super Admin
```
Email:    admin@ligstream.com
Username: admin
Password: admin123
Role:     super_admin
```

### Tenant Admin (Demo Data)
```
Email:    manager@demo.com
Username: manager
Password: manager123
Role:     tenant_admin
Tenant:   Demo Tenant
```

### Regular User (Demo Data)
```
Email:    user@demo.com
Username: demouser
Password: user123
Role:     user
Tenant:   Demo Tenant
```

⚠️ **Change these passwords in production!**

---

## 🔧 Management Script

All database operations use the `manage_db.py` CLI utility:

```bash
python manage_db.py [command] [options]
```

### Available Commands

| Command         | Description                           |
|-----------------|---------------------------------------|
| `status`        | Show database and migration status    |
| `check`         | Check which tables exist              |
| `migrate`       | Run pending migrations                |
| `init`          | Initialize fresh database             |
| `makemigration` | Create new migration                  |
| `downgrade`     | Downgrade database (careful!)         |
| `history`       | Show migration history                |
| `drop`          | Drop all tables (DANGEROUS)           |
| `stamp`         | Stamp database with revision          |
| `seed`          | Seed database with initial data       |

### Get Help

```bash
# General help
python manage_db.py --help

# Command-specific help
python manage_db.py seed --help
python manage_db.py migrate --help
```

---

## 🔄 Typical Workflows

### Development Cycle

```bash
# 1. Make model changes in app/models/
# 2. Create migration
python manage_db.py makemigration "add new feature"

# 3. Review migration file in alembic/versions/
# 4. Apply migration
python manage_db.py migrate

# 5. Verify
python manage_db.py status
```

### Reset Development Database

```bash
# Drop everything and start fresh
python manage_db.py drop
python manage_db.py init
python manage_db.py seed
```

### Production Deployment

```bash
# 1. Run migrations (automatic on app startup, or manually)
python manage_db.py migrate

# 2. Create admin if needed
python manage_db.py seed --admin-only \
  --password "SecurePassword123!"
```

---

## 📖 Where to Find What

### Need to...?

**Create a super admin user?**
→ See [SEED_QUICK_REF.md](SEED_QUICK_REF.md)

**Run database migrations?**
→ See [MIGRATIONS_QUICK_REF.md](MIGRATIONS_QUICK_REF.md)

**Understand seeding in depth?**
→ See [SEEDING_GUIDE.md](SEEDING_GUIDE.md)

**Understand migrations in depth?**
→ See [MIGRATIONS_GUIDE.md](MIGRATIONS_GUIDE.md)

**See what was implemented?**
→ See [SEED_SETUP_SUMMARY.md](../SEED_SETUP_SUMMARY.md) or [MIGRATION_SETUP_SUMMARY.md](../MIGRATION_SETUP_SUMMARY.md)

**Get started quickly?**
→ You're in the right place! See Quick Start above.

---

## 🔒 Security Best Practices

### Development
- ✅ Use default credentials for quick setup
- ✅ Include demo data for testing
- ✅ Reset database as needed

### Production
- ⚠️ **ALWAYS** use custom, secure passwords
- ⚠️ **NEVER** use demo data
- ⚠️ **ALWAYS** use `--admin-only` flag
- ⚠️ Document password reset procedures
- ⚠️ Enable MFA after initial login
- ⚠️ Restrict database access

---

## 🆘 Troubleshooting

### Database Connection Issues
```bash
# Check status
python manage_db.py status

# Verify database URL in .env
cat .env | grep DATABASE_URL
```

### Migration Issues
```bash
# Check current state
python manage_db.py status
python manage_db.py history

# If tables exist but no migration applied
python manage_db.py stamp head
```

### Seeding Issues
```bash
# Run migrations first
python manage_db.py migrate

# Then try seeding again
python manage_db.py seed --admin-only
```

---

## 📁 Related Files

### Source Code
- `app/seed.py` - Seeding functions
- `app/migrations.py` - Migration helpers
- `manage_db.py` - CLI utility
- `app/models/` - SQLAlchemy models
- `alembic/` - Migration scripts

### Configuration
- `alembic.ini` - Alembic configuration
- `alembic/env.py` - Alembic environment
- `app/config.py` - Application config
- `.env` - Environment variables

---

## 🎓 Learning Path

1. **Beginner** - Start with Quick Start above
2. **Intermediate** - Read quick reference cards
3. **Advanced** - Study comprehensive guides
4. **Expert** - Review source code and summaries

---

**Last Updated:** 2025-10-10  
**Maintained By:** LigStream Development Team

