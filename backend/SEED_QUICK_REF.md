# 🌱 Database Seeding - Quick Reference

## Most Common Commands

### Create Super Admin (Default Credentials)
```bash
python manage_db.py seed --admin-only
```
**Credentials:** admin@ligstream.com / admin / admin123

### Create Super Admin (Custom Credentials)
```bash
python manage_db.py seed --admin-only \
  --email "admin@mycompany.com" \
  --username "admin" \
  --password "MySecurePass123!"
```

### Create Super Admin + Demo Data
```bash
python manage_db.py seed
```

---

## Default Accounts Created

### Super Admin (Always Created)
| Field    | Value                 |
|----------|-----------------------|
| Email    | admin@ligstream.com   |
| Username | admin                 |
| Password | admin123              |
| Role     | super_admin           |

### Tenant Admin (Demo Data Only)
| Field    | Value             |
|----------|-------------------|
| Email    | manager@demo.com  |
| Username | manager           |
| Password | manager123        |
| Role     | tenant_admin      |
| Tenant   | Demo Tenant       |

### Regular User (Demo Data Only)
| Field    | Value           |
|----------|-----------------|
| Email    | user@demo.com   |
| Username | demouser        |
| Password | user123         |
| Role     | user            |
| Tenant   | Demo Tenant     |

---

## Command Options

| Option        | Default              | Description                    |
|---------------|----------------------|--------------------------------|
| `--admin-only`| false               | Create only super admin        |
| `--email`     | admin@ligstream.com | Super admin email              |
| `--username`  | admin               | Super admin username           |
| `--password`  | admin123            | Super admin password           |

---

## Typical Workflows

### Development Setup
```bash
python manage_db.py init          # Initialize database
python manage_db.py seed           # Seed with demo data
```

### Production Setup
```bash
python manage_db.py migrate        # Run migrations
python manage_db.py seed --admin-only --password "SecurePass123!"
```

### Reset Test Environment
```bash
python manage_db.py drop           # Drop all tables
python manage_db.py init           # Reinitialize
python manage_db.py seed           # Seed with demo data
```

---

## Important Notes

- ✅ **Idempotent:** Safe to run multiple times
- ⚠️ **Production:** Always use `--admin-only` with secure password
- 🔒 **Security:** Change default passwords immediately
- 📌 **Prerequisites:** Run migrations before seeding

---

## Help

```bash
python manage_db.py seed --help
```

See **SEEDING_GUIDE.md** for detailed documentation.

