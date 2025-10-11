# Manager Users CRUD - Quick Reference

## 🚀 Quick Start

### Running the Application
```bash
# Backend
cd backend
source venv/bin/activate
uvicorn app.main:app --reload

# Frontend (new terminal)
cd frontend
npm run dev
```

### Access the Page
1. Login as a Global Manager
2. Navigate to: `/manager/users`

## 📝 Key Features at a Glance

| Operation | Button/Action | Required Fields |
|-----------|---------------|-----------------|
| **Create** | "Create User" button | Username, Email, Password, Role |
| **Read** | Auto-loads on page mount | - |
| **Update** | "Edit" button on user row | Any field can be updated |
| **Delete** | "Delete" button on user row | Confirmation required |
| **Search** | Search bar | Type to filter |

## 💻 Code Snippets

### How AssignManager Works

```typescript
// 1. Get current manager's tenant_id
const currentUser = await api.getCurrentUser();
console.log(currentUser.tenant_id); // From AssignManager relationship

// 2. Load users for this tenant only
const users = await api.getUsersByTenantId(currentUser.tenant_id);

// 3. Create user in manager's tenant
await api.createUserByManager({
  username: "newuser",
  email: "user@example.com",
  password: "password123",
  role: "user",
  tenant_id: currentUser.tenant_id // Auto-assigned
});
```

### Role Selection

```typescript
// Available roles for tenant users
const roles = {
  user: "User",              // Regular user
  tenant_admin: "Tenant Admin" // Can manage tenant users
};

// Super admin role is NOT available to managers
// Only super_admin users can assign super_admin role
```

## 🎯 Testing Checklist

### ✅ Create User
- [ ] Click "Create User" button
- [ ] Fill all required fields
- [ ] Select role (User or Tenant Admin)
- [ ] Submit form
- [ ] Verify success toast appears
- [ ] Verify new user in list

### ✅ Read/Filter Users
- [ ] Page loads with tenant users
- [ ] User count is accurate
- [ ] Search filters in real-time
- [ ] Role badges display correctly
- [ ] Active/Inactive status shows

### ✅ Update User
- [ ] Click "Edit" on a user
- [ ] Modify username
- [ ] Change role
- [ ] Toggle active status
- [ ] Save changes
- [ ] Verify updates in list

### ✅ Delete User
- [ ] Click "Delete" on a user
- [ ] Confirmation dialog appears
- [ ] Username and email shown
- [ ] Confirm deletion
- [ ] Verify user removed

### ✅ Tenant Isolation
- [ ] Login as Manager A (Tenant 1)
- [ ] Note users in list
- [ ] Logout and login as Manager B (Tenant 2)
- [ ] Verify different users appear
- [ ] Manager A's users NOT visible

## 🔑 API Endpoints

### Create User
```bash
POST /api/v1/users/managerCreateUser
Authorization: Bearer {token}
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123",
  "full_name": "Test User",
  "role": "user",
  "tenant_id": 1
}
```

### Get Tenant Users
```bash
GET /api/v1/users/by-tenant/1?skip=0&limit=100
Authorization: Bearer {token}
```

### Update User
```bash
PUT /api/v1/users/123
Authorization: Bearer {token}
Content-Type: application/json

{
  "username": "updateduser",
  "email": "updated@example.com",
  "role": "tenant_admin",
  "is_active": true
}
```

### Delete User
```bash
DELETE /api/v1/users/123
Authorization: Bearer {token}
```

## 🎨 UI Components

### Create User Dialog
```typescript
<Dialog open={createDialogOpen}>
  <DialogContent>
    {/* Username Input */}
    <Input 
      value={createForm.username}
      onChange={(e) => setCreateForm({...createForm, username: e.target.value})}
    />
    
    {/* Role Selector */}
    <Select value={createForm.role} onValueChange={...}>
      <SelectItem value="user">User</SelectItem>
      <SelectItem value="tenant_admin">Tenant Admin</SelectItem>
    </Select>
    
    {/* Submit Button */}
    <Button onClick={handleCreateSubmit} disabled={isCreating}>
      Create User
    </Button>
  </DialogContent>
</Dialog>
```

