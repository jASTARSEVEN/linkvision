# Manager Users CRUD - System Architecture

## 🏗️ System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     LigStream Application                       │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐   │
│  │              Frontend (React + TypeScript)              │   │
│  │                                                          │   │
│  │  ┌────────────────────────────────────────────────┐   │   │
│  │  │      Manager Users Page                        │   │   │
│  │  │      /frontend/src/pages/manager-users.tsx     │   │   │
│  │  │                                                  │   │   │
│  │  │  [Create User] [Search] [User List]            │   │   │
│  │  │                                                  │   │   │
│  │  │  User Cards:                                    │   │   │
│  │  │  ┌───────────────────────────────────┐         │   │   │
│  │  │  │ 👤 Username                      │         │   │   │
│  │  │  │    email@example.com             │         │   │   │
│  │  │  │    [user] [active]               │         │   │   │
│  │  │  │    [Edit] [Delete] [Impersonate] │         │   │   │
│  │  │  └───────────────────────────────────┘         │   │   │
│  │  └────────────────────────────────────────────────┘   │   │
│  │                        ↕                                │   │
│  │  ┌────────────────────────────────────────────────┐   │   │
│  │  │         API Service Layer                       │   │   │
│  │  │         /frontend/src/lib/api.ts                │   │   │
│  │  │                                                  │   │   │
│  │  │  - createUserByManager()                        │   │   │
│  │  │  - getUsersByTenantId()                         │   │   │
│  │  │  - updateUser()                                 │   │   │
│  │  │  - deleteUser()                                 │   │   │
│  │  │  - getCurrentUser()                             │   │   │
│  │  └────────────────────────────────────────────────┘   │   │
│  └────────────────────────────────────────────────────────┘   │
│                              ↕                                  │
│                       HTTP/REST API                             │
│                    (Bearer Token Auth)                          │
│                              ↕                                  │
│  ┌────────────────────────────────────────────────────────┐   │
│  │              Backend (FastAPI + Python)                 │   │
│  │                                                          │   │
│  │  ┌────────────────────────────────────────────────┐   │   │
│  │  │         API Routes Layer                        │   │   │
│  │  │         /backend/app/api/users.py               │   │   │
│  │  │                                                  │   │   │
│  │  │  POST   /users/managerCreateUser               │   │   │
│  │  │  GET    /users/by-tenant/{tenant_id}           │   │   │
│  │  │  PUT    /users/{user_id}                       │   │   │
│  │  │  DELETE /users/{user_id}                       │   │   │
│  │  │  GET    /users/me                              │   │   │
│  │  └────────────────────────────────────────────────┘   │   │
│  │                        ↕                                │   │
│  │  ┌────────────────────────────────────────────────┐   │   │
│  │  │       Service Layer (Business Logic)            │   │   │
│  │  │       /backend/app/services/user.py             │   │   │
│  │  │                                                  │   │   │
│  │  │  - create_user()                                │   │   │
│  │  │  - get_users_by_tenant_id()                     │   │   │
│  │  │  - update_user()                                │   │   │
│  │  │  - delete_user()                                │   │   │
│  │  └────────────────────────────────────────────────┘   │   │
│  │                        ↕                                │   │
│  │  ┌────────────────────────────────────────────────┐   │   │
│  │  │         Models Layer (ORM)                      │   │   │
│  │  │         /backend/app/models/user.py             │   │   │
│  │  │         /backend/app/models/tenant.py           │   │   │
│  │  │         /backend/app/models/assign_manager.py   │   │   │
│  │  │                                                  │   │   │
│  │  │  User: id, username, email, role, tenant_id    │   │   │
│  │  │  Tenant: id, name, subdomain                    │   │   │
│  │  │  AssignManager: tenant_id, manager_id           │   │   │
│  │  └────────────────────────────────────────────────┘   │   │
│  └────────────────────────────────────────────────────────┘   │
│                              ↕                                  │
│  ┌────────────────────────────────────────────────────────┐   │
│  │                PostgreSQL Database                      │   │
│  │                                                          │   │
│  │  Tables:                                                │   │
│  │  - users                                                │   │
│  │  - tenants                                              │   │
│  │  - assign_manager                                       │   │
│  └────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## 🔄 CRUD Operation Flows

### 1. CREATE USER Flow

