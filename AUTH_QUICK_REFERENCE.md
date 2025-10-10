# Authentication Quick Reference

## User Flow

### ✅ User Login → Stay Logged In
1. User enters email/password
2. Tokens stored in localStorage
3. **User stays logged in even after:**
   - Page refresh (F5)
   - Browser close and reopen
   - Direct URL navigation

### 🚪 User Logout → Clear Auth
1. User clicks "Logout" button
2. All tokens removed from localStorage
3. Redirected to login page
4. Cannot access protected pages

## Key Features

### 🔒 Protected Routes
Routes that require authentication:
- `/dashboard` - User dashboard
- `/viewer` - Stream viewer
- `/settings` - User settings
- `/admin/tenants` - Admin only
- `/admin/users` - Admin only
- `/admin/streams` - Admin only

**Behavior:**
- Not logged in → Redirect to login
- Logged in → Show content

### 🔓 Guest Routes
Routes for non-authenticated users:
- `/` - Login page
- `/signup` - Registration page

**Behavior:**
- Already logged in → Redirect to dashboard
- Not logged in → Show login/signup

## Implementation Checklist

### ✅ Completed
- [x] ProtectedRoute component created
- [x] GuestRoute component created
- [x] AuthManager utility with persistent storage
- [x] All routes wrapped with protection
- [x] Logout clears localStorage in all layouts
- [x] Role-based access control (admin vs user)
- [x] Automatic redirection based on auth state

### 🔄 Test Scenarios

**Test 1: Login Persistence**
```
1. Login with valid credentials
2. Navigate to /dashboard ✅
3. Refresh page (F5) ✅ Still on dashboard
4. Close browser
5. Reopen browser, go to http://localhost:5173/dashboard ✅ Still logged in
```

**Test 2: Logout Works**
```
1. While logged in, click "Logout" button
2. Redirected to / ✅
3. Try accessing /dashboard ✅ Redirected back to /
4. Refresh page ✅ Stay on login page
```

**Test 3: Guest Route Redirect**
```
1. Login successfully
2. Try navigating to / ✅ Redirected to /dashboard
3. Try navigating to /signup ✅ Redirected to /dashboard
4. Logout
5. Navigate to / ✅ Shows login page
```

**Test 4: Protected Route Access**
```
1. Without login, navigate to /dashboard ✅ Redirected to /
2. Login as regular user
3. Navigate to /dashboard ✅ Access granted
4. Navigate to /admin/tenants ✅ Redirected to /dashboard (not admin)
5. Login as admin
6. Navigate to /admin/tenants ✅ Access granted
```

## Code Snippets

### Wrap Protected Route
```tsx
<Route path="/dashboard">
  <ProtectedRoute>
    <UserLayout>
      <Dashboard />
    </UserLayout>
  </ProtectedRoute>
</Route>
```

### Wrap Guest Route
```tsx
<Route path="/">
  <GuestRoute>
    <Login />
  </GuestRoute>
</Route>
```

### Logout Button
```tsx
<Button onClick={() => {
  AuthManager.clearAuth();
  setLocation("/");
}}>
  Logout
</Button>
```

### Check Auth Status
```tsx
// In any component
import { AuthManager } from '@/lib/auth';

// Check if logged in
if (AuthManager.isAuthenticated()) {
  console.log('User is logged in');
}

// Get user data
const user = AuthManager.getUser();
console.log(user?.email, user?.role);

// Check admin
if (AuthManager.isAdmin()) {
  console.log('User is admin');
}
```

## Storage Keys

| Key | Value | Purpose |
|-----|-------|---------|
| `ligstream_access_token` | JWT string | API authentication |
| `ligstream_refresh_token` | JWT string | Token refresh |
| `ligstream_user` | JSON object | User data cache |

## Debug Tips

### Check localStorage
```javascript
// In browser console
localStorage.getItem('ligstream_access_token')
localStorage.getItem('ligstream_user')
```

### Clear localStorage manually
```javascript
// In browser console
localStorage.clear()
// or
AuthManager.clearAuth()
```

### View console logs
Look for these logs:
- `✅ Already authenticated, redirecting to dashboard`
- `✅ Access granted to protected route`
- `❌ Not authenticated, redirecting to login`
- `🚪 Logging out...`
- `✅ Auth cleared, redirecting to login`

## Common Issues

### Issue: Can't stay logged in
**Solution:** Check if `AuthManager.setAuth()` is called after login in `login.tsx`

### Issue: Logout doesn't work
**Solution:** Verify `AuthManager.clearAuth()` is called in all logout buttons

### Issue: Wrong dashboard after login
**Solution:** Check role-based redirection in `login.tsx`:
```tsx
if (user.role === 'super_admin' || user.role === 'tenant_admin') {
  setLocation("/admin/tenants");
} else {
  setLocation("/dashboard");
}
```

## Files to Check
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/components/GuestRoute.tsx`
- `frontend/src/lib/auth.ts`
- `frontend/src/App.tsx`
- `frontend/src/pages/login.tsx`
- `frontend/src/layouts/UserLayout.tsx`
- `frontend/src/layouts/AdminLayout.tsx`
- `frontend/src/layouts/GlobalManagerLayout.tsx`

