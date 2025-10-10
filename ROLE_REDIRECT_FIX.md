# Role-Based Redirect Fix

## Issue
When a user with `tenant_admin` role (Global Manager) logged in and navigated to `localhost:5173`, they were incorrectly redirected to the Admin panel (`/admin/tenants`) instead of the Global Manager panel (`/manager/users`).

## Root Cause
The `GuestRoute.tsx` component was grouping both `super_admin` and `tenant_admin` roles together and redirecting them to the same destination (`/admin/tenants`).

```typescript
// INCORRECT CODE (Before Fix)
if (user?.role === 'super_admin' || user?.role === 'tenant_admin') {
  setLocation('/admin/tenants');  // ❌ Wrong for tenant_admin!
}
```

## Solution
Separated the role checks to redirect each role to their appropriate dashboard:

### Role Redirect Map
| Role | Redirect To | Dashboard |
|------|-------------|-----------|
| `super_admin` | `/admin/tenants` | Admin Panel |
| `tenant_admin` | `/manager/users` | Global Manager Panel |
| `user` | `/dashboard` | User Dashboard |

## Files Modified

### 1. `frontend/src/components/GuestRoute.tsx`

**Before:**
```typescript
if (user?.role === 'super_admin' || user?.role === 'tenant_admin') {
  console.log('✅ Already authenticated as admin, redirecting to admin panel');
  setLocation('/admin/tenants');
} else {
  console.log('✅ Already authenticated, redirecting to dashboard');
  setLocation('/dashboard');
}
```

**After:**
```typescript
if (user?.role === 'super_admin') {
  console.log('✅ Already authenticated as super_admin, redirecting to admin panel');
  setLocation('/admin/tenants');
} else if (user?.role === 'tenant_admin') {
  console.log('✅ Already authenticated as tenant_admin (global manager), redirecting to manager panel');
  setLocation('/manager/users');
} else {
  console.log('✅ Already authenticated as user, redirecting to dashboard');
  setLocation('/dashboard');
}
```

### 2. `frontend/src/pages/signup.tsx`

**Before:**
```typescript
if (user.role === 'super_admin' || user.role === 'tenant_admin') {
  setLocation("/admin/tenants");
} else {
  setLocation("/dashboard");
}
```

**After:**
```typescript
if (user.role === 'super_admin') {
  setLocation("/admin/tenants");
} else if (user.role === 'tenant_admin') {
  setLocation("/manager/users");
} else {
  setLocation("/dashboard");
}
```

### 3. `frontend/src/pages/login.tsx`

**Already Correct:**
```typescript
if (user.role === 'super_admin') {
  console.log('🔀 Redirecting to admin panel...');
  setLocation("/admin/tenants");
} else if (user.role === 'tenant_admin') {
  setLocation("/manager/users");      
} else {
  console.log('🔀 Redirecting to dashboard...');
  setLocation("/dashboard");
}
```
✅ This was already correctly implemented.

## Test Cases

### Test 1: Super Admin Login
```
1. Login with super_admin credentials
2. Navigate to localhost:5173
3. Expected: Redirect to /admin/tenants ✅
```

### Test 2: Tenant Admin (Global Manager) Login
```
1. Login with tenant_admin credentials
2. Navigate to localhost:5173
3. Expected: Redirect to /manager/users ✅
```

### Test 3: Regular User Login
```
1. Login with user credentials
2. Navigate to localhost:5173
3. Expected: Redirect to /dashboard ✅
```

### Test 4: After Signup
```
1. Register new account (any role)
2. System auto-logs in
3. Expected: Redirect based on role
   - super_admin → /admin/tenants
   - tenant_admin → /manager/users
   - user → /dashboard
```

## Redirect Flow Diagram

```
┌─────────────────────────────────────────┐
│  User navigates to localhost:5173       │
└────────────────┬────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│  GuestRoute checks authentication       │
└────────────────┬────────────────────────┘
                 ↓
         Is authenticated?
                 ↓
        ┌────────┴────────┐
        │                 │
       NO                YES
        │                 │
        ↓                 ↓
  Show Login      Check user.role
                         ↓
              ┌──────────┼──────────┐
              │          │          │
        ┌─────▼─────┐ ┌──▼────┐ ┌──▼────┐
        │super_admin│ │tenant_│ │ user  │
        │           │ │ admin │ │       │
        └─────┬─────┘ └───┬───┘ └───┬───┘
              │           │         │
              ↓           ↓         ↓
        /admin/tenants  /manager/ /dashboard
                        users
```

## Verification

After the fix, you can verify the correct behavior:

### Console Logs to Check

**Super Admin:**
```
✅ Already authenticated as super_admin, redirecting to admin panel
```

**Tenant Admin (Global Manager):**
```
✅ Already authenticated as tenant_admin (global manager), redirecting to manager panel
```

**Regular User:**
```
✅ Already authenticated as user, redirecting to dashboard
```

## Related Routes

### Admin Panel Routes (`super_admin` only)
- `/admin/tenants` - Tenant management
- `/admin/users` - User management
- `/admin/streams` - Stream management

### Global Manager Routes (`tenant_admin`)
- `/manager/users` - User search and management
- `/manager/invite` - User invitation

### User Routes (all authenticated users)
- `/dashboard` - User dashboard
- `/viewer` - Stream viewer
- `/settings` - User settings

## Impact

### Before Fix
- ❌ Tenant admins redirected to Admin panel (wrong page)
- ❌ Confusion about which dashboard to use
- ❌ Possible permission errors

### After Fix
- ✅ Each role redirects to correct dashboard
- ✅ Clear separation of concerns
- ✅ Better user experience
- ✅ Consistent role-based routing

## Breaking Changes
None - This is a bug fix with no breaking changes.

## Summary

✅ **Fixed role-based redirect for tenant_admin**
✅ **Super admins go to /admin/tenants**
✅ **Tenant admins go to /manager/users** 
✅ **Regular users go to /dashboard**
✅ **Consistent across login, signup, and guest routes**

The fix ensures that Global Managers (tenant_admin) are always redirected to their correct dashboard at `/manager/users` instead of being incorrectly sent to the Admin panel.


