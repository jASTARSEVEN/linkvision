# Database Seeding Guide

This guide explains how to seed your database with initial data, including creating a super admin account.

## Table of Contents
- [Quick Start](#quick-start)
- [Seed Commands](#seed-commands)
- [Default Credentials](#default-credentials)
- [Custom Credentials](#custom-credentials)
- [Demo Data](#demo-data)
- [Production Notes](#production-notes)

---

## Quick Start

### Create Super Admin Only

```bash
cd backend
source venv/bin/activate  # On Windows: venv\Scripts\activate
python manage_db.py seed --admin-only
```

This creates a super admin with these default credentials:
- **Email:** admin@ligstream.com
- **Username:** admin
- **Password:** admin123

### Create Super Admin + Demo Data

```bash
python manage_db.py seed
```

This creates:
- Super admin account
- Demo tenant
- Tenant admin account
- Demo user account

---

## Seed Commands

### Basic Seed (Admin Only)

```bash
python manage_db.py seed --admin-only
```

Creates only the super admin account with default credentials.

### Full Seed (Admin + Demo Data)

```bash
python manage_db.py seed
```

Creates:
1. Super Admin account
2. Demo Tenant ("Demo Tenant")
3. Tenant Admin for the demo tenant
4. Regular User for the demo tenant

### Custom Admin Credentials

```bash
python manage_db.py seed --admin-only \
  --email "superadmin@mycompany.com" \
  --username "superadmin" \
  --password "MySecurePassword123!"
```

### Get Help

```bash
python manage_db.py seed --help
```

---

## Default Credentials

### Super Admin Account
- **Email:** admin@ligstream.com
- **Username:** admin
- **Password:** admin123
- **Role:** super_admin
- **Tenant:** None (global access)

### Tenant Admin Account (when using full seed)
- **Email:** manager@demo.com
- **Username:** manager
- **Password:** manager123
- **Role:** tenant_admin
- **Tenant:** Demo Tenant

### Demo User Account (when using full seed)
- **Email:** user@demo.com
- **Username:** demouser
- **Password:** user123
- **Role:** user
- **Tenant:** Demo Tenant

---

## Custom Credentials

You can customize the super admin credentials using command-line arguments:

### Custom Email

```bash
python manage_db.py seed --admin-only --email "admin@mycompany.com"
```

### Custom Username

```bash
python manage_db.py seed --admin-only --username "superadmin"
```

### Custom Password

```bash
python manage_db.py seed --admin-only --password "MySecurePassword123!"
```

### All Custom

```bash
python manage_db.py seed --admin-only \
  --email "admin@mycompany.com" \
  --username "superadmin" \
  --password "MySecurePassword123!"
```

---

## Demo Data

The full seed creates a demo tenant with sample users for testing:

### Demo Tenant
- **Name:** Demo Tenant
- **Slug:** demo
- **Status:** Active
- **Max Users:** 100
- **Max Streams:** 50
- **Max Concurrent Streams:** 10

### Included Accounts
1. **Tenant Admin** (manager@demo.com) - Can manage users and streams for Demo Tenant
2. **Regular User** (user@demo.com) - Can view and configure their assigned streams

---

## Production Notes

### ⚠️ Important Security Considerations

1. **Change Default Passwords**
   - The default passwords are meant for development only
   - **ALWAYS** change them in production environments
   - Use strong, unique passwords

2. **Customize Admin Email**
   - Use your actual admin email address
   - This is important for account recovery and notifications

3. **Safe to Run Multiple Times**
   - The seed command is idempotent
   - Running it multiple times won't create duplicate accounts
   - Existing accounts are skipped with a message

4. **When to Seed**
   - After initial database migration
   - When setting up a new environment
   - To reset test/development environments

### Example Production Setup

```bash
# 1. Run migrations
python manage_db.py migrate

# 2. Seed with custom admin credentials
python manage_db.py seed --admin-only \
  --email "admin@mycompany.com" \
  --username "admin" \
  --password "$(openssl rand -base64 32)"

# Note: Save the generated password securely!
```

---

## Common Workflows

### Fresh Development Environment

```bash
# 1. Initialize database with migrations
python manage_db.py init

# 2. Seed with demo data
python manage_db.py seed

# 3. Verify
python manage_db.py status
```

### Production Deployment

```bash
# 1. Run migrations
python manage_db.py migrate

# 2. Create super admin only (no demo data)
python manage_db.py seed --admin-only \
  --email "admin@production.com" \
  --password "StrongSecurePassword123!"

# 3. Change password immediately after first login
```

### Reset Test Environment

```bash
# 1. Drop all tables
python manage_db.py drop

# 2. Reinitialize
python manage_db.py init

# 3. Seed with demo data
python manage_db.py seed
```

---

## Programmatic Usage

You can also use the seeding functions directly in Python code:

```python
from app.seed import seed_admin_only, seed_all, seed_database

# Create super admin only
seed_admin_only(
    email="admin@example.com",
    username="admin",
    password="SecurePassword123!"
)

# Create all demo data
seed_all(
    admin_email="admin@example.com",
    admin_username="admin",
    admin_password="SecurePassword123!"
)

# Custom seeding
seed_database(
    create_admin=True,
    create_demo_data=False,
    admin_email="custom@example.com",
    admin_username="customadmin",
    admin_password="CustomPass123!"
)
```

---

## Troubleshooting

### "User already exists" Message

This is normal and expected. The seed command is idempotent:
- If the admin account already exists, it will be skipped
- The existing credentials remain unchanged
- No error occurs

### Database Connection Errors

Ensure your database is running and accessible:
```bash
# Check database status
python manage_db.py status

# Verify database connection in .env
cat .env | grep DATABASE_URL
```

### Migration Not Applied

Run migrations before seeding:
```bash
python manage_db.py migrate
python manage_db.py seed --admin-only
```

---

## Summary

The seeding system provides a simple way to:
- ✅ Create a super admin account for initial access
- ✅ Set up demo data for testing
- ✅ Use custom credentials for security
- ✅ Run safely multiple times (idempotent)
- ✅ Support both CLI and programmatic usage

For production environments, always use the `--admin-only` flag with custom, secure credentials.

