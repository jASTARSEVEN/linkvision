# Troubleshooting 401 Unauthorized Error

## Problem: Getting 401 Response When Sending access_token

When the frontend sends the access_token, it receives a 401 Unauthorized response. This guide will help you debug and fix the issue.

## Enhanced Debugging

I've added comprehensive logging to both frontend and backend to help identify the issue.

### Frontend Logs (Browser Console)

You should now see detailed logs:

```
🌐 API Request: GET http://localhost:8000/api/v1/users/me
🔑 Using auth token: eyJ0eXAiOiJKV1QiLCJh...
📤 Request config: {
  url: "http://localhost:8000/api/v1/users/me",
  method: "GET",
  hasAuth: true,
  headers: ["Content-Type", "Authorization"],
  hasBody: false
}
📥 Response status: 401 Unauthorized
❌ API Error (401): Could not validate credentials
```

### Backend Logs (Terminal)

You should see:

```
🔐 Validating token: eyJ0eXAiOiJKV1QiLCJh...
❌ Token validation failed: invalid token data
```

## Common Causes and Solutions

### Cause 1: Token Not Stored in localStorage

**Check:**
```javascript
// In browser console
localStorage.getItem('ligstream_access_token')
```

**If it returns `null`:**
- Token was not stored after login
- Solution: Clear localStorage and login again

**Fix:**
```javascript
localStorage.clear()
// Then login again
```

### Cause 2: Invalid or Expired Token

**Check Backend Logs:**
```
❌ Token validation failed: invalid token data
```

**Reasons:**
- Token expired (older than 30 minutes)
- Token signature invalid
- Wrong SECRET_KEY

**Solution:**
Login again to get fresh token

### Cause 3: Token Not Sent in Request

**Check Frontend Logs:**
```
🔑 Using auth token: NONE
❌ No access token found in localStorage!
```

**Solution:**
Ensure token is stored before calling `getCurrentUser()`:
```typescript
localStorage.setItem('ligstream_access_token', tokens.access_token);
const user = await api.getCurrentUser(); // Now token exists
```

### Cause 4: CORS Headers Stripping Authorization

**Check Network Tab:**
- Look at request headers
- Is `Authorization: Bearer ...` present?

**If missing:**
Check backend CORS configuration in `app/config.py`:
```python
allowed_origins = [
    "http://localhost:5173",  # Must match frontend URL
]
```

### Cause 5: Wrong API URL

**Check Frontend .env:**
```bash
VITE_API_URL=http://localhost:8000/api/v1
```

**Verify:**
```javascript
// In browser console
import.meta.env.VITE_API_URL
```

### Cause 6: Database User Not Found

**Check Backend Logs:**
```
✅ Token valid for user_id: 1
❌ User not found: 1
```

**Solution:**
User exists in token but not in database. Register the user again.

### Cause 7: User Account Inactive

**Check Backend Logs:**
```
⚠️ Inactive user attempted access: 1
```

**Solution:**
Activate user in database:
```sql
UPDATE users SET is_active = true WHERE id = 1;
```

## Step-by-Step Debugging

### Step 1: Check Browser Console

Open DevTools (F12) → Console tab. Look for:

1. **Login logs:**
   ```
   ✅ Login successful, got tokens
   ✅ Tokens stored in localStorage
   ```

2. **Token presence:**
   ```
   🔑 Using auth token: eyJ0eXAiOiJKV1QiLCJh...
   ```

3. **Request details:**
   ```
   📤 Request config: { hasAuth: true, headers: ["Authorization", ...] }
   ```

4. **Error details:**
   ```
   ❌ API Error (401): Could not validate credentials
   ```

### Step 2: Check Network Tab

1. Open DevTools → Network tab
2. Find the request to `/users/me`
3. Click on it
4. Check **Headers** section:

**Request Headers should include:**
```
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
Content-Type: application/json
```

**If Authorization header is missing:**
- Token not stored in localStorage
- Token not being read by API service

### Step 3: Check Backend Terminal

Look for these logs:

**Successful auth:**
```
🔐 Validating token: eyJ0eXAiOiJKV1QiLCJh...
✅ Token valid for user_id: 1
✅ User authenticated: 1 (test@example.com)
GET /users/me PPP- User 1 (test@example.com) accessing their profile
```

