# Role-Based Search Filtering Implementation

## Overview
Enhanced the user search functionality to implement role-based filtering where `tenant_admin` users can only see users with the `user` role, while `super_admin` users can see all users.

## Changes Made

### 1. UserService.search_users() - `backend/app/services/user.py`

**Added Parameter:**
- `current_user_role: Optional[UserRole] = None` - Role of the user performing the search

**New Logic:**
```python
# Role-based filtering
if current_user_role == UserRole.TENANT_ADMIN:
    # Tenant admins can only see users with role='user'
    base_query = base_query.filter(User.role == UserRole.USER)
# super_admin can see all users (no additional filter needed)
```

### 2. Search API Endpoint - `backend/app/api/users.py`

**Updated to pass current user's role:**
```python
users = UserService.search_users(
    db, 
    query=q, 
    skip=skip, 
    limit=limit,
    tenant_id=tenant_id,
    current_user_role=current_user.role  # NEW: Pass role for filtering
)
```

**Updated logging:**
```python
logger.info(f"User {current_user.id} ({current_user.role}) searching users with query: '{q}'")
logger.info(f"Found {len(users)} users matching query '{q}' (role filter: {current_user.role})")
```

## Role-Based Filtering Rules

### Super Admin (`super_admin`)
- ✅ Can see **ALL users**
- ✅ Can see users with role: `user`, `tenant_admin`, `super_admin`
- ✅ Can search across all tenants
- ✅ No role filtering applied

### Tenant Admin (`tenant_admin`)
- ✅ Can see **ONLY users with role='user'**
- ❌ Cannot see other `tenant_admin` users
- ❌ Cannot see `super_admin` users
- ✅ Restricted to their own tenant
- ✅ Role filtering: `User.role == UserRole.USER`

### Regular User (`user`)
- ✅ Can see users in their own tenant
- ✅ No specific role filtering (sees users based on tenant only)
- ✅ Restricted to their own tenant

## Examples

### Super Admin Searching

**Request:**
```bash
GET /api/v1/users/search?q=john
Authorization: Bearer {super_admin_token}
```

**Results:**
```json
[
  {
    "id": 1,
    "username": "john_user",
    "role": "user",
    "email": "john@example.com"
  },
  {
    "id": 2,
    "username": "john_admin",
    "role": "tenant_admin",
    "email": "johnadmin@example.com"
  },
  {
    "id": 3,
    "username": "john_super",
    "role": "super_admin",
    "email": "johnsuper@example.com"
  }
]
```
**Result:** Returns **all users** matching "john" regardless of role ✅

---

### Tenant Admin Searching

**Request:**
```bash
GET /api/v1/users/search?q=john
Authorization: Bearer {tenant_admin_token}
```

**Results:**
```json
[
  {
    "id": 1,
    "username": "john_user",
    "role": "user",
    "email": "john@example.com"
  }
]
```
**Result:** Returns **only users with role='user'** matching "john" ✅

**Note:** Users with `id: 2` (tenant_admin) and `id: 3` (super_admin) are filtered out!

---

### Regular User Searching

**Request:**
```bash
GET /api/v1/users/search?q=john
Authorization: Bearer {user_token}
```

**Results:**
```json
[
  {
    "id": 1,
    "username": "john_user",
    "role": "user",
    "email": "john@example.com",
    "tenant_id": 1
  }
]
```
**Result:** Returns users in **same tenant** matching "john" ✅

## Database Query Breakdown

### For Super Admin:
```sql
SELECT * FROM users 
WHERE (
  email ILIKE '%john%' OR 
  username ILIKE '%john%' OR 
  full_name ILIKE '%john%'
)
AND tenant_id = 1  -- if tenant_id specified
LIMIT 100;
```

### For Tenant Admin:
```sql
SELECT * FROM users 
WHERE (
  email ILIKE '%john%' OR 
  username ILIKE '%john%' OR 
  full_name ILIKE '%john%'
)
AND tenant_id = 1  -- tenant restriction
AND role = 'user'  -- NEW: Only see users with role='user'
LIMIT 100;
```

### For Regular User:
```sql
SELECT * FROM users 
WHERE (
  email ILIKE '%john%' OR 
  username ILIKE '%john%' OR 
  full_name ILIKE '%john%'
)
AND tenant_id = 1  -- own tenant only
LIMIT 100;
```

## Testing

### Test Case 1: Super Admin Sees All Roles
```python
# Setup
super_admin = User(role=UserRole.SUPER_ADMIN, tenant_id=1)
user1 = User(username="john_user", role=UserRole.USER, tenant_id=1)
user2 = User(username="john_admin", role=UserRole.TENANT_ADMIN, tenant_id=1)

# Execute
results = UserService.search_users(
    db, 
    query="john", 
    tenant_id=1,
    current_user_role=UserRole.SUPER_ADMIN
)

# Assert
assert len(results) == 2
assert any(u.role == UserRole.USER for u in results)
assert any(u.role == UserRole.TENANT_ADMIN for u in results)
```
✅ **Expected:** Returns both users