### User List Item
```typescript
<div className="flex items-center justify-between">
  {/* User Info */}
  <Avatar>
    <AvatarFallback>{user.username.substring(0, 2)}</AvatarFallback>
  </Avatar>
  
  {/* Badges */}
  <Badge variant="outline">{user.role}</Badge>
  <Badge variant={user.is_active ? "default" : "secondary"}>
    {user.is_active ? "active" : "inactive"}
  </Badge>
  
  {/* Actions */}
  <Button onClick={() => handleEditClick(user)}>Edit</Button>
  <Button onClick={() => handleDeleteClick(user)}>Delete</Button>
</div>
```

## 🐛 Common Issues & Solutions

### Issue: "No tenant assigned to current manager"
**Cause:** Manager user doesn't have a tenant_id
**Solution:** 
```sql
-- Check user's tenant_id
SELECT id, username, tenant_id FROM users WHERE id = {manager_id};

-- Assign tenant if missing
UPDATE users SET tenant_id = 1 WHERE id = {manager_id};
```

### Issue: Wrong users appearing
**Cause:** Backend not filtering by tenant_id
**Solution:** Check backend endpoint uses tenant_id filter:
```python
# backend/app/api/users.py
@router.get("/by-tenant/{tenant_id}")
def get_users_by_tenant(tenant_id: int, ...):
    users = UserService.get_users_by_tenant_id(db, tenant_id=tenant_id)
    return users
```

### Issue: Cannot create users with tenant_admin role
**Cause:** Backend role validation
**Solution:** Ensure backend allows tenant_admin role:
```python
# backend/app/models/user.py
class UserRole(str, enum.Enum):
    SUPER_ADMIN = "super_admin"
    TENANT_ADMIN = "tenant_admin"
    USER = "user"
```

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username VARCHAR UNIQUE NOT NULL,
    email VARCHAR UNIQUE NOT NULL,
    hashed_password VARCHAR NOT NULL,
    full_name VARCHAR,
    role VARCHAR NOT NULL, -- user, tenant_admin, super_admin
    is_active BOOLEAN DEFAULT TRUE,
    tenant_id INTEGER REFERENCES tenants(id), -- Links to tenant
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
```

### AssignManager Table
```sql
CREATE TABLE assign_manager (
    id INTEGER PRIMARY KEY,
    tenant_id INTEGER REFERENCES tenants(id),
    global_manager_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP
);
```

### Relationship
```
Global Manager (user) ─── has ──→ tenant_id
                                     │
                                     ↓
Tenant ←─── manages ─── Tenant Users
```

## 🔐 Security Notes

1. **Tenant Isolation**: All operations filtered by tenant_id
2. **Role Restrictions**: Managers cannot assign super_admin
3. **Authentication**: All endpoints require valid Bearer token
4. **Password Hashing**: Passwords hashed before storage
5. **Input Validation**: Frontend + backend validation

## 📱 Mobile Responsiveness

The UI is fully responsive:
- Cards stack vertically on mobile
- Dialogs adapt to screen size
- Search bar remains accessible
- Action buttons group appropriately

## 🚨 Important Notes

⚠️ **Managers can only:**
- Create users in their tenant
- View users in their tenant
- Update users in their tenant
- Delete users in their tenant
- Assign "user" or "tenant_admin" roles

⚠️ **Managers cannot:**
- Create/manage super_admin users
- Access users from other tenants
- Modify their own tenant assignment
- Delete themselves

## 📚 Related Files

```
frontend/src/pages/manager-users.tsx     # Main implementation
frontend/src/lib/api.ts                  # API service methods
backend/app/api/users.py                 # User API endpoints
backend/app/services/user.py             # User business logic
backend/app/models/user.py               # User database model
backend/app/schemas/user.py              # User Pydantic schemas
backend/app/schemas/assign_manager.py    # AssignManager schemas
```

## 💡 Tips

1. **Testing**: Use multiple browser profiles to test different managers simultaneously
2. **Debugging**: Check browser console for detailed API logs
3. **Database**: Use database client to verify tenant_id assignments
4. **Performance**: User list loads max 100 users (pagination ready)
5. **UX**: Toast notifications provide feedback for all operations

## 🎓 Learning Resources

- **AssignManager Pattern**: Links global managers to tenants
- **Tenant Isolation**: Ensures data privacy between tenants
- **Role-Based Access**: Different permissions per role
- **CRUD Operations**: Complete Create, Read, Update, Delete
- **Form Validation**: Client + server validation

---

**Last Updated**: 2025-10-11  
**Version**: 1.0  
**Status**: ✅ Production Ready