```
User Action                 Frontend                      Backend                    Database
─────────────────────────────────────────────────────────────────────────────────────────────

Click "Create User"    →  Open Dialog
                          Show Form
                          
Fill Form Fields      →   Update State
                          Enable Submit Button
                          
Click "Create User"   →   handleCreateSubmit()
                          ↓
                          Get Current User          →   GET /users/me          →  Query users table
                          (includes tenant_id)                                     Return user with
                                                                                   tenant_id
                          ↓
                          api.createUserByManager() →   POST /users/           →  Insert new user
                          {                             managerCreateUser           with tenant_id
                            username,                   ↓
                            email,                      UserService
                            password,                   .create_user()
                            role,                       ↓
                            tenant_id                   Hash password
                          }                             Validate data
                                                        Save to DB
                          ↓                             ↓                            
                          Show Success Toast      ←     Return UserResponse    ←  Return new user
                          Close Dialog
                          ↓
                          loadTenantUsers()        →   GET /users/by-tenant/   →  Query users
                          Refresh User List             {tenant_id}                 WHERE tenant_id
```

### 2. READ/LIST USERS Flow

```
User Action                 Frontend                      Backend                    Database
─────────────────────────────────────────────────────────────────────────────────────────────

Page Load             →   useEffect()
                          ↓
                          loadTenantUsers()
                          ↓
                          api.getCurrentUser()     →   GET /users/me          →  Query users table
                          Get tenant_id                                            Return current user
                          ↓
                          api.getUsersByTenantId() →   GET /users/by-tenant/  →  Query users
                          (tenant_id)                   {tenant_id}                WHERE tenant_id = X
                          ↓                             ↓
                          setAllUsers()            ←   Return List[User]      ←  Return filtered users
                          setFilteredUsers()
                          Display User Cards
                          
Type in Search Bar    →   Filter allUsers
                          Update filteredUsers
                          Re-render list
```

### 3. UPDATE USER Flow

```
User Action                 Frontend                      Backend                    Database
─────────────────────────────────────────────────────────────────────────────────────────────

Click "Edit"          →   handleEditClick()
                          Open Edit Dialog
                          Pre-fill form with
                          current user data
                          
Modify Fields         →   Update editForm state
                          
Click "Save Changes"  →   handleEditSubmit()
                          ↓
                          api.updateUser()         →   PUT /users/{user_id}   →  Update users table
                          {                             ↓                          SET fields
                            username,                   UserService                WHERE id = user_id
                            email,                      .update_user()
                            role,                       ↓
                            is_active                   Validate changes
                          }                             Check duplicates
                                                        Update DB
                          ↓                             ↓
                          Show Success Toast       ←   Return UserResponse    ←  Return updated user
                          Close Dialog
                          ↓
                          Reload Users
```

### 4. DELETE USER Flow

```
User Action                 Frontend                      Backend                    Database
─────────────────────────────────────────────────────────────────────────────────────────────

Click "Delete"        →   handleDeleteClick()
                          Open Confirmation Dialog
                          Show username & email
                          
Click "Delete User"   →   handleDeleteConfirm()
                          ↓
                          api.deleteUser()         →   DELETE /users/{id}     →  Delete from users
                          (user_id)                     ↓                          WHERE id = user_id
                                                        UserService
                                                        .delete_user()
                                                        ↓
                                                        Soft/Hard delete
                          ↓                             ↓
                          Show Success Toast       ←   Return 204 No Content ←  User deleted
                          Close Dialog
                          ↓
                          Reload Users
```

## 🔐 AssignManager Relationship

