# /api/v1/users/me Endpoint Implementation

## ✅ Endpoint Fully Implemented and Enhanced

The `/api/v1/users/me` endpoint is now fully implemented with comprehensive documentation, logging, and error handling.

## Implementation Details

### File Location
**`backend/app/api/users.py`** (lines 20-49)

### Endpoint Definition

```python
@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    """
    Get current authenticated user information using access_token
    
    This endpoint validates the Bearer token from the Authorization header,
    decodes the JWT token, verifies the user exists and is active,
    then returns the user's profile information.
    """
    logger.info(f"GET /users/me - User {current_user.id} ({current_user.email}) accessing their profile")
    return current_user
```

## How It Works

### 1. Request Flow

```
Client Request
     ↓
[Authorization: Bearer <access_token>] → FastAPI receives request
     ↓
Depends(get_current_user) → Extract token from header
     ↓
AuthService.verify_token() → Decode and validate JWT
     ↓
UserService.get_user_by_id() → Fetch user from database
     ↓
Validate user.is_active → Check if account is active
     ↓
Return UserResponse → Send user data to client
```

### 2. Token Validation Process

**Step 1: Extract Token** (`app/dependencies.py`)
```python
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    # Extracts "Bearer <token>" from Authorization header
    token = credentials.credentials
```

**Step 2: Verify JWT** (`app/services/auth.py`)
```python
@staticmethod
def verify_token(token: str) -> Optional[TokenData]:
    payload = jwt.decode(
        token,
        settings.secret_key,
        algorithms=[settings.algorithm]
    )
    user_id = payload.get("sub")
    return TokenData(user_id=user_id, email=..., role=...)
```

**Step 3: Fetch User** (`app/services/user.py`)
```python
user = UserService.get_user_by_id(db, token_data.user_id)
```

**Step 4: Validate & Return**
```python
if not user.is_active:
    raise HTTPException(status_code=403, detail="Inactive user")
return user
```

## API Specification

### GET /api/v1/users/me

**Description:** Get current authenticated user information

**Authentication:** Required (Bearer Token in Authorization header)

**Request Headers:**
```
Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
Content-Type: application/json
```

**Success Response (200 OK):**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "johndoe",
  "full_name": "John Doe",
  "role": "user",
  "is_active": true,
  "is_verified": false,
  "mfa_enabled": false,
  "tenant_id": null,
  "created_at": "2025-10-09T14:30:00.000Z",
  "last_login": "2025-10-09T15:00:00.000Z"
}
```

**Error Responses:**

**401 Unauthorized - Invalid Token:**
```json
{
  "detail": "Could not validate credentials"
}
```

**401 Unauthorized - User Not Found:**
```json
{
  "detail": "User not found"
}
```

**403 Forbidden - Inactive User:**
```json
{
  "detail": "Inactive user"
}
```

**403 Forbidden - No Token:**
```json
{
  "detail": "Not authenticated"
}
```

### PUT /api/v1/users/me

**Description:** Update current authenticated user information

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

**Note:** All fields are optional. Users cannot update their own `role`.

**Success Response (200 OK):**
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

**Error Responses:**

**400 Bad Request - Email Already Taken:**
```json
{
  "detail": "Email already registered"
}
```

**400 Bad Request - Username Already Taken:**
```json
{
  "detail": "Username already taken"
}
```

**403 Forbidden - Attempting to Update Role:**
```json
{
  "detail": "Cannot update own role"
}
```

## Usage Examples

### Example 1: cURL

```bash
# Login first to get token
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Use the access_token from response
TOKEN="eyJ0eXAiOiJKV1QiLCJh..."

# Get current user
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"

# Update current user
curl -X PUT http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Updated Name"}'
```

### Example 2: Python

```python
import requests

# Login
response = requests.post(
    'http://localhost:8000/api/v1/auth/login',
    json={'email': 'test@example.com', 'password': 'password123'}
)
token = response.json()['access_token']

# Get current user
headers = {'Authorization': f'Bearer {token}'}
user = requests.get('http://localhost:8000/api/v1/users/me', headers=headers)
print(user.json())

# Update current user
update_data = {'full_name': 'New Name'}
updated = requests.put(
    'http://localhost:8000/api/v1/users/me',
    headers=headers,
    json=update_data
)
print(updated.json())
```

### Example 3: JavaScript/Frontend

```typescript
import { api } from '@/lib/api';

// Get current user (token automatically included)
const user = await api.getCurrentUser();
console.log('Current user:', user);

// Update current user
const updated = await api.updateCurrentUser({
  full_name: 'New Name'
});
console.log('Updated user:', updated);
```

### Example 4: Swagger UI

1. Open http://localhost:8000/docs
2. Click "Authorize" button (lock icon, top right)
3. Enter: `Bearer <your_access_token>`
4. Click "Authorize", then "Close"
5. Expand `GET /api/v1/users/me`
6. Click "Try it out" then "Execute"
7. View response

## Logging

The endpoint now includes comprehensive logging:

**Successful Request:**
```
INFO: GET /users/me - User 1 (test@example.com) accessing their profile
```

**Update Request:**
```
INFO: PUT /users/me - User 1 (test@example.com) updating their profile
INFO: User 1 profile updated successfully
```

**Failed Update (role change attempt):**
```
WARNING: User 1 attempted to update their own role
```

**Failed Update (validation error):**
```
ERROR: Failed to update user 1: Email already registered
```

## Security Features

### ✅ Implemented Security

1. **JWT Token Verification**
   - Token signature validation
   - Expiration check (30 minutes)
   - Algorithm verification (HS256)

2. **User Validation**
   - User must exist in database
   - User must be active (`is_active = true`)
   - Token payload must be valid

3. **Authorization**
   - Only authenticated users can access
   - Users can only see/update their own data
   - Role updates require admin privileges

4. **Error Handling**
   - No sensitive information in error messages
   - Proper HTTP status codes
   - Security headers included

## Testing

### Manual Test with cURL

```bash
# 1. Register a user
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123"
  }'

# 2. Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'

# Copy access_token from response

# 3. Get current user
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer <paste_token_here>"

# Should return user data ✅
```

### Test with Frontend

```bash
# 1. Start backend
cd backend
python -m app.main

# 2. Start frontend
cd frontend
npm run dev

# 3. Open http://localhost:5173/login
# 4. Login with credentials
# 5. Check browser console for logs
# 6. User should be redirected to dashboard
```

## Related Files

### Backend Files

| File | Purpose |
|------|---------|
| `app/api/users.py` | Endpoint implementation |
| `app/dependencies.py` | Token extraction & validation |
| `app/services/auth.py` | JWT verification |
| `app/services/user.py` | User database operations |
| `app/models/user.py` | User database model |
| `app/schemas/user.py` | Request/response schemas |

### Frontend Files

| File | Purpose |
|------|---------|
| `src/lib/api.ts` | API service (auto token injection) |
| `src/lib/auth.ts` | Auth state management |
| `src/hooks/useAuth.ts` | React auth hook |
| `src/pages/login.tsx` | Login page with token handling |

## Summary

✅ **GET /api/v1/users/me** - Fully implemented with access token authentication
✅ **PUT /api/v1/users/me** - Fully implemented with access token authentication
✅ **Comprehensive documentation** - Detailed API docs and examples
✅ **Enhanced logging** - All requests logged for debugging
✅ **Error handling** - Clear, secure error messages
✅ **Security** - JWT validation, user verification, authorization
✅ **Frontend integration** - Automatic token injection
✅ **Testing** - Multiple testing methods provided

**The endpoint is production-ready!** 🎉

