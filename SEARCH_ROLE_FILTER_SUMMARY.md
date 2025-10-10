# Search Role-Based Filtering - Quick Summary

## What Changed

Modified the user search functionality to implement **role-based result filtering**.

## The Rule

### 🔴 Tenant Admin (`tenant_admin`)
- **CAN see:** Users with `role='user'` only
- **CANNOT see:** Other tenant_admins or super_admins

### 🔵 Super Admin (`super_admin`)
- **CAN see:** ALL users (user, tenant_admin, super_admin)
- **No restrictions**

### ⚪ Regular User (`user`)
- **CAN see:** Users in their own tenant
- **No role filtering** (tenant-based only)

## Code Changes

### 1. Service Layer (`backend/app/services/user.py`)

**Before:**
```python
def search_users(
    db: Session, 
    query: str, 
    skip: int = 0, 
    limit: int = 100,
    tenant_id: Optional[int] = None
) -> List[User]:
```

**After:**
```python
def search_users(
    db: Session, 
    query: str, 
    skip: int = 0, 
    limit: int = 100,
    tenant_id: Optional[int] = None,
    current_user_role: Optional[UserRole] = None  # NEW PARAMETER
) -> List[User]:
    # ... existing search logic ...
    
    # NEW: Role-based filtering
    if current_user_role == UserRole.TENANT_ADMIN:
        base_query = base_query.filter(User.role == UserRole.USER)
```

### 2. API Layer (`backend/app/api/users.py`)

**Before:**
```python
users = UserService.search_users(
    db, query=q, skip=skip, limit=limit, tenant_id=tenant_id
)
```

**After:**
```python
users = UserService.search_users(
    db, 
    query=q, 
    skip=skip, 
    limit=limit,
    tenant_id=tenant_id,
    current_user_role=current_user.role  # NEW: Pass user's role
)
```

## Example Scenarios

### Scenario 1: Database Has These Users
```
ID | Username      | Role           | Tenant
---|---------------|----------------|-------
1  | alice_user    | user           | 1
2  | bob_admin     | tenant_admin   | 1
3  | charlie_super | super_admin    | 1
4  | diana_user    | user           | 1
```

### When Tenant Admin Searches "a"
**Result:** Only `alice_user` (ID: 1)
**Filtered out:** `bob_admin` (tenant_admin), `charlie_super` (super_admin)

### When Super Admin Searches "a"
**Result:** `alice_user`, `bob_admin`, `charlie_super`, `diana_user`
**No filtering:** Sees all users

## Why This Change?

### Security Benefits
1. **Principle of Least Privilege** - Tenant admins only see what they need to manage
2. **Information Disclosure Prevention** - Hides admin accounts from tenant admins
3. **Attack Surface Reduction** - Prevents enumeration of privileged accounts

### Business Logic
- Tenant admins manage regular users, not other admins
- Super admins need full visibility for system administration
- Clear separation of concerns

## Testing

### Test 1: Tenant Admin Cannot See Other Admins
```bash
# Login as tenant_admin
TOKEN=$(curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password"}' \
  | jq -r '.access_token')

# Search for users
curl -X GET "http://localhost:8000/api/v1/users/search?q=admin" \
  -H "Authorization: Bearer $TOKEN"

# Expected: No results (admins are filtered out)
```

### Test 2: Super Admin Sees Everything
```bash
# Login as super_admin
TOKEN=$(curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"superadmin@example.com","password":"password"}' \
  | jq -r '.access_token')

# Search for users
curl -X GET "http://localhost:8000/api/v1/users/search?q=admin" \
  -H "Authorization: Bearer $TOKEN"

# Expected: All users matching "admin" (including admin roles)
```

## Visual Comparison

### Before (No Role Filtering)
```
Tenant Admin searches "user" →
Results: [user1, user2, admin_user, super_user]
         ❌ Showing admin accounts!
```

### After (With Role Filtering)
```
Tenant Admin searches "user" →
Results: [user1, user2]
         ✅ Admin accounts hidden!

Super Admin searches "user" →
Results: [user1, user2, admin_user, super_user]
         ✅ Super admin sees everything!
```

## Database Query Comparison

### Tenant Admin Query
```sql
-- NEW FILTER ADDED
SELECT * FROM users 
WHERE (email ILIKE '%john%' OR username ILIKE '%john%')
  AND tenant_id = 1
  AND role = 'user'  -- ← NEW: Filters out admins
LIMIT 100;
```

### Super Admin Query
```sql
-- NO ROLE FILTER
SELECT * FROM users 
WHERE (email ILIKE '%john%' OR username ILIKE '%john%')
  AND tenant_id = 1
  -- No role filter - sees all users
LIMIT 100;
```

## Rollback Plan

If issues arise, simply remove the role parameter:

```python
# In users.py API endpoint
users = UserService.search_users(
    db, 
    query=q, 
    skip=skip, 
    limit=limit,
    tenant_id=tenant_id
    # Remove: current_user_role=current_user.role
)
```

The service method will work with or without the parameter (default is `None` = no filtering).

## Checklist

- [x] Modified `UserService.search_users()` to accept `current_user_role`
- [x] Added role filtering logic for `tenant_admin`
- [x] Updated API endpoint to pass `current_user.role`
- [x] Enhanced logging to track role filtering
- [x] Updated documentation
- [x] No breaking changes (backward compatible)

## Status

✅ **Implementation Complete**
✅ **Backward Compatible**
✅ **Ready for Testing**
✅ **Security Enhanced**

---

## Quick Reference

| User Role     | Can See                          | Cannot See                    |
|---------------|----------------------------------|-------------------------------|
| super_admin   | All users (all roles)            | Nothing hidden                |
| tenant_admin  | Only users with role='user'      | tenant_admin, super_admin     |
| user          | Users in own tenant              | Other tenants (already)       |

**File Modified:**
- `backend/app/services/user.py` - Added `current_user_role` parameter and filtering logic
- `backend/app/api/users.py` - Pass `current_user.role` to service method

**Documentation:**
- `ROLE_BASED_SEARCH_FILTERING.md` - Comprehensive guide
- `SEARCH_ROLE_FILTER_SUMMARY.md` - This quick summary

