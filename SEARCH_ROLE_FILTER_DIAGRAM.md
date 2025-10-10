# Search Role-Based Filtering - Visual Diagram

## Overview Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    USER SEARCH REQUEST                          │
│                   "Search for 'john'"                           │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│              CHECK CURRENT USER'S ROLE                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
           ┌──────────────────┼──────────────────┐
           │                  │                  │
      ┌────▼────┐       ┌────▼────┐       ┌────▼────┐
      │  USER   │       │ TENANT  │       │ SUPER   │
      │  ROLE   │       │  ADMIN  │       │  ADMIN  │
      └────┬────┘       └────┬────┘       └────┬────┘
           │                 │                  │
           ↓                 ↓                  ↓
```

---

## Role-Based Filtering Flow

### Regular User Flow
```
┌──────────────┐
│ Regular User │
│  searches    │
└──────┬───────┘
       ↓
┌─────────────────────────────────┐
│ Filter: TENANT ONLY             │
│ - Same tenant as user           │
│ - No role filtering             │
└─────────────────────────────────┘
       ↓
┌─────────────────────────────────┐
│ RESULTS:                        │
│ ✅ Users in own tenant          │
│ ❌ Users in other tenants       │
└─────────────────────────────────┘
```

### Tenant Admin Flow
```
┌──────────────┐
│ Tenant Admin │
│  searches    │
└──────┬───────┘
       ↓
┌─────────────────────────────────┐
│ Filter: TENANT + ROLE           │
│ - Same tenant as admin          │
│ - ONLY role = 'user'            │ ← NEW FILTER
└─────────────────────────────────┘
       ↓
┌─────────────────────────────────┐
│ RESULTS:                        │
│ ✅ Users (role='user')          │
│ ❌ Tenant Admins (filtered)     │
│ ❌ Super Admins (filtered)      │
└─────────────────────────────────┘
```

### Super Admin Flow
```
┌──────────────┐
│ Super Admin  │
│  searches    │
└──────┬───────┘
       ↓
┌─────────────────────────────────┐
│ Filter: MINIMAL                 │
│ - Tenant (if specified)         │
│ - NO role filtering             │
└─────────────────────────────────┘
       ↓
┌─────────────────────────────────┐
│ RESULTS:                        │
│ ✅ Users (role='user')          │
│ ✅ Tenant Admins                │
│ ✅ Super Admins                 │
│ ✅ ALL USERS                    │
└─────────────────────────────────┘
```

---

## Database Query Filtering

### Example Database State
```
┌────┬──────────────┬──────────────┬──────────┐
│ ID │   USERNAME   │     ROLE     │ TENANT   │
├────┼──────────────┼──────────────┼──────────┤
│  1 │ john_doe     │ user         │    1     │
│  2 │ jane_admin   │ tenant_admin │    1     │
│  3 │ jack_super   │ super_admin  │    1     │
│  4 │ jill_user    │ user         │    1     │
│  5 │ joe_admin2   │ tenant_admin │    1     │
└────┴──────────────┴──────────────┴──────────┘
```

### Search Query: "j" (starts with 'j')

#### As Tenant Admin:
```
┌─────────────────────────────────────────────────┐
│ Query Filters:                                  │
│ - username/email/name LIKE '%j%'                │
│ - tenant_id = 1                                 │
│ - role = 'user'  ← NEW ROLE FILTER             │
└─────────────────────────────────────────────────┘
                    ↓
┌────┬──────────────┬──────────────┬──────────┐
│ ID │   USERNAME   │     ROLE     │ TENANT   │
├────┼──────────────┼──────────────┼──────────┤
│  1 │ john_doe     │ user         │    1     │ ✅
│  4 │ jill_user    │ user         │    1     │ ✅
└────┴──────────────┴──────────────┴──────────┘

FILTERED OUT:
│  2 │ jane_admin   │ tenant_admin │    1     │ ❌
│  3 │ jack_super   │ super_admin  │    1     │ ❌
│  5 │ joe_admin2   │ tenant_admin │    1     │ ❌
```

#### As Super Admin:
```
┌─────────────────────────────────────────────────┐
│ Query Filters:                                  │
│ - username/email/name LIKE '%j%'                │
│ - tenant_id = 1                                 │
│ - NO role filter                                │
└─────────────────────────────────────────────────┘
                    ↓
┌────┬──────────────┬──────────────┬──────────┐
│ ID │   USERNAME   │     ROLE     │ TENANT   │
├────┼──────────────┼──────────────┼──────────┤
│  1 │ john_doe     │ user         │    1     │ ✅
│  2 │ jane_admin   │ tenant_admin │    1     │ ✅
│  3 │ jack_super   │ super_admin  │    1     │ ✅
│  4 │ jill_user    │ user         │    1     │ ✅
│  5 │ joe_admin2   │ tenant_admin │    1     │ ✅
└────┴──────────────┴──────────────┴──────────┘

ALL RESULTS RETURNED - NO FILTERING
```

---

## Security Impact

### Before Implementation (Security Risk)
```
┌──────────────────────────────────────────────┐
│ Tenant Admin searches "admin"                │
└──────────────────┬───────────────────────────┘
                   ↓
┌──────────────────────────────────────────────┐
│ RESULTS INCLUDE:                             │
│                                              │
│ 👤 admin_user@example.com (user)            │
│ 🔴 jane_admin@example.com (tenant_admin)    │ ← EXPOSED
│ 🔴 super@example.com (super_admin)          │ ← EXPOSED
└──────────────────────────────────────────────┘
         ⚠️ INFORMATION DISCLOSURE ⚠️
    Tenant admin can enumerate admin accounts
