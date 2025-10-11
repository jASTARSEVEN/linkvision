# Manager Users CRUD - Test Script

## 🧪 Comprehensive Test Plan

### Prerequisites
- [ ] Backend server is running (`uvicorn app.main:app --reload`)
- [ ] Frontend dev server is running (`npm run dev`)
- [ ] Database is seeded with test data
- [ ] At least one tenant exists
- [ ] At least one global manager with tenant_id assigned

## Test Environment Setup

### 1. Create Test Data (if needed)

#### Create a Test Tenant
```bash
curl -X POST "http://localhost:8000/api/v1/tenants" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Tenant",
    "subdomain": "testcorp",
    "description": "Test tenant for CRUD operations",
    "status": "active"
  }'
```

#### Create a Test Manager
```bash
curl -X POST "http://localhost:8000/api/v1/users" \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testmanager",
    "email": "manager@test.com",
    "password": "password123",
    "role": "tenant_admin",
    "tenant_id": 1
  }'
```

## 🔍 Test Cases

### Test Suite 1: Create User Functionality

#### TC-001: Create User with Role "User"
**Steps:**
1. Login as manager: `manager@test.com` / `password123`
2. Navigate to `/manager/users`
3. Click "Create User" button
4. Fill form:
   - Username: `testuser1`
   - Email: `testuser1@test.com`
   - Password: `password123`
   - Full Name: `Test User One`
   - Role: `User`
5. Click "Create User"

**Expected Results:**
- ✅ Success toast appears: "User created - testuser1 has been created successfully"
- ✅ New user appears in the user list
- ✅ User has badge showing "user" role
- ✅ User has badge showing "active" status
- ✅ Console shows: "✅ Loaded X tenant users" (X increased by 1)

**Verification:**
```bash
# Check in database
SELECT username, email, role, tenant_id FROM users WHERE username = 'testuser1';
# Should show: testuser1 | testuser1@test.com | user | 1
```

---

#### TC-002: Create User with Role "Tenant Admin"
**Steps:**
1. Click "Create User" button
2. Fill form:
   - Username: `testadmin1`
   - Email: `testadmin1@test.com`
   - Password: `password123`
   - Full Name: `Test Admin One`
   - Role: `Tenant Admin`
3. Click "Create User"

**Expected Results:**
- ✅ Success toast appears
- ✅ New user has "tenant_admin" role badge
- ✅ User appears in list with correct information

---

#### TC-003: Create User - Form Validation
**Steps:**
1. Click "Create User" button
2. Leave all fields empty
3. Try to click "Create User" button

**Expected Results:**
- ✅ "Create User" button is disabled
- ✅ Cannot submit form

**Steps (continued):**
4. Fill only username field
5. Check button state

**Expected Results:**
- ✅ Button still disabled (email and password required)

**Steps (continued):**
6. Fill all required fields
7. Check button state

**Expected Results:**
- ✅ Button becomes enabled

---

#### TC-004: Create User - Duplicate Email
**Steps:**
1. Click "Create User" button
2. Fill form with email that already exists: `testuser1@test.com`
3. Submit form

**Expected Results:**
- ✅ Error toast appears
- ✅ Error message indicates email already exists
- ✅ User is not created

---

#### TC-005: Create User - Weak Password
**Steps:**
1. Click "Create User" button
2. Fill form with password less than 8 characters: `pass123`
3. Submit form

**Expected Results:**
- ✅ Error toast appears
- ✅ Error indicates password too short
- ✅ User is not created

---

### Test Suite 2: Read/Filter Users

#### TC-101: Load All Users
**Steps:**
1. Navigate to `/manager/users`
2. Wait for page to load

**Expected Results:**
- ✅ Loading spinner appears briefly
- ✅ User list displays all tenant users
- ✅ User count is accurate (e.g., "3 users total")
- ✅ Each user shows: avatar, username, email, full name, role badge, status badge
- ✅ Console logs: "📥 Loading all tenant users..." and "✅ Loaded X tenant users"

---

#### TC-102: Search/Filter by Username
**Steps:**
1. Type "testuser" in search bar

