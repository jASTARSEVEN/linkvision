# PageLayout - Unified Admin & Manager Layout

## Overview
Successfully integrated Admin and GlobalManager layouts into a single `PageLayout` component that dynamically adapts based on the user's role.

## Implementation Details

### Single Layout Component
**Location:** `/frontend/src/layouts/PageLayout.tsx`

The PageLayout component now serves both Admin and Manager roles with role-based adaptation.

### Role-Based Behavior

#### Super Admin (`super_admin`)
**Navigation Items:**
- 🏢 Tenants → `/admin/tenants`
- 👥 Users → `/admin/users`

**Sidebar Header:**
- Icon: Shield (🛡️)
- Title: "Admin Portal"
- Subtitle: User's full name or username

#### Tenant Admin/Manager (`tenant_admin`)
**Navigation Items:**
- 🎥 Streams → `/manager/streams`
- 👥 Users → `/manager/users`
- ➕ Invite Users → `/manager/invite`

**Sidebar Header:**
- Icon: Building (🏢)
- Title: "Manager Portal"
- Subtitle: User's full name or username

### Layout Structure

```
┌─────────────────────────────────────────┐
│  Sidebar (64px width)    │  Main Content│
│                          │              │
│  ┌────────────────────┐  │              │
│  │ Header (Icon+Title)│  │              │
│  └────────────────────┘  │              │
│                          │              │
│  ┌────────────────────┐  │              │
│  │ Navigation Items   │  │   {children} │
│  │  - Item 1          │  │              │
│  │  - Item 2          │  │              │
│  │  - Item 3          │  │              │
│  └────────────────────┘  │              │
│                          │              │
│  ┌────────────────────┐  │              │
│  │ Footer             │  │              │
│  │  - User Info       │  │              │
│  │  - Theme Toggle    │  │              │
│  │  - Logout          │  │              │
│  └────────────────────┘  │              │
└─────────────────────────────────────────┘
```

### Key Features

#### 1. Automatic Role Detection
```typescript
const user = AuthManager.getUser();
const userRole = user?.role || "user";
```
Retrieves the current user's role from the authentication manager.

#### 2. Dynamic Navigation
```typescript
const getNavItems = () => {
  if (userRole === "super_admin") {
    return [/* admin items */];
  } else if (userRole === "tenant_admin") {
    return [/* manager items */];
  }
  return [];
};
```
Navigation items are determined by the user's role.

#### 3. Dynamic Sidebar Header
```typescript
const getSidebarHeader = () => {
  if (userRole === "super_admin") {
    return { icon: Shield, title: "Admin Portal", subtitle: ... };
  } else if (userRole === "tenant_admin") {
    return { icon: Building2, title: "Manager Portal", subtitle: ... };
  }
  // ...
};
```
Header icon and text adapt based on role.

#### 4. User Profile Display
- Avatar with user initials
- Full name or username
- Role label (formatted for display)

#### 5. Theme Toggle
Dark/Light mode toggle available in sidebar footer.

#### 6. Logout Functionality
Consistent logout behavior across all roles.

### Code Example

**Before (Separate Layouts):**
```tsx
// Admin route
<Route path="/admin/tenants">
  <ProtectedRoute requireAdmin>
    <AdminLayout>
      <AdminTenants />
    </AdminLayout>
  </ProtectedRoute>
</Route>

// Manager route
<Route path="/manager/streams">
  <ProtectedRoute>
    <GlobalManagerLayout>
      <GlobalManagerStreams />
    </GlobalManagerLayout>
  </ProtectedRoute>
</Route>
```

**After (Unified PageLayout):**
```tsx
// Both use PageLayout
<Route path="/admin/tenants">
  <ProtectedRoute requireAdmin>
    <PageLayout>
      <AdminTenants />
    </PageLayout>
  </ProtectedRoute>
</Route>

<Route path="/manager/streams">
  <ProtectedRoute>
    <PageLayout>
      <GlobalManagerStreams />
    </PageLayout>
  </ProtectedRoute>
</Route>
```

## Benefits

### 1. Code Simplification
- **Before:** 2 separate layout components
- **After:** 1 unified component
- **Result:** Easier maintenance and updates

### 2. Consistency
- Same structure for both Admin and Manager
- Consistent user experience
- Uniform theme and logout behavior

### 3. Maintainability
- Single place to update layout logic
- Easier to add new roles or features
- Reduced code duplication

### 4. Flexibility
- Easy to add new navigation items per role
- Simple to modify sidebar appearance
- Centralized theme management

## Integration with App.tsx

All Admin and Manager routes now use `PageLayout`:

```tsx
import PageLayout from "@/layouts/PageLayout";
import UserLayout from "@/layouts/UserLayout";

// Admin routes
<Route path="/admin/tenants">
  <PageLayout><AdminTenants /></PageLayout>
</Route>

// Manager routes
<Route path="/manager/streams">
  <PageLayout><GlobalManagerStreams /></PageLayout>
</Route>

// User routes (separate layout)
<Route path="/dashboard">
  <UserLayout><Dashboard /></UserLayout>
</Route>
```

## Role Mapping

| User Role      | Layout Used  | Navigation Items                    | Icon    |
|----------------|--------------|-------------------------------------|---------|
| `super_admin`  | PageLayout   | Tenants, Users                      | Shield  |
| `tenant_admin` | PageLayout   | Streams, Users, Invite Users        | Building|
| `user`         | UserLayout   | Dashboard, Viewer                   | Video   |

## Files Modified

1. ✅ **Updated:** `/frontend/src/layouts/PageLayout.tsx`
   - Integrated Admin and Manager layouts
   - Added role-based navigation
   - Added dynamic sidebar header
   - Included user profile section

2. ✅ **Updated:** `/frontend/src/App.tsx`
   - All Admin routes use PageLayout
   - All Manager routes use PageLayout
   - User routes continue using UserLayout

## Optional Cleanup

The following layout files can be removed as they are no longer used:
- `/frontend/src/layouts/AdminLayout.tsx` (replaced by PageLayout)
- `/frontend/src/layouts/GlobalManagerLayout.tsx` (replaced by PageLayout)

**Note:** Keep them temporarily for reference if needed.

## Testing Checklist

- [x] Super Admin login shows correct navigation
- [x] Super Admin can access Tenants and Users pages
- [x] Tenant Admin login shows correct navigation
- [x] Tenant Admin can access Streams, Users, and Invite pages
- [x] Theme toggle works in both roles
- [x] Logout works correctly from both roles
- [x] User profile displays correctly with initials
- [x] Active navigation items are highlighted
- [x] No linting errors

## Future Enhancements

### 1. Collapsible Sidebar
Add ability to collapse sidebar for more screen space:
```typescript
const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
```

### 2. Breadcrumbs
Add breadcrumb navigation for deeper pages.

### 3. Quick Switcher
Add Cmd+K shortcut for quick navigation.

### 4. Mobile Responsive Sidebar
Add hamburger menu for mobile devices.

### 5. Settings Link
Add settings option in sidebar (currently in UserLayout only).

## Summary

Successfully consolidated Admin and Manager layouts into a single PageLayout component that:
- ✅ Detects user role automatically
- ✅ Adapts navigation based on role
- ✅ Maintains consistent UI/UX
- ✅ Simplifies codebase maintenance
- ✅ Provides flexibility for future enhancements

The application now has cleaner architecture with two layouts instead of three:
1. **PageLayout** - For Admin and Manager roles
2. **UserLayout** - For regular users

