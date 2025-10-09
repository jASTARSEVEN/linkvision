# User Registration API Documentation

## Registration Endpoint

**URL:** `POST /api/v1/auth/register` 

**Content-Type:** `application/json`

## Required Fields for Registration

Based on the `UserCreate` schema in `app/schemas/user.py`:

### Required Fields:
- **email** (string) - Must be a valid email address
- **username** (string) - Minimum 3 characters, maximum 50 characters
- **password** (string) - Minimum 8 characters

### Optional Fields:
- **full_name** (string, optional) - User's full name
- **tenant_id** (integer, optional) - ID of the tenant (for multi-tenancy)

## Request Example

### Using cURL:
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "username": "john_doe",
    "password": "SecurePass123!",
    "full_name": "John Doe"
  }'
```

### Using JavaScript/Fetch:
```javascript
const response = await fetch('http://localhost:8000/api/v1/auth/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'user@example.com',
    username: 'john_doe',
    password: 'SecurePass123!',
    full_name: 'John Doe'
  })
});

const data = await response.json();
console.log(data);
```

### Using Python Requests:
```python
import requests

url = "http://localhost:8000/api/v1/auth/register"
payload = {
    "email": "user@example.com",
    "username": "john_doe",
    "password": "SecurePass123!",
    "full_name": "John Doe"
}

response = requests.post(url, json=payload)
print(response.json())
```

## Request Body Schema

```json
{
  "email": "string (required, valid email format)",
  "username": "string (required, 3-50 characters)",
  "password": "string (required, minimum 8 characters)",
  "full_name": "string (optional)",
  "tenant_id": "integer (optional)"
}
```

## Success Response

**Status Code:** `201 Created`

**Response Body:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "john_doe",
  "full_name": "John Doe",
  "role": "user",
  "is_active": true,
  "is_verified": false,
  "mfa_enabled": false,
  "tenant_id": null,
  "created_at": "2025-10-09T14:30:00.000Z",
  "last_login": null
}
```

## Error Responses

### 400 Bad Request - Email Already Exists
```json
{
  "detail": "Email already registered"
}
```

### 400 Bad Request - Username Already Exists
```json
{
  "detail": "Username already taken"
}
```

### 422 Unprocessable Entity - Validation Error
```json
{
  "detail": [
    {
      "type": "string_too_short",
      "loc": ["body", "password"],
      "msg": "String should have at least 8 characters",
      "input": "short"
    }
  ]
}
```

## Field Validation Rules

### Email:
- ✅ Must be a valid email format
- ✅ Must be unique (not already registered)
- ❌ `invalid@` - Invalid format
- ❌ `@example.com` - Invalid format

### Username:
- ✅ 3-50 characters
- ✅ Must be unique
- ✅ Can contain letters, numbers, underscores
- ❌ `ab` - Too short (less than 3 characters)
- ❌ Username with more than 50 characters

### Password:
- ✅ Minimum 8 characters
- ✅ Can contain any characters
- ❌ `pass123` - Too short (less than 8 characters)
- 💡 Recommended: Use a mix of uppercase, lowercase, numbers, and special characters

### Full Name:
- ✅ Optional field
- ✅ Any string value
- ✅ Can be null or omitted

### Tenant ID:
- ✅ Optional field
- ✅ Integer value
- ✅ Can be null or omitted
- 💡 Used for multi-tenant environments

## Testing the Endpoint

### Test Registration with Minimal Fields:
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123"
  }'
```

### Test Registration with All Fields:
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.doe@example.com",
    "username": "johndoe",
    "password": "SecurePass123!",
    "full_name": "John Doe",
    "tenant_id": 1
  }'
```

### Test with Invalid Data (too short password):
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "short"
  }'
```
Expected: 422 validation error

## Common Issues

### Issue: "Input should be a valid dictionary"
**Cause:** Sending form-data instead of JSON
**Solution:** Use `Content-Type: application/json` header and send JSON body

### Issue: "Email already registered"
**Cause:** Email is already in the database
**Solution:** Use a different email or login with existing account

### Issue: "String should have at least 8 characters"
**Cause:** Password is less than 8 characters
**Solution:** Use a password with at least 8 characters

### Issue: "String should have at least 3 characters"
**Cause:** Username is less than 3 characters
**Solution:** Use a username with at least 3 characters

## After Registration

After successful registration, you can:

1. **Login** to get access tokens:
   ```bash
   POST /api/v1/auth/login
   Body: {
     "email": "user@example.com",
     "password": "SecurePass123!"
   }
   ```

2. **Get user info** (requires authentication):
   ```bash
   GET /api/v1/users/me
   Header: Authorization: Bearer <access_token>
   ```

## API Documentation

For interactive API testing, visit:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

You can test the registration endpoint directly from the Swagger UI interface.