**Expected Results:**
- ✅ List filters in real-time
- ✅ Only users with "testuser" in username appear
- ✅ User count updates (e.g., "2 users found")

---

#### TC-103: Search/Filter by Email
**Steps:**
1. Clear search
2. Type "@test.com" in search bar

**Expected Results:**
- ✅ All users with that email domain appear
- ✅ Count updates correctly

---

#### TC-104: Search - No Results
**Steps:**
1. Type "nonexistentuser" in search bar

**Expected Results:**
- ✅ Empty state appears with search icon
- ✅ Message: "No users found matching 'nonexistentuser'"
- ✅ Suggestion: "Try a different search term"

---

#### TC-105: Clear Search
**Steps:**
1. Search for something
2. Clear search input

**Expected Results:**
- ✅ All users reappear
- ✅ Count shows total users

---

### Test Suite 3: Update User

#### TC-201: Edit Username
**Steps:**
1. Click "Edit" button on `testuser1`
2. Change username to `testuser1_updated`
3. Click "Save Changes"

**Expected Results:**
- ✅ Success toast: "User updated - testuser1_updated has been updated successfully"
- ✅ User list refreshes
- ✅ Updated username appears in list

---

#### TC-202: Edit Email
**Steps:**
1. Click "Edit" on a user
2. Change email to new valid email
3. Save changes

**Expected Results:**
- ✅ Success toast appears
- ✅ New email appears in user list

---

#### TC-203: Change User Role
**Steps:**
1. Click "Edit" on user with "user" role
2. Change role dropdown to "Tenant Admin"
3. Save changes

**Expected Results:**
- ✅ Success toast appears
- ✅ Role badge changes from "user" to "tenant_admin"

---

#### TC-204: Toggle Active Status
**Steps:**
1. Click "Edit" on an active user
2. Uncheck "Active Account" checkbox
3. Save changes

**Expected Results:**
- ✅ Success toast appears
- ✅ Status badge changes from "active" to "inactive"
- ✅ "Impersonate" button disappears (only active users can be impersonated)

---

#### TC-205: Edit - Cancel
**Steps:**
1. Click "Edit" on a user
2. Make some changes
3. Click "Cancel"

**Expected Results:**
- ✅ Dialog closes
- ✅ No changes saved
- ✅ User data remains unchanged in list

---

#### TC-206: Edit - Duplicate Email
**Steps:**
1. Click "Edit" on user A
2. Change email to user B's email (already exists)
3. Save changes

**Expected Results:**
- ✅ Error toast appears
- ✅ Error indicates email already in use
- ✅ Changes not saved

---

### Test Suite 4: Delete User

#### TC-301: Delete User - Confirm
**Steps:**
1. Count total users
2. Click "Delete" button on `testuser1_updated`
3. Verify confirmation dialog shows correct username and email
4. Click "Delete User"

**Expected Results:**
- ✅ Success toast: "User deleted - testuser1_updated has been deleted successfully"
- ✅ User removed from list
- ✅ User count decreases by 1

**Verification:**
```bash
# Check in database
SELECT * FROM users WHERE username = 'testuser1_updated';
# Should return no rows
```

---

#### TC-302: Delete User - Cancel
**Steps:**
1. Count total users
2. Click "Delete" on a user
3. Click "Cancel" in confirmation dialog

**Expected Results:**
- ✅ Dialog closes
- ✅ User NOT deleted
- ✅ User count unchanged

---

#### TC-303: Delete Multiple Users
**Steps:**
1. Delete user A
2. Delete user B
3. Delete user C

**Expected Results:**
- ✅ Each deletion shows success toast
- ✅ User count decreases correctly after each deletion
- ✅ All deleted users removed from list

---

### Test Suite 5: Tenant Isolation

#### TC-401: Verify Tenant Isolation
**Prerequisites:**
- Two tenants exist (Tenant 1, Tenant 2)
- Manager A assigned to Tenant 1
- Manager B assigned to Tenant 2
- Each tenant has different users