---

### Test Case 2: Tenant Admin Only Sees Regular Users
```python
# Setup
tenant_admin = User(role=UserRole.TENANT_ADMIN, tenant_id=1)
user1 = User(username="john_user", role=UserRole.USER, tenant_id=1)
user2 = User(username="john_admin", role=UserRole.TENANT_ADMIN, tenant_id=1)

# Execute
results = UserService.search_users(
    db, 
    query="john", 
    tenant_id=1,
    current_user_role=UserRole.TENANT_ADMIN
)

# Assert
assert len(results) == 1
assert results[0].role == UserRole.USER
assert results[0].username == "john_user"
```
✅ **Expected:** Returns only the user with role='user'

---

### Test Case 3: Tenant Admin Cannot See Other Admins
```python
# Setup
tenant_admin = User(role=UserRole.TENANT_ADMIN, tenant_id=1)
admin1 = User(username="jane_admin", role=UserRole.TENANT_ADMIN, tenant_id=1)
admin2 = User(username="jane_super", role=UserRole.SUPER_ADMIN, tenant_id=1)

# Execute
results = UserService.search_users(
    db, 
    query="jane", 
    tenant_id=1,
    current_user_role=UserRole.TENANT_ADMIN
)

# Assert
assert len(results) == 0
```
✅ **Expected:** Returns empty list (tenant admins filtered out)

## Security Benefits

### 1. Principle of Least Privilege
- Tenant admins only see what they need to manage (regular users)
- Prevents tenant admins from discovering other admin accounts
- Reduces attack surface

### 2. Information Disclosure Prevention
- Tenant admins cannot enumerate admin accounts
- Hides super admin accounts from tenant admins
- Prevents social engineering attacks

### 3. Role Separation
- Clear separation between user management roles
- Super admins have full visibility
- Tenant admins have limited scope

## Use Cases

### Tenant Admin Use Case
**Scenario:** A tenant admin wants to find users to assign to a project

**Search:** "john"

**Results:**
- ✅ John Doe (user)
- ✅ Johnny Smith (user)
- ❌ John Admin (tenant_admin) - Hidden
- ❌ Super John (super_admin) - Hidden

**Benefit:** Tenant admin only sees manageable users, not other admins

---

### Super Admin Use Case
**Scenario:** A super admin needs to audit all accounts

**Search:** "john"

**Results:**
- ✅ John Doe (user)
- ✅ Johnny Smith (user)
- ✅ John Admin (tenant_admin)
- ✅ Super John (super_admin)

**Benefit:** Super admin has complete visibility for system administration

## API Response Examples

### Tenant Admin Search Response
```json
{
  "query": "john",
  "user_role": "tenant_admin",
  "total_results": 2,
  "results": [
    {
      "id": 1,
      "username": "john_doe",
      "email": "john@example.com",
      "role": "user",
      "is_active": true
    },
    {
      "id": 5,
      "username": "johnny_smith",
      "email": "johnny@example.com",
      "role": "user",
      "is_active": true
    }
  ],
  "note": "Only showing users with role='user' (tenant_admin filter applied)"
}
```

### Super Admin Search Response
```json
{
  "query": "john",
  "user_role": "super_admin",
  "total_results": 4,
  "results": [
    {
      "id": 1,
      "username": "john_doe",
      "email": "john@example.com",
      "role": "user",
      "is_active": true
    },
    {
      "id": 3,
      "username": "john_admin",
      "email": "johnadmin@example.com",
      "role": "tenant_admin",
      "is_active": true
    },
    {
      "id": 4,
      "username": "john_super",
      "email": "johnsuper@example.com",
      "role": "super_admin",
      "is_active": true
    },
    {
      "id": 5,
      "username": "johnny_smith",
      "email": "johnny@example.com",
      "role": "user",
      "is_active": true
    }
  ],
  "note": "Showing all users (no role filter for super_admin)"
}
```

## Logging

Enhanced logging to track role-based filtering:

```
INFO: User 2 (tenant_admin) searching users with query: 'john'
INFO: Found 2 users matching query 'john' (role filter: tenant_admin)

INFO: User 1 (super_admin) searching users with query: 'john'
INFO: Found 4 users matching query 'john' (role filter: super_admin)
```

## Migration Notes

### Breaking Changes
None - this is a backward-compatible enhancement.

### Existing Code Impact
- If `current_user_role` is not provided, no role filtering is applied (default behavior)
- Existing API calls continue to work
- Role filtering is opt-in via the new parameter

### Database Performance
- No additional indexes required
- Role filtering uses existing `role` column
- Query performance should be similar or better (fewer results for tenant admins)

## Summary

✅ **Implemented role-based search filtering**
✅ **Tenant admins can only see users with role='user'**
✅ **Super admins can see all users**
✅ **Enhanced security and information disclosure prevention**
✅ **Backward compatible with existing code**
✅ **Comprehensive logging for audit trails**

The implementation is **complete and ready for production**! 🎉

