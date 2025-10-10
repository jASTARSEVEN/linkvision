# /api/v1/users/me Endpoint Documentation

## ✅ Endpoint Already Exists!

The `/api/v1/users/me` endpoint is **already implemented** and fully functional with access token authentication.

## Endpoint Details

### GET /api/v1/users/me

**Description:** Get current authenticated user information

**Authentication:** Required (Bearer Token)

**Method:** GET

**URL:** `http://localhost:8000/api/v1/users/me`

## How It Works

### 1. Frontend Request

```typescript
// Frontend code (automatic token injection)
import { api } from '@/lib/api';

const user = await api.getCurrentUser();
```

**HTTP Request Sent:**
```http
GET /api/v1/users/me HTTP/1.1
Host: localhost:8000
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOjEsImVtYWlsIjoidGVzdEBleGFtcGxlLmNvbSIsInJvbGUiOiJ1c2VyIiwiZXhwIjoxNzYwMDQzNjAwLCJ0eXBlIjoiYWNjZXNzIn0...
Content-Type: application/json
```

### 2. Backend Processing

#### Step 1: Extract Token from Header

```python
# In app/dependencies.py
@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return current_user
```

The `Depends(get_current_user)` dependency extracts and validates the token.

#### Step 2: Validate Token (app/dependencies.py)

```python
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """
    Get current authenticated user from token
    """
    # Extract token from "Bearer <token>" header
    token = credentials.credentials
    
    # Verify and decode JWT token
    token_data = AuthService.verify_token(token)
    
    if token_data is None or token_data.user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Get user from database
    user = UserService.get_user_by_id(db, token_data.user_id)
    
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user"
        )
    
    return user
```

#### Step 3: Verify Token (app/services/auth.py)

```python
@staticmethod
def verify_token(token: str) -> Optional[TokenData]:
    """Verify and decode JWT token"""
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm]
        )
        user_id: int = payload.get("sub")
        email: str = payload.get("email")
        role: str = payload.get("role")
        
        if user_id is None:
            return None
        
        return TokenData(user_id=user_id, email=email, role=role)
    except JWTError:
        return None
```

#### Step 4: Return User Data

```python
# In app/api/users.py
@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return current_user  # ← Returns authenticated user
```

### 3. Backend Response

**Success (200 OK):**
```json
{
  "id": 1,
  "email": "test@example.com",
  "username": "testuser",
  "full_name": "Test User",
  "role": "user",
  "is_active": true,
  "is_verified": false,
  "mfa_enabled": false,
  "tenant_id": null,
  "created_at": "2025-10-09T14:30:00.000Z",
  "last_login": "2025-10-09T15:00:00.000Z"
}
```

**Error - Invalid Token (401 Unauthorized):**
```json
{
  "detail": "Could not validate credentials"
}
```

**Error - User Not Found (401 Unauthorized):**
```json
{
  "detail": "User not found"
}
```

**Error - Inactive User (403 Forbidden):**
```json
{
  "detail": "Inactive user"
}
```

## Testing the Endpoint

### 1. Using cURL

#### Step 1: Login to get token
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**Response:**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer"
}
```

#### Step 2: Use the access_token
```bash
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9..."
```

**Response:**
```json
{
  "id": 1,
  "email": "test@example.com",
  "username": "testuser",
  "full_name": "Test User",
  "role": "user",
  "is_active": true,
  "is_verified": false,
  "mfa_enabled": false,
  "tenant_id": null,
  "created_at": "2025-10-09T14:30:00.000Z",
  "last_login": "2025-10-09T15:00:00.000Z"
}
```

### 2. Using Python Requests

```python
import requests

# Step 1: Login
login_response = requests.post(
    'http://localhost:8000/api/v1/auth/login',
    json={'email': 'test@example.com', 'password': 'password123'}
)
tokens = login_response.json()
access_token = tokens['access_token']

# Step 2: Get current user
headers = {'Authorization': f'Bearer {access_token}'}
user_response = requests.get(
    'http://localhost:8000/api/v1/users/me',
    headers=headers
)
user = user_response.json()
print(f"Logged in as: {user['username']}")
```

### 3. Using Frontend (Automatic)

```typescript
import { api } from '@/lib/api';