**Steps:**
1. Login as Manager A
2. Navigate to `/manager/users`
3. Note the users in the list (e.g., user1, user2)
4. Logout
5. Login as Manager B
6. Navigate to `/manager/users`
7. Note the users in the list

**Expected Results:**
- ✅ Manager A sees only Tenant 1 users
- ✅ Manager B sees only Tenant 2 users
- ✅ No overlap between user lists
- ✅ Console shows different tenant IDs: "🔍 Current User Tenant ID: 1" vs "🔍 Current User Tenant ID: 2"

---

#### TC-402: Create User in Correct Tenant
**Steps:**
1. Login as Manager A (Tenant 1)
2. Create user: `tenant1_user`
3. Logout and login as Manager B (Tenant 2)
4. Check user list

**Expected Results:**
- ✅ `tenant1_user` does NOT appear in Manager B's list
- ✅ Only Manager A can see `tenant1_user`

**Verification:**
```bash
SELECT username, tenant_id FROM users WHERE username = 'tenant1_user';
# Should show: tenant1_user | 1
```

---

### Test Suite 6: User Impersonation

#### TC-501: Impersonate Active User
**Steps:**
1. Click "Impersonate" on an active user
2. Observe the banner

**Expected Results:**
- ✅ Yellow/amber banner appears at top
- ✅ Banner shows: "Currently viewing as: {username}"
- ✅ User's email displayed in banner
- ✅ "Stop Impersonation" button visible

---

#### TC-502: Stop Impersonation
**Steps:**
1. While impersonating, click "Stop Impersonation"

**Expected Results:**
- ✅ Banner disappears
- ✅ Toast: "Impersonation stopped - Returned to your account"

---

#### TC-503: Inactive User - No Impersonate
**Steps:**
1. Create or edit a user to be inactive
2. Look for "Impersonate" button on that user

**Expected Results:**
- ✅ "Impersonate" button does NOT appear for inactive users
- ✅ Only "Edit" and "Delete" buttons visible

---

### Test Suite 7: Role Restrictions

#### TC-601: Super Admin Role Not Available
**Steps:**
1. Open "Create User" dialog
2. Click on Role dropdown
3. Check available options

**Expected Results:**
- ✅ Dropdown shows: "User" and "Tenant Admin"
- ✅ "Super Admin" option NOT available

---

#### TC-602: Role Description
**Steps:**
1. Open "Create User" dialog
2. Look below Role dropdown

**Expected Results:**
- ✅ Helpful text appears: "Users can access their resources. Tenant Admins can manage users within the tenant."

---

### Test Suite 8: Error Handling

#### TC-701: Backend Unavailable
**Steps:**
1. Stop backend server
2. Try to load `/manager/users`

**Expected Results:**
- ✅ Error toast appears
- ✅ Message: "Failed to load users"
- ✅ Description: "Network error occurred" or similar

---

#### TC-702: Invalid Token
**Steps:**
1. Manually clear localStorage token
2. Try to access `/manager/users`

**Expected Results:**
- ✅ Redirected to login page (if auth guard active)
- OR
- ✅ Error toast: "Failed to load users - 401 Unauthorized"

---

#### TC-703: No Tenant Assigned
**Steps:**
1. Create a manager without tenant_id
2. Login as that manager
3. Navigate to `/manager/users`

**Expected Results:**
- ✅ Console warning: "⚠️ User has no tenant_id assigned"
- ✅ Empty list with message
- ✅ When trying to create user: Error toast "No tenant assigned to current manager"

---

### Test Suite 9: UI/UX

#### TC-801: Loading States
**Steps:**
1. Navigate to `/manager/users`
2. Observe while loading

**Expected Results:**
- ✅ Loading spinner appears
- ✅ "Loading tenant users..." text shown
- ✅ User count shows "Loading..."
- ✅ Search bar disabled during load

---

#### TC-802: Button States
**Steps:**
1. Open "Create User" dialog
2. Start creating a user
3. Observe button during API call

**Expected Results:**
- ✅ Button shows spinner icon
- ✅ Text changes to "Creating..."
- ✅ Button is disabled during creation
- ✅ Cancel button also disabled