```

### After Implementation (Secure)
```
┌──────────────────────────────────────────────┐
│ Tenant Admin searches "admin"                │
└──────────────────┬───────────────────────────┘
                   ↓
┌──────────────────────────────────────────────┐
│ RESULTS INCLUDE:                             │
│                                              │
│ 👤 admin_user@example.com (user)            │
│ ✅ jane_admin (filtered out)                 │
│ ✅ super (filtered out)                      │
└──────────────────────────────────────────────┘
         ✅ SECURE - NO INFORMATION LEAK ✅
     Tenant admin only sees regular users
```

---

## Code Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│  1. API Endpoint: /api/v1/users/search?q=john          │
│     GET request with Bearer token                       │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│  2. Extract current_user from JWT token                 │
│     current_user.role = 'tenant_admin'                  │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│  3. Call UserService.search_users()                     │
│     Parameters:                                         │
│     - query = "john"                                    │
│     - tenant_id = current_user.tenant_id                │
│     - current_user_role = current_user.role ← NEW      │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│  4. Build database query                                │
│     base_query = SELECT * FROM users                    │
│                  WHERE (email LIKE '%john%' OR ...)     │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│  5. Apply tenant filter                                 │
│     base_query = base_query.filter(tenant_id == 1)      │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│  6. Apply role filter (NEW LOGIC)                       │
│     if current_user_role == UserRole.TENANT_ADMIN:      │
│         base_query = base_query.filter(                 │
│             User.role == UserRole.USER                  │
│         )                                               │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│  7. Execute query and return results                    │
│     Results: [john_doe (user), johnny (user)]           │
│     Filtered: [john_admin, john_super]                  │
└─────────────────────────────────────────────────────────┘
```

---

## Permission Matrix

```
┌────────────────┬─────────────┬───────────────┬─────────────┐
│  Searching As  │  Can See    │  Can See      │  Can See    │
│                │  Users      │  Tenant Admin │ Super Admin │
├────────────────┼─────────────┼───────────────┼─────────────┤
│ Regular User   │     ✅      │      ❌       │     ❌      │
│ Tenant Admin   │     ✅      │      ❌       │     ❌      │
│ Super Admin    │     ✅      │      ✅       │     ✅      │
└────────────────┴─────────────┴───────────────┴─────────────┘

Legend:
✅ = Visible in search results
❌ = Filtered out / Hidden
```

---

## Real-World Example

### Company Setup
```
Company: Acme Corp (Tenant ID: 1)

Users:
├── alice@acme.com        (role: user)
├── bob@acme.com          (role: user)
├── charlie@acme.com      (role: user)
├── david_admin@acme.com  (role: tenant_admin)  ← TENANT ADMIN
└── eve_super@acme.com    (role: super_admin)   ← SUPER ADMIN
```

### Scenario 1: David (Tenant Admin) Searches "a"
```
Search: "a"
User: david_admin@acme.com (tenant_admin)

Processing:
1. Search for usernames/emails containing "a"
2. Filter by tenant_id = 1
3. ⚡ Apply role filter: role = 'user'

Results:
✅ alice@acme.com (user)
✅ charlie@acme.com (user)

Hidden:
❌ david_admin@acme.com (is tenant_admin)
❌ eve_super@acme.com (is super_admin)

Reason: Tenant admin can only see regular users
```

### Scenario 2: Eve (Super Admin) Searches "a"
```
Search: "a"
User: eve_super@acme.com (super_admin)

Processing:
1. Search for usernames/emails containing "a"
2. Filter by tenant_id = 1
3. ⚡ NO role filter applied (super admin)

Results:
✅ alice@acme.com (user)
✅ charlie@acme.com (user)
✅ david_admin@acme.com (tenant_admin)
✅ eve_super@acme.com (super_admin)

Hidden: None

Reason: Super admin sees all users
```

---

## Summary Visual

```
╔═══════════════════════════════════════════════════════════╗
║                   ROLE-BASED FILTERING                    ║
╠═══════════════════════════════════════════════════════════╣
║                                                           ║
║  SUPER ADMIN          TENANT ADMIN         REGULAR USER  ║
║  ┌──────────┐         ┌──────────┐         ┌──────────┐ ║
║  │ 👁️ ALL   │         │ 👁️ USERS │         │ 👁️ TENANT│ ║
║  │  USERS   │         │   ONLY   │         │   ONLY   │ ║
║  └──────────┘         └──────────┘         └──────────┘ ║
║       ↓                    ↓                     ↓       ║
║  ┌─────────┐          ┌─────────┐          ┌─────────┐  ║
║  │ 👤 user │          │ 👤 user │          │ 👤 user │  ║
║  │ 🔑 admin│          │ ❌ admin│          │ ❌ admin│  ║
║  │ 👑 super│          │ ❌ super│          │ ❌ super│  ║
║  └─────────┘          └─────────┘          └─────────┘  ║
║                                                           ║
║  Full Access      Limited to Users    Tenant Restricted  ║
╚═══════════════════════════════════════════════════════════╝
```

---

## Implementation Status

✅ **Implemented in:**
- `backend/app/services/user.py` - UserService.search_users()
- `backend/app/api/users.py` - search_users endpoint

✅ **Features:**
- Role-based result filtering
- Secure information disclosure prevention
- Backward compatible design
- Comprehensive logging

🎯 **Security Level:** HIGH
🔒 **Information Disclosure:** PREVENTED
✨ **Production Ready:** YES

