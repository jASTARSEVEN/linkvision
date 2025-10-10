# Quick Start - Authentication Integration

## ✅ Complete! Login & Signup Now Work With Backend

### What Happens When User Logs In

1. **User enters email & password** in `/login`
2. **Frontend calls** `POST http://localhost:8000/api/v1/auth/login`
3. **Backend validates** credentials and returns tokens
4. **Frontend stores** tokens & user data in localStorage
5. **User gets redirected** to dashboard (or admin panel for admins)

### What Happens When User Registers

1. **User fills form** in `/signup`
2. **Frontend calls** `POST http://localhost:8000/api/v1/auth/register`
3. **Backend creates** new user account
4. **Frontend auto-logins** the user
5. **User gets redirected** to dashboard

## Test It Now!

### 1. Start Backend
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
python -m app.main
```
✅ Backend running at: http://localhost:8000

### 2. Create Frontend .env File
```bash
cd /home/admin1/Dev/ligstream-app/frontend
echo "VITE_API_URL=http://localhost:8000/api/v1" > .env
```

### 3. Start Frontend
```bash
npm run dev
```
✅ Frontend running at: http://localhost:5173

### 4. Test Registration
1. Go to http://localhost:5173/signup
2. Enter:
   - Email: `test@example.com`
   - Username: `testuser`
   - Password: `password123`
3. Click "Sign Up"
4. ✅ Should auto-login and redirect to dashboard!

### 5. Test Login
1. Go to http://localhost:5173/login
2. Enter:
   - Email: `test@example.com`
   - Password: `password123`
3. Click "Sign In"
4. ✅ Should login and redirect to dashboard!

## Files Created/Modified

### New Files:
- `frontend/src/lib/api.ts` - API calls to backend
- `frontend/src/lib/auth.ts` - Auth state management

### Updated Files:
- `frontend/src/pages/login.tsx` - Real backend integration
- `frontend/src/pages/signup.tsx` - Real backend integration
- `frontend/src/components/LoginPage.tsx` - Email input
- `frontend/src/components/SignUpPage.tsx` - Full name field

## How to Use Auth in Your Code

```typescript
import { AuthManager } from '@/lib/auth';
import { api } from '@/lib/api';

// Check if user is logged in
if (AuthManager.isAuthenticated()) {
  const user = AuthManager.getUser();
  console.log('Logged in as:', user.username);
}

// Check if admin
if (AuthManager.isAdmin()) {
  console.log('User is admin');
}

// Make authenticated API call
const token = AuthManager.getAccessToken();
const userData = await api.getCurrentUser(token);

// Logout
AuthManager.clearAuth();
```

## What's Stored

After login, these are saved in localStorage:
- `ligstream_access_token` - JWT token for API calls
- `ligstream_refresh_token` - Token to refresh access
- `ligstream_user` - User profile data

## Backend Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/auth/login` | POST | Login user |
| `/api/v1/auth/register` | POST | Register user |
| `/api/v1/users/me` | GET | Get user info |

## Need Help?

- Check `AUTHENTICATION_IMPLEMENTATION.md` for detailed docs
- Check `API_REGISTRATION.md` for API details
- Check backend logs for errors
- Check browser console for frontend errors

## Success! 🎉

Your authentication is now fully working!

