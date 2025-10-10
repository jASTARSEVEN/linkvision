# Authentication Flow Diagram

## 🔐 Complete User Journey

```
┌─────────────────────────────────────────────────────────────────┐
│                        INITIAL STATE                             │
│                     (Not Authenticated)                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  User navigates to http://localhost:5173/                       │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  GuestRoute checks: AuthManager.isAuthenticated()               │
│  Result: FALSE (no tokens in localStorage)                      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ✅ SHOW LOGIN PAGE                                             │
│  - Email input field                                             │
│  - Password input field                                          │
│  - Sign In button                                                │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  User enters: email@example.com / password123                   │
│  Clicks "Sign In"                                                │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  API Call: POST /api/v1/auth/login                              │
│  Request: { email: "...", password: "..." }                     │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Backend validates credentials ✓                                │
│  Returns: { access_token: "...", refresh_token: "..." }         │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Frontend stores tokens in localStorage:                        │
│  - ligstream_access_token = "eyJhbGc..."                        │
│  - ligstream_refresh_token = "eyJhbGc..."                       │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  API Call: GET /api/v1/users/me                                 │
│  Headers: { Authorization: "Bearer eyJhbGc..." }                │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Backend validates token ✓                                       │
│  Returns: { id: 1, email: "...", role: "user", ... }           │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Frontend stores user data in localStorage:                     │
│  - ligstream_user = '{"id":1,"email":"...","role":"user"}'     │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Check user role:                                                │
│  - super_admin or tenant_admin → /admin/tenants                 │
│  - user → /dashboard                                             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Navigate to /dashboard                                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ProtectedRoute checks: AuthManager.isAuthenticated()           │
│  Result: TRUE (tokens exist in localStorage)                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ✅ SHOW DASHBOARD                                              │
│  - User streams list                                             │
│  - Stream controls                                               │
│  - Logout button                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 User Refreshes Page (F5)

```
┌─────────────────────────────────────────────────────────────────┐
│  User presses F5 on /dashboard                                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Page reloads, React re-renders                                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ProtectedRoute checks: AuthManager.isAuthenticated()           │
│  localStorage.getItem('ligstream_access_token')                 │
│  Result: TRUE (tokens still in localStorage) ✓                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ✅ SHOW DASHBOARD (No redirect to login!)                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🌐 User Closes and Reopens Browser

```
┌─────────────────────────────────────────────────────────────────┐
│  User closes browser completely                                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  localStorage data PERSISTS (not cleared)                        │
│  - ligstream_access_token still exists                          │
│  - ligstream_refresh_token still exists                         │
│  - ligstream_user still exists                                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  User reopens browser                                            │
│  Navigates to http://localhost:5173/dashboard                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ProtectedRoute checks: AuthManager.isAuthenticated()           │
│  localStorage.getItem('ligstream_access_token')                 │
│  Result: TRUE (tokens still in localStorage) ✓                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ✅ SHOW DASHBOARD (Still logged in!)                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚪 User Clicks Logout

```
┌─────────────────────────────────────────────────────────────────┐
│  User on /dashboard, clicks "Logout" button                     │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  onClick handler executes:                                       │
│  AuthManager.clearAuth()                                         │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  clearAuth() removes from localStorage:                          │
│  - localStorage.removeItem('ligstream_access_token')            │
│  - localStorage.removeItem('ligstream_refresh_token')           │
│  - localStorage.removeItem('ligstream_user')                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Redirect: setLocation('/')                                      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Navigate to /                                                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  GuestRoute checks: AuthManager.isAuthenticated()               │
│  Result: FALSE (no tokens in localStorage) ✓                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ✅ SHOW LOGIN PAGE                                             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  User tries to navigate to /dashboard                            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ProtectedRoute checks: AuthManager.isAuthenticated()           │
│  Result: FALSE (no tokens) ✗                                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ↪️ REDIRECT TO LOGIN (/)                                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔁 Logged-In User Tries to Access Login Page