---

#### TC-803: Empty State - No Users
**Steps:**
1. Delete all users in tenant (except manager)
2. Refresh page

**Expected Results:**
- ✅ Empty state appears
- ✅ Message: "No tenant users found"
- ✅ Subtitle: "Users will appear here once they are added to your tenant"

---

### Test Suite 10: API Integration

#### TC-901: API Calls Logged
**Steps:**
1. Open browser console
2. Perform any CRUD operation

**Expected Results:**
- ✅ API requests logged: "🌐 API Request: POST /users/managerCreateUser"
- ✅ Auth token logged (truncated): "🔑 Using auth token: eyJhbG..."
- ✅ Response status logged: "📥 Response status: 201 Created"
- ✅ Success confirmation: "✅ API Success:"

---

#### TC-902: API Error Details
**Steps:**
1. Trigger an API error (e.g., duplicate email)
2. Check console

**Expected Results:**
- ✅ Error logged: "❌ API Error (400):"
- ✅ Error details displayed
- ✅ Error message shown to user in toast

---

## 📊 Test Results Summary

### Test Execution Template

| Test Case | Status | Notes |
|-----------|--------|-------|
| TC-001 | ⬜ Pass / ❌ Fail | |
| TC-002 | ⬜ Pass / ❌ Fail | |
| TC-003 | ⬜ Pass / ❌ Fail | |
| TC-004 | ⬜ Pass / ❌ Fail | |
| TC-005 | ⬜ Pass / ❌ Fail | |
| ... | ... | |

### Coverage

- **Create Operations**: 5 test cases
- **Read Operations**: 5 test cases
- **Update Operations**: 6 test cases
- **Delete Operations**: 3 test cases
- **Tenant Isolation**: 2 test cases
- **Impersonation**: 3 test cases
- **Role Restrictions**: 2 test cases
- **Error Handling**: 3 test cases
- **UI/UX**: 3 test cases
- **API Integration**: 2 test cases

**Total**: 34 test cases

## 🚨 Critical Test Cases

Must pass before deployment:
- ✅ TC-001 (Create user)
- ✅ TC-101 (Load users)
- ✅ TC-201 (Edit user)
- ✅ TC-301 (Delete user)
- ✅ TC-401 (Tenant isolation)
- ✅ TC-601 (Role restrictions)

## 🔧 Debugging Tips

### Check Current User
```javascript
// In browser console
const user = await api.getCurrentUser();
console.log('Tenant ID:', user.tenant_id);
console.log('Role:', user.role);
```

### Check Local Storage
```javascript
// In browser console
console.log('Token:', localStorage.getItem('ligstream_access_token'));
```

### Check API Endpoint
```bash
# Test endpoint directly
curl -X GET "http://localhost:8000/api/v1/users/by-tenant/1" \
  -H "Authorization: Bearer {your_token}"
```

### Check Database
```sql
-- Check user assignments
SELECT u.username, u.email, u.role, u.tenant_id, t.name as tenant_name
FROM users u
LEFT JOIN tenants t ON u.tenant_id = t.id
WHERE u.role IN ('user', 'tenant_admin')
ORDER BY u.tenant_id, u.created_at;

-- Check manager assignments
SELECT u.username, u.tenant_id, t.name as tenant_name
FROM users u
JOIN tenants t ON u.tenant_id = t.id
WHERE u.role = 'tenant_admin';
```

## 📝 Test Report Template

```
Test Date: _______________
Tester: _______________
Environment: Development / Staging / Production
Backend Version: _______________
Frontend Version: _______________

Summary:
- Total Tests: 34
- Passed: ___
- Failed: ___
- Skipped: ___

Critical Issues Found:
1. _______________
2. _______________

Minor Issues Found:
1. _______________
2. _______________

Recommendations:
- _______________
- _______________

Overall Status: ⬜ Approved / ❌ Needs Fixes
```

---

**Last Updated**: 2025-10-11  
**Version**: 1.0  
**Test Coverage**: 34 test cases