**Failed auth:**
```
🔐 Validating token: eyJ0eXAiOiJKV1QiLCJh...
❌ Token validation failed: invalid token data
```

### Step 4: Manually Test Token

```bash
# Get the token from browser console
TOKEN=$(node -pe "localStorage.getItem('ligstream_access_token')")

# Test it with cURL
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"
```

**If this works:**
- Problem is in frontend code

**If this fails with 401:**
- Problem is with token or backend

### Step 5: Check Token Validity

```bash
# Decode JWT token (without verification)
# Use https://jwt.io or:

# In Node.js
node -e "
const token = 'YOUR_TOKEN_HERE';
const payload = Buffer.from(token.split('.')[1], 'base64').toString();
console.log(JSON.parse(payload));
"
```

**Check:**
- `exp` (expiration) - Should be in future
- `sub` (user_id) - Should match existing user
- `type` - Should be "access"

## Quick Fixes

### Fix 1: Complete Reset

```bash
# Browser console
localStorage.clear()
location.reload()

# Then login again
```

### Fix 2: Check Both Servers Running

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

### Fix 3: Verify .env Files

**Backend `.env`:**
```bash
SECRET_KEY=your-secret-key-min-32-chars
DATABASE_URL=postgresql://ligstream_user:password@localhost:5432/ligstream_db
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

**Frontend `.env`:**
```bash
VITE_API_URL=http://localhost:8000/api/v1
```

### Fix 4: Test Login Flow Step by Step

```typescript
// In browser console after opening login page

// Step 1: Login
const tokens = await api.login({
  email: 'test@example.com',
  password: 'password123'
});
console.log('Tokens:', tokens);

// Step 2: Store token
localStorage.setItem('ligstream_access_token', tokens.access_token);

// Step 3: Verify storage
console.log('Stored token:', localStorage.getItem('ligstream_access_token'));

// Step 4: Test getCurrentUser
const user = await api.getCurrentUser();
console.log('User:', user);
```

## Expected Behavior

### Successful Flow

**Frontend Console:**
```
🔐 Step 1: Logging in...
🌐 API Request: POST http://localhost:8000/api/v1/auth/login
✅ Login successful, got tokens
✅ Tokens stored in localStorage
👤 Step 2: Fetching user data...
🌐 API Request: GET http://localhost:8000/api/v1/users/me
🔑 Using auth token: eyJ0eXAiOiJKV1QiLCJh...
📤 Request config: { hasAuth: true, headers: ["Content-Type", "Authorization"] }
📥 Response status: 200 OK
✅ User data retrieved: { id: 1, username: "testuser", ... }
```

**Backend Terminal:**
```
INFO: POST /api/v1/auth/login
INFO: 200 "POST /api/v1/auth/login HTTP/1.1"
INFO: 🔐 Validating token: eyJ0eXAiOiJKV1QiLCJh...
INFO: ✅ Token valid for user_id: 1
INFO: ✅ User authenticated: 1 (test@example.com)
INFO: GET /users/me PPP- User 1 (test@example.com) accessing their profile
INFO: 200 "GET /api/v1/users/me HTTP/1.1"
```

## Still Getting 401?

### Advanced Debugging

1. **Check JWT Signature:**
   ```python
   # In backend, add to auth.py
   from jose import jwt, JWTError
   
   try:
       payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
       print("Decoded payload:", payload)
   except JWTError as e:
       print("JWT Error:", e)
   ```

2. **Check Database Connection:**
   ```bash
   psql -d ligstream_db -c "SELECT id, email, is_active FROM users;"
   ```

3. **Check SECRET_KEY Matches:**
   ```bash
   # Backend
   grep SECRET_KEY backend/.env
   
   # Should be at least 32 characters
   ```

4. **Enable Debug Mode:**
   ```python
   # In backend/app/config.py
   debug: bool = True
   log_level: str = "DEBUG"
   ```

## Contact Points

If still having issues, provide:

1. **Frontend console logs** (complete output)
2. **Backend terminal logs** (complete output)
3. **Network tab screenshot** (showing headers)
4. **localStorage contents:**
   ```javascript
   console.log({
     token: localStorage.getItem('ligstream_access_token'),
     user: localStorage.getItem('ligstream_user')
   });
   ```

---

**The enhanced logging will help identify exactly where the problem occurs!**

