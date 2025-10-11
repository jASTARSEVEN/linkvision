# Manager Users CRUD Implementation

## Overview
This document describes the complete CRUD (Create, Read, Update, Delete) implementation for user management in the Manager Users page. The implementation leverages the AssignManager relationship to ensure managers can only manage users within their assigned tenant.

## Features Implemented

### 1. **Create Users** ✅
- Managers can create new users in their tenant
- Form includes:
  - Username (required, min 3 characters)
  - Email (required, valid email format)
  - Password (required, min 8 characters)
  - Full Name (optional)
  - Role (required, dropdown: User or Tenant Admin)
- Users are automatically assigned to the manager's tenant via `tenant_id`
- Uses the AssignManager relationship to determine the manager's tenant

### 2. **Read Users** ✅
- Displays all users belonging to the manager's tenant
- Features:
  - Real-time search/filter by username, email, or full name
  - Shows user count and status
  - Displays user roles and active status as badges
  - Loading states with spinner
  - Empty state messages

### 3. **Update Users** ✅
- Edit dialog allows updating:
  - Username
  - Email
  - Full Name
  - Role (User or Tenant Admin)
  - Active/Inactive status
- Validation and error handling
- Success toast notifications

### 4. **Delete Users** ✅
- Confirmation dialog before deletion
- Shows username and email in confirmation
- Prevents accidental deletions
- Success toast notifications

### 5. **User Impersonation** 🎭
- Managers can view as any active user in their tenant
- Visual banner shows current impersonation status
- Easy stop impersonation with one click

## Architecture

### Frontend Components
**File**: `/frontend/src/pages/manager-users.tsx`

**State Management**:
```typescript
// User lists
const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
const [filteredUsers, setFilteredUsers] = useState<UserResponse[]>([]);

// Create dialog
const [createDialogOpen, setCreateDialogOpen] = useState(false);
const [createForm, setCreateForm] = useState({
  username: "",
  email: "",
  password: "",
  full_name: "",
  role: "user",
});

// Edit dialog
const [editDialogOpen, setEditDialogOpen] = useState(false);
const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
const [editForm, setEditForm] = useState({
  username: "",
  email: "",
  full_name: "",
  is_active: true,
  role: "user",
});

// Delete dialog
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
const [deletingUser, setDeletingUser] = useState<UserResponse | null>(null);
```

### Backend API Endpoints

**Create User** (Manager)
```
POST /api/v1/users/managerCreateUser
Body: {
  username: string,
  email: string,
  password: string,
  full_name?: string,
  role?: "user" | "tenant_admin",
  tenant_id: number
}
```

**Get Users by Tenant**
```
GET /api/v1/users/by-tenant/{tenant_id}?skip=0&limit=100
```

**Update User**
```
PUT /api/v1/users/{user_id}
Body: {
  username?: string,
  email?: string,
  full_name?: string,
  role?: string,
  is_active?: boolean
}
```

**Delete User**
```
DELETE /api/v1/users/{user_id}
```

## AssignManager Relationship

The AssignManager model links Global Managers to Tenants:

```python
class AssignManagerBase(BaseModel):
    tenant_id: int
    global_manager_id: int
```

**How it works:**
1. When a Global Manager logs in, they have a `tenant_id` assigned
2. The frontend fetches the current user's `tenant_id` using `api.getCurrentUser()`
3. All user operations (Create, Read, Update, Delete) are scoped to this `tenant_id`
4. This ensures managers can only manage users within their assigned tenant

## User Roles and Permissions

### Available Roles for Tenant Users:
1. **User** (`user`)
   - Regular tenant user
   - Can access their own resources
   - Cannot manage other users

2. **Tenant Admin** (`tenant_admin`)
   - Can manage users within the tenant
   - Has elevated permissions within the tenant scope
   - Cannot access super admin features

### Role Restrictions:
- Managers cannot create users with `super_admin` role
- Only super admins can assign `super_admin` role
- Managers can only assign `user` or `tenant_admin` roles

## Testing the Implementation

### Prerequisites
1. Backend server running on `http://localhost:8000`
2. Frontend development server running
3. Database seeded with:
   - At least one tenant
   - A global manager user assigned to that tenant
   - Some existing users in the tenant

### Test Cases

#### 1. Test Create User
1. Login as a Global Manager
2. Navigate to Manager Users page
3. Click "Create User" button
4. Fill in the form:
   ```
   Username: testuser123
   Email: test@example.com
   Password: password123
   Full Name: Test User
   Role: User
   ```
5. Click "Create User"
6. ✅ Should see success toast
7. ✅ New user should appear in the list
8. ✅ User should have the manager's `tenant_id`

#### 2. Test Read/Filter Users
1. In the search box, type part of a username
2. ✅ List should filter in real-time
3. Clear the search
4. ✅ All tenant users should be visible

