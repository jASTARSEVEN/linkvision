# Access Token Usage Implementation

## ✅ How Access Tokens Work in the Application

### Overview

The application now **automatically** uses the `access_token` for all authenticated API requests. You don't need to manually pass tokens anymore!

## Implementation Details

### 1. Token Storage

When user logs in, tokens are stored in `localStorage`:
```typescript
// Stored automatically by AuthManager
localStorage.setItem('ligstream_access_token', tokens.access_token);
localStorage.setItem('ligstream_refresh_token', tokens.refresh_token);
localStorage.setItem('ligstream_user', JSON.stringify(user));
```

### 2. Automatic Token Injection

The `ApiService` class now **automatically injects** the access token for authenticated requests:

```typescript
// In api.ts
class ApiService {
  private getAccessToken(): string | null {
    return localStorage.getItem('ligstream_access_token');
  }

  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {},
    useAuth: boolean = false  // ← Flag to use authentication
  ): Promise<T> {
    // Automatically add Authorization header
    if (useAuth) {
      const token = this.getAccessToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
    // ... rest of fetch logic
  }
}
```

### 3. Login Flow with Access Token

```typescript
// Step-by-step login process

// Step 1: User logs in
const tokens = await api.login({ email, password });
// Returns: { access_token, refresh_token, token_type }

// Step 2: Store tokens in localStorage
AuthManager.setAuth(tokens, tempUserData);

// Step 3: Use access token to get full user data
const user = await api.getCurrentUser();
// This automatically uses the stored access_token!
// Backend receives: Authorization: Bearer eyJ0eXAiOiJKV1Qi...

// Step 4: Update with complete user data
AuthManager.setAuth(tokens, user);

// Step 5: Redirect to dashboard
```

## API Methods and Token Usage

### Public Endpoints (No Token Required)

```typescript
// ❌ No Authorization header sent
api.login({ email, password });
api.register({ email, username, password });
api.getLiveStreams();
```

### Protected Endpoints (Token Automatically Added)

```typescript
// ✅ Authorization: Bearer <token> automatically added
api.getCurrentUser();           // GET /users/me
api.updateCurrentUser(data);    // PUT /users/me
api.getUsers();                 // GET /users (admin)
api.getUserById(id);            // GET /users/:id (admin)
api.createStream(data);         // POST /streams
api.getMyStreams();             // GET /streams/my
```

## Example Usage in Components

### Getting Current User

```typescript
import { api } from '@/lib/api';

// Simple! No token needed - it's automatic
const user = await api.getCurrentUser();
console.log('Current user:', user);
```

**Backend receives:**
```
GET /api/v1/users/me
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
Content-Type: application/json
```

### Creating a Stream

```typescript
import { api } from '@/lib/api';

const stream = await api.createStream({
  title: 'My Live Stream',
  description: 'Streaming now!',
  is_public: true
});
```

**Backend receives:**
```
POST /api/v1/streams
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
Content-Type: application/json
Body: { "title": "My Live Stream", ... }
```

### Getting User's Streams

```typescript
import { api } from '@/lib/api';

const myStreams = await api.getMyStreams();
console.log('My streams:', myStreams);
```

## How Backend Validates the Token

1. **Frontend sends request:**
   ```
   GET /api/v1/users/me
   Authorization: Bearer eyJ0eXAi...
   ```

2. **Backend dependency (`get_current_user`) extracts token:**
   ```python
   from app.dependencies import get_current_user
   
   @router.get("/users/me")
   def get_me(current_user: User = Depends(get_current_user)):
       return current_user
   ```

3. **Token is decoded and validated:**
   ```python
   # In dependencies.py
   token = credentials.credentials  # Extract from "Bearer <token>"
   token_data = AuthService.verify_token(token)
   user = UserService.get_user_by_id(db, token_data.user_id)
   return user
   ```

4. **User data is returned to frontend**

## Token Expiration Handling

### Access Token
- **Lifetime:** 30 minutes (default)
- **Stored in:** `localStorage.ligstream_access_token`
- **Used for:** All authenticated API requests

### Refresh Token
- **Lifetime:** 7 days (default)
- **Stored in:** `localStorage.ligstream_refresh_token`
- **Used for:** Getting new access tokens when expired

