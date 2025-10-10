# Persistent Authentication Implementation Guide

## Overview
This guide explains the persistent authentication system implemented in LIGStream. Users remain logged in across page refreshes and browser sessions until they explicitly click the logout button.

## Architecture

### Components

#### 1. **ProtectedRoute Component** (`/frontend/src/components/ProtectedRoute.tsx`)
Wraps protected pages to ensure only authenticated users can access them.

**Features:**
- Checks authentication status on mount
- Redirects unauthenticated users to login page (`/`)
- Supports role-based access control (admin, super admin)
- Prevents rendering protected content for unauthorized users

**Usage:**
```tsx
<ProtectedRoute>
  <YourProtectedPage />
</ProtectedRoute>

// With admin requirement
<ProtectedRoute requireAdmin>
  <AdminPage />
</ProtectedRoute>

// With super admin requirement
<ProtectedRoute requireSuperAdmin>
  <SuperAdminPage />
</ProtectedRoute>
```

#### 2. **GuestRoute Component** (`/frontend/src/components/GuestRoute.tsx`)
Wraps login/signup pages to redirect already-authenticated users.

**Features:**
- Checks authentication status on mount
- Redirects authenticated users to their appropriate dashboard
- Prevents logged-in users from accessing login/signup pages

**Usage:**
```tsx
<GuestRoute>
  <Login />
</GuestRoute>
```

#### 3. **AuthManager** (`/frontend/src/lib/auth.ts`)
Centralized authentication state management using localStorage.

**Methods:**
- `setAuth(tokens, user)` - Store authentication data
- `getAccessToken()` - Get stored access token
- `getRefreshToken()` - Get stored refresh token
- `getUser()` - Get stored user data
- `isAuthenticated()` - Check if user has valid token
- `isAdmin()` - Check if user is admin or super admin
- `isSuperAdmin()` - Check if user is super admin
- `clearAuth()` - Remove all auth data (logout)
- `updateUser(user)` - Update stored user data

**Storage Keys:**
- `ligstream_access_token` - JWT access token
- `ligstream_refresh_token` - JWT refresh token
- `ligstream_user` - Serialized user object

## How It Works

### Login Flow
1. User enters credentials on login page
2. Frontend calls `/api/v1/auth/login`
3. Backend validates credentials and returns tokens
4. Frontend stores tokens and user data in localStorage
5. Frontend redirects to appropriate dashboard based on role
6. User stays logged in across page refreshes

### Protected Route Access
1. User navigates to protected route (e.g., `/dashboard`)
2. `ProtectedRoute` checks `AuthManager.isAuthenticated()`
3. If authenticated, content renders normally
4. If not authenticated, redirects to login page

### Guest Route Access
1. Logged-in user tries to access login/signup page
2. `GuestRoute` checks `AuthManager.isAuthenticated()`
3. If authenticated, redirects to dashboard
4. If not authenticated, shows login/signup page

### Logout Flow
1. User clicks logout button in any layout
2. `AuthManager.clearAuth()` removes all tokens and user data
3. User redirected to login page
4. Protected routes now inaccessible until next login

## Route Protection

### All Protected Routes in App.tsx

**Admin Routes** (require admin role):
- `/admin/tenants` - Tenant management
- `/admin/users` - User management
- `/admin/streams` - Stream configuration

**User Routes** (any authenticated user):
- `/dashboard` - User dashboard
- `/viewer` - Stream viewer
- `/settings` - User settings
- `/mfa-setup` - MFA setup
- `/manager/users` - Global manager users
- `/manager/invite` - Global manager invite

**Guest Routes** (unauthenticated only):
- `/` - Login page
- `/signup` - Registration page

## Logout Implementation

### UserLayout
```tsx
<Button onClick={() => {
  console.log("🚪 Logging out...");
  AuthManager.clearAuth();
  console.log("✅ Auth cleared, redirecting to login");
  setLocation("/");
}}>
  Logout
</Button>
```

### AdminLayout
```tsx
<AdminSidebar
  onLogout={() => {
    console.log("🚪 Logging out...");
    AuthManager.clearAuth();
    console.log("✅ Auth cleared, redirecting to login");
    setLocation("/");
  }}
/>
```

### GlobalManagerLayout
```tsx
<Button onClick={() => {
  console.log("🚪 Logging out...");
  AuthManager.clearAuth();
  console.log("✅ Auth cleared, redirecting to login");
  setLocation("/");
}}>
  Logout
</Button>
```

## Security Considerations

### Token Expiration
- Access tokens expire after 30 minutes (backend setting)
- Refresh tokens expire after 7 days (backend setting)
- Frontend should implement token refresh logic before expiration
- Backend validates token on each protected API call

### Token Storage
- Tokens stored in localStorage (persistent across sessions)
- Alternative: sessionStorage (clears when browser closes)
- Consider: Secure, httpOnly cookies for production

### HTTPS Required
- Always use HTTPS in production
- Prevents token interception
- Protects user credentials during login

## Testing

### Manual Testing Steps

1. **Login Persistence:**
   - Login as a user
   - Refresh the page → Should stay logged in
   - Close and reopen browser → Should stay logged in
   - Navigate to `/` → Should redirect to dashboard

2. **Logout:**
   - Click logout button
   - Should redirect to login page
   - Try accessing `/dashboard` → Should redirect to login
   - Browser refresh → Should stay on login page

3. **Protected Routes:**
   - Without login, access `/dashboard` → Redirect to login
   - Login and access `/dashboard` → Access granted
   - Login as regular user, access `/admin/tenants` → Redirect to dashboard

4. **Guest Routes:**
   - Login successfully
   - Try accessing `/` or `/signup` → Redirect to dashboard
   - Logout
   - Access `/` or `/signup` → Access granted

## Troubleshooting

### Issue: User gets logged out on page refresh
- Check localStorage for tokens
- Verify tokens are being stored correctly
- Check browser console for errors

### Issue: User can't access protected routes after login
- Verify `AuthManager.setAuth()` is called after login
- Check token format in localStorage
- Verify `isAuthenticated()` returns true

### Issue: Already logged-in users can access login page
- Ensure login route is wrapped in `<GuestRoute>`
- Check `GuestRoute` component logic
- Verify redirection is working

## Future Enhancements

1. **Token Refresh:**
   - Implement automatic token refresh before expiration
   - Use refresh token to get new access token
   - Handle refresh token expiration gracefully

2. **Remember Me:**
   - Add checkbox on login page
   - Use sessionStorage if not checked
   - Use localStorage if checked

3. **Multi-tab Sync:**
   - Listen to localStorage changes
   - Sync logout across all tabs
   - Handle concurrent logins

4. **Token Rotation:**
   - Rotate refresh tokens on use
   - Implement token blacklisting
   - Add device tracking

## Related Files

- `/frontend/src/components/ProtectedRoute.tsx` - Protected route wrapper
- `/frontend/src/components/GuestRoute.tsx` - Guest route wrapper
- `/frontend/src/lib/auth.ts` - Auth manager utilities
- `/frontend/src/App.tsx` - Route configuration
- `/frontend/src/layouts/UserLayout.tsx` - User layout with logout
- `/frontend/src/layouts/AdminLayout.tsx` - Admin layout with logout
- `/frontend/src/layouts/GlobalManagerLayout.tsx` - Manager layout with logout
- `/frontend/src/pages/login.tsx` - Login page implementation
- `/backend/app/services/auth.py` - Backend auth service
- `/backend/app/dependencies.py` - Backend token validation