```
┌───────────────────────────────────────────────────────────────┐
│                  AssignManager System                          │
└───────────────────────────────────────────────────────────────┘

┌─────────────────────┐
│   Super Admin       │  Creates tenants and assigns managers
│   (role: super_     │
│    admin)           │
└──────────┬──────────┘
           │ assigns
           ↓
┌──────────────────────────────────────────────────────────────┐
│                  AssignManager Table                          │
│  ┌────┬────────────┬───────────────────┬─────────────────┐  │
│  │ id │ tenant_id  │ global_manager_id │   created_at    │  │
│  ├────┼────────────┼───────────────────┼─────────────────┤  │
│  │ 1  │     1      │        5          │   2025-01-10    │  │
│  │ 2  │     2      │        6          │   2025-01-11    │  │
│  └────┴────────────┴───────────────────┴─────────────────┘  │
└──────────────────────────────────────────────────────────────┘
           │
           ↓
┌──────────────────────────────────────────────────────────────┐
│                       Users Table                             │
│  ┌────┬──────────┬─────────┬────────────────┬────────────┐  │
│  │ id │ username │  role   │    email       │ tenant_id  │  │
│  ├────┼──────────┼─────────┼────────────────┼────────────┤  │
│  │ 5  │ manager1 │ tenant_ │ mgr1@test.com  │     1      │  │ → Global Manager
│  │    │          │ admin   │                │            │  │   (can manage tenant 1)
│  ├────┼──────────┼─────────┼────────────────┼────────────┤  │
│  │ 10 │ user1    │ user    │ user1@test.com │     1      │  │ → Tenant 1 User
│  │ 11 │ user2    │ user    │ user2@test.com │     1      │  │ → Tenant 1 User
│  ├────┼──────────┼─────────┼────────────────┼────────────┤  │
│  │ 6  │ manager2 │ tenant_ │ mgr2@test.com  │     2      │  │ → Global Manager
│  │    │          │ admin   │                │            │  │   (can manage tenant 2)
│  ├────┼──────────┼─────────┼────────────────┼────────────┤  │
│  │ 20 │ user3    │ user    │ user3@test.com │     2      │  │ → Tenant 2 User
│  └────┴──────────┴─────────┴────────────────┴────────────┘  │
└──────────────────────────────────────────────────────────────┘

Key Points:
1. Manager1 (id=5) is assigned to Tenant 1 via tenant_id
2. Manager1 can ONLY see and manage users 10, 11 (tenant_id = 1)
3. Manager2 (id=6) can ONLY see and manage user 20 (tenant_id = 2)
4. AssignManager table links managers to tenants
5. Users table tenant_id enforces isolation
```

## 🎯 Tenant Isolation Logic

```python
# Backend: Get users by tenant
def get_users_by_tenant_id(db, tenant_id):
    return db.query(User).filter(User.tenant_id == tenant_id).all()
```

```typescript
// Frontend: Load only manager's tenant users
const loadTenantUsers = async () => {
  // Step 1: Get current manager's tenant_id
  const currentUser = await api.getCurrentUser();
  const managerTenantId = currentUser.tenant_id; // From AssignManager
  
  // Step 2: Fetch only users with matching tenant_id
  const users = await api.getUsersByTenantId(managerTenantId);
  
  // Result: Only users from manager's tenant
  setAllUsers(users);
}
```

## 📱 UI Component Hierarchy

```
<ManagerUsersPage>
  │
  ├─ <Header>
  │   ├─ Title: "Tenant Users"
  │   └─ Description
  │
  ├─ <ImpersonationBanner> (conditional)
  │   ├─ Current impersonated user info
  │   └─ Stop button
  │
  ├─ <Card>
  │   ├─ <CardHeader>
  │   │   ├─ User count
  │   │   ├─ Create User button
  │   │   └─ Search input
  │   │
  │   └─ <CardContent>
  │       ├─ Loading state (conditional)
  │       ├─ Empty state (conditional)
  │       └─ <UserList>
  │           └─ <UserCard> (multiple)
  │               ├─ Avatar
  │               ├─ User info
  │               ├─ Badges (role, status)
  │               └─ Action buttons
  │
  ├─ <CreateUserDialog>
  │   ├─ <DialogHeader>
  │   ├─ <Form>
  │   │   ├─ Username input
  │   │   ├─ Email input
  │   │   ├─ Password input
  │   │   ├─ Full name input
  │   │   └─ Role select
  │   └─ <DialogFooter>
  │       ├─ Cancel button
  │       └─ Create button
  │
  ├─ <EditUserDialog>
  │   ├─ <DialogHeader>
  │   ├─ <Form> (pre-filled)
  │   │   ├─ Username input
  │   │   ├─ Email input
  │   │   ├─ Full name input
  │   │   ├─ Role select
  │   │   └─ Active checkbox
  │   └─ <DialogFooter>
  │       ├─ Cancel button
  │       └─ Save button
  │
  └─ <DeleteUserDialog>
      ├─ <AlertDialogHeader>
      │   └─ Confirmation message
      ├─ User info display
      └─ <AlertDialogFooter>
          ├─ Cancel button
          └─ Delete button
```

## 🔄 State Management