### Refresh Flow (Future Enhancement)

```typescript
// When access token expires (401 error)
try {
  const response = await api.getCurrentUser();
} catch (error) {
  if (error.status === 401) {
    // Access token expired, use refresh token
    const refreshToken = AuthManager.getRefreshToken();
    const newTokens = await api.refreshToken(refreshToken);
    
    // Update stored tokens
    const user = AuthManager.getUser();
    AuthManager.setAuth(newTokens, user);
    
    // Retry original request
    const response = await api.getCurrentUser();
  }
}
```

## Security Considerations

### ✅ Good Practices (Implemented)

1. **Tokens stored in localStorage** - Persistent across sessions
2. **Automatic token injection** - No manual handling needed
3. **Bearer token format** - Standard OAuth 2.0 format
4. **HTTPS required** - In production (use env vars)

### ⚠️ Future Enhancements

1. **Token refresh on expiry** - Automatically refresh expired tokens
2. **Logout on 401** - Clear tokens and redirect to login
3. **Token validation** - Check token expiry before requests
4. **Secure cookies** - Consider using httpOnly cookies for tokens

## Testing Token Usage

### 1. Test Login with Token

```bash
# Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Response includes access_token
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJh...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJh...",
  "token_type": "bearer"
}
```

### 2. Test Protected Endpoint

```bash
# Use the access_token in Authorization header
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJh..."

# Response with user data
{
  "id": 1,
  "email": "test@example.com",
  "username": "testuser",
  ...
}
```

### 3. Test Invalid Token

```bash
# Try with invalid or expired token
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer invalid_token"

# Response: 401 Unauthorized
{
  "detail": "Could not validate credentials"
}
```

## Code Examples

### Check if Authenticated

```typescript
import { AuthManager } from '@/lib/auth';

if (AuthManager.isAuthenticated()) {
  console.log('User is logged in');
  console.log('Token:', AuthManager.getAccessToken());
} else {
  console.log('User is not logged in');
}
```

### Make Authenticated Request

```typescript
import { api } from '@/lib/api';

async function fetchUserData() {
  try {
    // Token is automatically included!
    const user = await api.getCurrentUser();
    console.log('User:', user);
  } catch (error) {
    console.error('Failed to fetch user:', error);
    // Possibly redirect to login
  }
}
```

### Logout and Clear Tokens

```typescript
import { AuthManager } from '@/lib/auth';
import { useLocation } from 'wouter';

function LogoutButton() {
  const [, setLocation] = useLocation();
  
  const handleLogout = () => {
    // Clear all stored tokens and user data
    AuthManager.clearAuth();
    
    // Redirect to login
    setLocation('/login');
  };
  
  return <button onClick={handleLogout}>Logout</button>;
}
```

## API Method Reference

| Method | Endpoint | Auth Required | Description |
|--------|----------|--------------|-------------|
| `api.login()` | POST /auth/login | ❌ No | Login user |
| `api.register()` | POST /auth/register | ❌ No | Register user |
| `api.getCurrentUser()` | GET /users/me | ✅ Yes | Get current user |
| `api.updateCurrentUser()` | PUT /users/me | ✅ Yes | Update user |
| `api.getUsers()` | GET /users | ✅ Yes | List users (admin) |
| `api.getUserById()` | GET /users/:id | ✅ Yes | Get user (admin) |
| `api.createStream()` | POST /streams | ✅ Yes | Create stream |
| `api.getMyStreams()` | GET /streams/my | ✅ Yes | Get user's streams |
| `api.getLiveStreams()` | GET /streams | ❌ No | Public live streams |
| `api.refreshToken()` | POST /auth/refresh | ❌ No | Refresh access token |

## Summary

✅ **Access tokens are now automatically used** for all authenticated requests
✅ **No need to manually pass tokens** to API methods
✅ **Tokens stored securely** in localStorage
✅ **Easy to use** - just call `api.getCurrentUser()` and token is included
✅ **Type-safe** - Full TypeScript support
✅ **Extensible** - Easy to add new authenticated endpoints

The implementation follows best practices and makes authentication transparent to developers using the API!