#### 3. Test Update User
1. Click "Edit" button on any user
2. Modify fields:
   - Change username to "updateduser"
   - Change role to "Tenant Admin"
3. Click "Save Changes"
4. ✅ Should see success toast
5. ✅ User details should be updated in the list
6. ✅ Badge should show new role

#### 4. Test Delete User
1. Click "Delete" button on any user
2. ✅ Confirmation dialog should appear
3. ✅ Dialog should show username and email
4. Click "Delete User"
5. ✅ Should see success toast
6. ✅ User should be removed from the list

#### 5. Test Tenant Isolation
1. Create a user as Manager A (tenant 1)
2. Login as Manager B (tenant 2)
3. Navigate to Manager Users page
4. ✅ Should NOT see users from tenant 1
5. ✅ Should only see users from tenant 2

#### 6. Test Role Selection
1. Open Create User dialog
2. ✅ Role dropdown should show "User" and "Tenant Admin"
3. ✅ Should NOT show "Super Admin" option
4. Create user with "Tenant Admin" role
5. ✅ User should be created with correct role

#### 7. Test Form Validation
1. Open Create User dialog
2. Leave fields empty and try to submit
3. ✅ "Create User" button should be disabled
4. Fill only username
5. ✅ Button should still be disabled
6. Fill all required fields
7. ✅ Button should become enabled

## API Integration

### Frontend API Service (`/frontend/src/lib/api.ts`)

**Create User by Manager:**
```typescript
async createUserByManager(data: {
  username: string;
  email: string;
  password: string;
  full_name?: string;
  role?: string;
  tenant_id?: number;
}): Promise<UserResponse> {
  return this.fetch<UserResponse>('/users/managerCreateUser', {
    method: 'POST',
    body: JSON.stringify(data),
  }, true);
}
```

**Get Users by Tenant:**
```typescript
async getUsersByTenantId(
  tenantId: number, 
  skip: number = 0, 
  limit: number = 100
): Promise<UserResponse[]> {
  return this.fetch(`/users/by-tenant/${tenantId}?skip=${skip}&limit=${limit}`, {
    method: 'GET',
  }, true);
}
```

## UI Components

### Create User Dialog
- Modern dialog with form fields
- Role dropdown with descriptive labels
- Loading state with spinner
- Disabled state for incomplete forms
- Clear success/error feedback

### Edit User Dialog
- Pre-populated with current user data
- Same fields as create (except password)
- Role editing capability
- Active/Inactive toggle

### Delete User Dialog
- Alert dialog with clear warning
- Shows username and email for confirmation
- Destructive action button styling
- Cannot be undone warning

### User List
- Card-based layout
- User avatars with initials
- Role and status badges
- Action buttons (Edit, Delete, Impersonate)
- Hover effects for better UX

## Security Considerations

1. **Tenant Isolation**: All operations are scoped to the manager's `tenant_id`
2. **Role Restrictions**: Managers cannot assign `super_admin` role
3. **Authentication**: All API calls require valid Bearer token
4. **Authorization**: Backend validates manager has access to tenant
5. **Password Security**: Passwords are hashed on the backend
6. **Input Validation**: Frontend and backend validation for all fields

## Error Handling

### Frontend Error Messages:
- Network errors: "Network error occurred"
- API errors: Display error message from backend
- Missing tenant: "No tenant assigned to current manager"
- Validation errors: "Could not create/update/delete user"

### Backend Error Responses:
- 400: Bad request (validation errors)
- 401: Unauthorized (invalid token)
- 403: Forbidden (insufficient permissions)
- 404: User not found
- 500: Internal server error

## Future Enhancements

### Potential Features:
1. **Bulk Operations**
   - Select multiple users
   - Bulk delete or role change

2. **Advanced Filtering**
   - Filter by role
   - Filter by active status
   - Date range filters

3. **User Invitation**
   - Send email invitations
   - Pre-register users with temporary passwords

4. **Activity Log**
   - Track user creation/updates
   - Audit trail for security

5. **Export Users**
   - Export user list to CSV
   - PDF reports

6. **Password Reset**
   - Managers can reset user passwords
   - Send password reset emails

## Troubleshooting

### Issue: Users not loading
**Solution**: Check that:
- Backend is running
- Manager has valid `tenant_id`
- API endpoint is correct
- Authentication token is valid

### Issue: Cannot create user
**Solution**: Verify:
- All required fields are filled
- Email is valid format
- Password is at least 8 characters
- Username is at least 3 characters
- Manager's tenant exists

### Issue: Wrong users appearing
**Solution**: Confirm:
- Manager is logged in with correct account
- Manager has correct `tenant_id` assigned
- Backend is filtering by `tenant_id`

## Conclusion

This implementation provides a complete CRUD interface for managing tenant users. It leverages the AssignManager relationship to ensure proper tenant isolation and uses modern React patterns with TypeScript for type safety. The UI is built with shadcn/ui components for a consistent, professional look.