```typescript
// User Data State
const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
const [filteredUsers, setFilteredUsers] = useState<UserResponse[]>([]);
const [searchQuery, setSearchQuery] = useState("");

// Loading States
const [isLoading, setIsLoading] = useState(true);
const [isCreating, setIsCreating] = useState(false);
const [isSubmitting, setIsSubmitting] = useState(false);
const [isDeleting, setIsDeleting] = useState(false);

// Dialog States
const [createDialogOpen, setCreateDialogOpen] = useState(false);
const [editDialogOpen, setEditDialogOpen] = useState(false);
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

// Form States
const [createForm, setCreateForm] = useState({...});
const [editForm, setEditForm] = useState({...});

// Operation Targets
const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
const [deletingUser, setDeletingUser] = useState<UserResponse | null>(null);
const [impersonating, setImpersonating] = useState<UserResponse | null>(null);
```

## 🛡️ Security Layers

```
┌──────────────────────────────────────────────────────────┐
│                    Security Layers                        │
└──────────────────────────────────────────────────────────┘

Layer 1: Authentication
─────────────────────────
  • JWT Bearer Token
  • Token stored in localStorage
  • Auto-included in all API calls
  • Validates user identity

Layer 2: Authorization
─────────────────────────
  • Role-based access control
  • Tenant isolation via tenant_id
  • Managers can only access their tenant
  • Backend validates permissions

Layer 3: Input Validation
─────────────────────────
  Frontend:
    • Required field checks
    • Email format validation
    • Password length (min 8)
    • Username length (min 3)
  
  Backend:
    • Pydantic schemas
    • Type validation
    • Business rule validation
    • Duplicate checks

Layer 4: Data Isolation
─────────────────────────
  • Database queries filtered by tenant_id
  • No cross-tenant data access
  • AssignManager enforces boundaries
  • API endpoints validate tenant ownership

Layer 5: Password Security
─────────────────────────
  • Passwords hashed (bcrypt)
  • Never stored in plaintext
  • Never returned in API responses
  • Min 8 characters enforced
```

## 📊 Data Flow Summary

```
┌─────────────┐      ┌──────────────┐      ┌──────────────┐
│   Browser   │ ───→ │   Frontend   │ ───→ │    Backend   │
│             │      │  (React +    │      │  (FastAPI +  │
│   User      │      │  TypeScript) │      │   Python)    │
│  Actions    │      │              │      │              │
└─────────────┘      └──────────────┘      └──────────────┘
                            ↕                       ↕
                     ┌──────────────┐      ┌──────────────┐
                     │  API Service │      │   Services   │
                     │  (api.ts)    │      │  (user.py)   │
                     └──────────────┘      └──────────────┘
                                                   ↕
                                           ┌──────────────┐
                                           │  PostgreSQL  │
                                           │   Database   │
                                           └──────────────┘

Data Flow:
1. User interacts with UI
2. Frontend updates state
3. API service makes HTTP request
4. Backend validates and processes
5. Service layer handles business logic
6. Database stores/retrieves data
7. Response flows back up
8. UI updates with new data
```

## 🎨 Visual Design System

```
Components Used:
├─ Buttons (shadcn/ui)
│  ├─ Primary: "Create User"
│  ├─ Outline: "Edit", "Delete"
│  └─ Destructive: "Delete User" (in dialog)
│
├─ Dialogs (shadcn/ui)
│  ├─ Modal Dialog (Create, Edit)
│  └─ Alert Dialog (Delete confirmation)
│
├─ Forms (shadcn/ui)
│  ├─ Input fields
│  ├─ Select dropdowns
│  ├─ Checkboxes
│  └─ Labels
│
├─ Badges (shadcn/ui)
│  ├─ Role badge (outline variant)
│  └─ Status badge (default/secondary)
│
├─ Cards (shadcn/ui)
│  ├─ Main container
│  ├─ User list items
│  └─ Impersonation banner
│
├─ Avatars (shadcn/ui)
│  └─ User initials
│
└─ Icons (lucide-react)
   ├─ UserPlus (create)
   ├─ Edit (edit)
   ├─ Trash2 (delete)
   ├─ UserCheck (impersonate)
   ├─ Search (search bar)
   └─ Loader2 (loading)
```

---

**Architecture Version**: 1.0  
**Last Updated**: 2025-10-11  
**Status**: Production Ready ✅