```
┌─────────────────────────────────────────────────────────────────┐
│  User is logged in, on /dashboard                                │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  User manually navigates to http://localhost:5173/              │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  GuestRoute checks: AuthManager.isAuthenticated()               │
│  Result: TRUE (tokens exist in localStorage) ✓                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  Get user role from AuthManager.getUser()                        │
│  role = "user"                                                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ↪️ REDIRECT TO /dashboard (Already logged in!)                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🛡️ Regular User Tries to Access Admin Route

```
┌─────────────────────────────────────────────────────────────────┐
│  Regular user (role: "user") on /dashboard                      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  User navigates to /admin/tenants                                │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ProtectedRoute checks: AuthManager.isAuthenticated()           │
│  Result: TRUE ✓                                                  │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ProtectedRoute checks: AuthManager.isAdmin()                   │
│  user.role === "tenant_admin" || "super_admin"?                 │
│  Result: FALSE (user.role = "user") ✗                           │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│  ↪️ REDIRECT TO /dashboard (Not authorized!)                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📱 Multi-Tab Behavior

```
TAB 1                          TAB 2
┌──────────────────┐          ┌──────────────────┐
│  /dashboard      │          │  /viewer         │
│  (Logged in)     │          │  (Logged in)     │
└──────────────────┘          └──────────────────┘
        ↓                              ↓
        │                              │
        │    User clicks logout        │
        │    in TAB 1                  │
        ↓                              │
┌──────────────────┐                  │
│  clearAuth()     │                  │
│  localStorage    │◄─────────────────┤ SHARED STORAGE
│  cleared         │                  │
└──────────────────┘                  │
        ↓                              │
┌──────────────────┐          ┌──────────────────┐
│  Redirect to /   │          │  Still /viewer   │
│  (Login page)    │          │  (Until refresh) │
└──────────────────┘          └──────────────────┘
                                      ↓
                              User refreshes TAB 2
                                      ↓
                              ┌──────────────────┐
                              │  isAuthenticated │
                              │  returns FALSE   │
                              └──────────────────┘
                                      ↓
                              ┌──────────────────┐
                              │  Redirect to /   │
                              │  (Login page)    │
                              └──────────────────┘

Note: To enable automatic logout across tabs without refresh,
implement localStorage event listener (future enhancement).
```

---

## 🎯 Key Decision Points

```
┌─────────────────────────────────────────────┐
│         Is user authenticated?              │
│  AuthManager.isAuthenticated()              │
└─────────────────┬───────────────────────────┘
                  │
        ┌─────────┴─────────┐
        │                   │
       YES                 NO
        │                   │
        ↓                   ↓
┌───────────────┐   ┌──────────────┐
│ Has required  │   │ Redirect to  │
│ role/perms?   │   │ Login (/)    │
└───────┬───────┘   └──────────────┘
        │
   ┌────┴────┐
   │         │
  YES       NO
   │         │
   ↓         ↓
┌──────┐ ┌─────────┐
│ Show │ │Redirect │
│ Page │ │Dashboard│
└──────┘ └─────────┘
```

---

## 🔒 localStorage Contents During Active Session

```javascript
// After successful login
localStorage = {
  "ligstream_access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "ligstream_refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "ligstream_user": '{"id":1,"email":"user@example.com","username":"testuser","role":"user","tenant_id":1,"is_active":true}'
}

// After logout
localStorage = {
  // All auth keys removed
}
```

---

## Summary of Protection

| Route | Component | Auth Check | Role Check | Redirect If... |
|-------|-----------|------------|------------|----------------|
| `/` | GuestRoute | ✅ | ❌ | Authenticated → Dashboard |
| `/signup` | GuestRoute | ✅ | ❌ | Authenticated → Dashboard |
| `/dashboard` | ProtectedRoute | ✅ | ❌ | Not authenticated → Login |
| `/viewer` | ProtectedRoute | ✅ | ❌ | Not authenticated → Login |
| `/settings` | ProtectedRoute | ✅ | ❌ | Not authenticated → Login |
| `/admin/tenants` | ProtectedRoute | ✅ | ✅ Admin | Not authenticated → Login<br>Not admin → Dashboard |
| `/admin/users` | ProtectedRoute | ✅ | ✅ Admin | Not authenticated → Login<br>Not admin → Dashboard |
| `/admin/streams` | ProtectedRoute | ✅ | ✅ Admin | Not authenticated → Login<br>Not admin → Dashboard |