// Token is automatically included!
const user = await api.getCurrentUser();
console.log('Current user:', user.username);
```

### 4. Using Swagger UI

1. Open http://localhost:8000/docs
2. Click "Authorize" button (top right)
3. Enter: `Bearer <your_access_token>`
4. Click "Authorize"
5. Try the `GET /api/v1/users/me` endpoint
6. Click "Execute"

## Token Structure

The access token is a JWT with the following payload:

```json
{
  "sub": 1,                    // User ID
  "email": "test@example.com", // User email
  "role": "user",              // User role
  "exp": 1760043600,           // Expiration timestamp
  "type": "access"             // Token type
}
```

**Token Lifetime:** 30 minutes (configurable in `app/config.py`)

## Security Features

### ✅ Implemented Security Measures

1. **JWT Token Verification**
   - Tokens are cryptographically signed
   - Expiration is enforced
   - Invalid tokens are rejected

2. **Bearer Token Scheme**
   - Standard OAuth 2.0 format
   - Token sent in `Authorization` header

3. **User Validation**
   - User must exist in database
   - User must be active
   - Token payload validated

4. **Error Handling**
   - Clear error messages
   - Proper HTTP status codes
   - Security headers included

## Related Endpoints

### PUT /api/v1/users/me

**Description:** Update current user information

**Authentication:** Required (Bearer Token)

**Request Body:**
```json
{
  "email": "newemail@example.com",
  "username": "newusername",
  "full_name": "New Name",
  "password": "newpassword123"
}
```

**Response:**
```json
{
  "id": 1,
  "email": "newemail@example.com",
  "username": "newusername",
  "full_name": "New Name",
  "role": "user",
  "is_active": true,
  "is_verified": false,
  "mfa_enabled": false,
  "tenant_id": null,
  "created_at": "2025-10-09T14:30:00.000Z",
  "last_login": "2025-10-09T15:00:00.000Z"
}
```

**Note:** Users cannot update their own role.

## Code Reference

### Backend Files

| File | Purpose |
|------|---------|
| `app/api/users.py` | Endpoint definition |
| `app/dependencies.py` | Token extraction & validation |
| `app/services/auth.py` | JWT token verification |
| `app/services/user.py` | User database operations |
| `app/schemas/user.py` | Request/response models |

### Frontend Files

| File | Purpose |
|------|---------|
| `src/lib/api.ts` | API service with auto token injection |
| `src/lib/auth.ts` | Token storage management |
| `src/hooks/useAuth.ts` | React hook for auth state |
| `src/pages/login.tsx` | Login page with token handling |

## Troubleshooting

### Issue: "Could not validate credentials"

**Possible Causes:**
- Invalid token format
- Token expired (>30 minutes old)
- Token signature invalid
- Wrong secret key

**Solution:**
```bash
# Login again to get fresh token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Issue: "User not found"

**Possible Causes:**
- User was deleted from database
- Token contains invalid user_id

**Solution:**
- Register/create user again
- Login with valid credentials

### Issue: "Inactive user"

**Possible Causes:**
- User account was deactivated
- `is_active` field is False

**Solution:**
- Contact admin to reactivate account
- Or update in database: `UPDATE users SET is_active = true WHERE id = 1;`

### Issue: Missing Authorization header

**Error:**
```json
{
  "detail": "Not authenticated"
}
```

**Solution:**
- Ensure `Authorization: Bearer <token>` header is included
- Check token is stored in localStorage
- Verify frontend is calling `api.getCurrentUser()` correctly

## Summary

✅ The `/api/v1/users/me` endpoint is **fully implemented** and working
✅ Uses **Bearer token authentication** (OAuth 2.0 standard)
✅ Automatically validates **access_token** from `Authorization` header
✅ Returns **current authenticated user** information
✅ Includes proper **error handling** and security
✅ Frontend automatically includes token in requests

**The endpoint is ready to use!** 🎉

