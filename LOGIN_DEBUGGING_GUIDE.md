# Login Debugging Guide

## Issue: `api.getCurrentUser()` Not Working

### Changes Made to Fix

I've updated the login flow with:
1. ✅ Better token storage (store immediately after login)
2. ✅ Detailed console logging for debugging
3. ✅ Improved error handling
4. ✅ Better error messages

### Updated Login Flow

```typescript
// Step 1: Login and get tokens
const tokens = await api.login({ email, password });

// Step 2: Store tokens IMMEDIATELY in localStorage
localStorage.setItem('ligstream_access_token', tokens.access_token);
localStorage.setItem('ligstream_refresh_token', tokens.refresh_token);

// Step 3: Get user data (token is now available!)
const user = await api.getCurrentUser();

// Step 4: Store everything together
AuthManager.setAuth(tokens, user);
```

## How to Debug

### 1. Check Browser Console

Open browser DevTools (F12) and look for these logs:

**Successful Login:**
```
🔐 Step 1: Logging in...
🌐 API Request: POST http://localhost:8000/api/v1/auth/login
📥 Response status: 200
✅ API Success: { access_token: "...", refresh_token: "...", token_type: "bearer" }
✅ Login successful, got tokens
✅ Tokens stored in localStorage
👤 Step 2: Fetching user data...
🌐 API Request: GET http://localhost:8000/api/v1/users/me
🔑 Using auth token: eyJ0eXAiOiJKV1QiLCJh...
📥 Response status: 200
✅ API Success: { id: 1, email: "...", username: "...", ... }
✅ User data retrieved
✅ Complete auth data stored
🔀 Redirecting to dashboard...
```

**Failed Login:**
```
❌ API Error: Incorrect email or password
❌ Login error: Incorrect email or password
```

### 2. Check Network Tab

1. Open DevTools → Network tab
2. Try to login
3. Look for these requests:

**Request 1: Login**
```
POST http://localhost:8000/api/v1/auth/login
Status: 200
Response: { access_token, refresh_token, token_type }
```

**Request 2: Get User**
```
GET http://localhost:8000/api/v1/users/me
Headers:
  Authorization: Bearer eyJ0eXAiOiJKV1QiLCJh...
Status: 200
Response: { id, email, username, ... }
```

### 3. Check localStorage

After login, open Console and run:
```javascript
// Check if tokens are stored
localStorage.getItem('ligstream_access_token')
localStorage.getItem('ligstream_refresh_token')
localStorage.getItem('ligstream_user')
```

Should return the token strings and user data.

## Common Issues and Solutions

### Issue 1: "Network error occurred"

**Symptom:** Can't reach backend

**Check:**
```bash
# Is backend running?
curl http://localhost:8000/health

# Expected: { "status": "healthy", ... }
```

**Solution:**
```bash
cd /home/admin1/Dev/ligstream-app/backend
source venv/bin/activate
python -m app.main
```

### Issue 2: "Incorrect email or password"

**Symptom:** Login returns 401

**Check:**
- Is user registered?
- Is password correct?
- Is database populated?

**Solution:**
```bash
# Register a test user
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123"
  }'
```

### Issue 3: "Could not validate credentials"

**Symptom:** `getCurrentUser()` returns 401

**Possible Causes:**
1. Token not stored in localStorage
2. Token format incorrect
3. Backend can't decode token
4. Token expired

**Check in Console:**
```javascript
// Is token stored?
const token = localStorage.getItem('ligstream_access_token');
console.log('Token:', token);

// Is it being sent?
// Check Network tab → Headers → Authorization
```

**Solution:**
- Clear localStorage and login again
- Check backend logs for JWT errors
- Verify SECRET_KEY in backend `.env`

### Issue 4: CORS Error

**Symptom:** 
```
Access to fetch at 'http://localhost:8000/api/v1/users/me' from origin 
'http://localhost:5173' has been blocked by CORS policy
```

**Solution:**

Check backend `app/config.py`:
```python
allowed_origins: List[str] = [
    "http://localhost:5173",  # ← Frontend URL must be here
    "http://localhost:3000"
]
```

Restart backend after changes.

### Issue 5: "User not found"

**Symptom:** Token is valid but user doesn't exist

**Check:**
```bash
# Check if user exists in database
# (adjust connection string as needed)
psql -d ligstream_db -c "SELECT id, email, username FROM users;"
```

**Solution:**
- Register the user
- Or check if user was deleted

## Testing Steps

### 1. Clean Test

```bash
# Clear all data
localStorage.clear()

# Open login page
# Enter credentials
# Watch console logs
```

### 2. Manual API Test

```bash
# Step 1: Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Copy access_token from response

# Step 2: Get user
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer <paste_token_here>"

# Should return user data
```

### 3. Check Both Servers

```bash
# Terminal 1: Backend
cd backend
source venv/bin/activate
python -m app.main
# Should show: Uvicorn running on http://0.0.0.0:8000

# Terminal 2: Frontend  
cd frontend
npm run dev
# Should show: Local: http://localhost:5173
```

## Quick Fixes

### Fix 1: Clear Everything and Restart

```bash
# In browser console
localStorage.clear()
location.reload()

# Restart backend
# Ctrl+C in terminal
cd backend
python -m app.main

# Restart frontend
# Ctrl+C in terminal
cd frontend
npm run dev
```

### Fix 2: Check .env Files

**Backend `.env`:**
```bash
DATABASE_URL=postgresql://ligstream_user:password@localhost:5432/ligstream_db
SECRET_KEY=your-secret-key-here-min-32-chars
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

**Frontend `.env`:**
```bash
VITE_API_URL=http://localhost:8000/api/v1
```

### Fix 3: Rebuild Frontend

```bash
cd frontend
rm -rf node_modules/.vite
npm run dev
```

## What to Check in Order

1. ✅ Backend is running on port 8000
2. ✅ Frontend is running on port 5173
3. ✅ User is registered in database
4. ✅ CORS allows localhost:5173
5. ✅ .env files are configured
6. ✅ localStorage is accessible
7. ✅ Network tab shows requests
8. ✅ Console shows logs

## Success Criteria

When working properly, you should see:

✅ Login button shows "Signing in..."
✅ Console shows all log messages
✅ Network tab shows 2 successful requests (login, getCurrentUser)
✅ localStorage contains tokens and user
✅ Redirects to dashboard
✅ Toast notification appears

## Still Not Working?

### Get More Information

Add this to see full error details:

```typescript
// In login.tsx, catch block:
catch (error) {
  console.error('❌ Full error object:', error);
  console.error('❌ Error stack:', error.stack);
  console.error('❌ Error type:', typeof error);
  
  // ... rest of error handling
}
```

### Check Backend Logs

Look at backend terminal for errors:
```
ERROR:    Exception in ASGI application
...
```

### Export Debug Info

```javascript
// In browser console
const debugInfo = {
  hasToken: !!localStorage.getItem('ligstream_access_token'),
  hasUser: !!localStorage.getItem('ligstream_user'),
  apiUrl: import.meta.env.VITE_API_URL,
  timestamp: new Date().toISOString()
};
console.log('Debug Info:', JSON.stringify(debugInfo, null, 2));
```

## Contact Points

If still having issues, provide:
1. Console logs (from browser DevTools)
2. Network tab screenshots
3. Backend terminal output
4. localStorage contents
5. .env file contents (redact sensitive data)

---

**Remember:** The detailed logging will help identify exactly where the issue occurs!

