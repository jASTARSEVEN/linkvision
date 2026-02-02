import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, Search, Edit, Trash2, Shield, ShieldOff, Loader2, UserCheck } from "lucide-react";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import ImpersonationBanner from "./ImpersonationBanner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { AuthManager } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth"; 

interface User {
  id: number;
  username: string;
  full_name: string | null;
  email: string;
  role: string;  // Changed to string to match API
  tenant_id: number | null;
  is_active: boolean;
  mfa_enabled: boolean;
  tenant_assignments?: { id: number; tenant_id: number; name: string; slug: string; is_active: boolean }[];
}

export default function UserManagement() {
  const [searchQuery, setSearchQuery] = useState(""); 
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [impersonating, setImpersonating] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { user: currentUser, realUser, stopImpersonation } = useAuth();
  
  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Form state for new user
  const [newUser, setNewUser] = useState({
    username: "",
    full_name: "",
    email: "",
    password: "",
    role: "user" as string,
    tenant_id: -1 as number,
  });

  // Form state for editing user
  const [editUser, setEditUser] = useState({
    username: "",
    full_name: "",
    email: "",
    password: "",
    role: "user" as string,
  });

  // Form state for inviting user
  const [inviteData, setInviteData] = useState({
    role: "",
    user_id: "",
    tenant_id: "",
  });

  // Additional state for tenants and available users
  const [tenants, setTenants] = useState<any[]>([]);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);

  // Load users on mount
  useEffect(() => {
    loadUsers();
    loadTenants();
  }, []);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const data = await api.getUsers();

      // Fetch tenant assignments for each user
      const usersWithTenantAssignments = await Promise.all(
        data.map(async (user) => {
          try {
            const tenantAssignments = await api.getUserTenantAssignments(user.id);
            return { ...user, tenant_assignments: tenantAssignments };
          } catch (error) {
            console.error(`Failed to fetch tenant assignments for user ${user.id}:`, error);
            return { ...user, tenant_assignments: [] };
          }
        })
      );

      setUsers(usersWithTenantAssignments);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load users",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadTenants = async () => {
    try {
      const data = await api.getTenants();
      setTenants(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load tenants",
        variant: "destructive",
      });
    }
  };

  const loadAvailableUsers = async (role: string) => {
    if (!role) {
      setAvailableUsers([]);
      return;
    }
    try {
      const data = await api.getUsers(0, 100, role);
      setAvailableUsers(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load available users",
        variant: "destructive",
      });
    }
  };

  const filteredUsers = users.filter(user => {
    const displayName = user.full_name || user.username;
    const matchesSearch = displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleColor = (role: string) => {
    const colors = { 
      tenant_admin: "bg-chart-3/20 text-chart-3",
      user: "bg-chart-1/20 text-chart-1",
      video_contributor: "bg-chart-4/20 text-chart-4",
    };
    return colors[role as keyof typeof colors] || "";
  };

  const getRoleDisplay = (role: string) => {
    const displays = { 
      tenant_admin: "Tenant Manager",
      user: "User",
      video_contributor: "Video Contributor",
    };
    return displays[role as keyof typeof displays] || role;
  };

  const handleAddUser = async () => {
    if (!newUser.username.trim() || !newUser.email.trim() || !newUser.password.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (newUser.password.length < 8) {
      toast({
        title: "Validation Error",
        description: "Password must be at least 8 characters",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSaving(true);
      const createdUser = await api.createUser({
        username: newUser.username,
        full_name: newUser.full_name || undefined,
        email: newUser.email,
        password: newUser.password,
        role: newUser.role,
        tenant_id: newUser.tenant_id ? newUser.tenant_id : -1,
      });

      setUsers([...users, createdUser]);

      toast({
        title: "Success",
        description: "User created successfully",
      });
      await loadUsers();
      // Reset form and close dialog
      setNewUser({
        username: "",
        full_name: "",
        email: "",
        password: "",
        role: "user",
        tenant_id: -1,
      });
      setIsAddDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create user",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelAdd = () => {
    setNewUser({
      username: "",
      full_name: "",
      email: "",
      password: "",
      role: "user",
      tenant_id: -1,
    });
    setIsAddDialogOpen(false);
  };

  const handleOpenEditDialog = (user: User) => {
    setSelectedUser(user);
    setEditUser({
      username: user.username,
      full_name: user.full_name || "",
      email: user.email,
      password: "",
      role: user.role,
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editUser.username.trim() || !editUser.email.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (!selectedUser) return;

    if (editUser.password && editUser.password.length < 8) {
      toast({
        title: "Validation Error",
        description: "Password must be at least 8 characters",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSaving(true);
      const updateData: any = {
        username: editUser.username,
        full_name: editUser.full_name || undefined,
        email: editUser.email,
        role: editUser.role,
      };

      // Only include password if it was changed
      if (editUser.password) {
        updateData.password = editUser.password;
      }

      const updatedUser = await api.updateUser(selectedUser.id, updateData);

      setUsers(prevUsers =>
        prevUsers.map(user => {
          if (user.id === selectedUser.id) {
            return updatedUser;
          }
          return user;
        })
      );

      toast({
        title: "Success",
        description: "User updated successfully",
      });

      // Reset and close
      setEditUser({
        username: "",
        full_name: "",
        email: "",
        password: "",
        role: "user",
      });
      setSelectedUser(null);
      setIsEditDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update user",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditUser({
      username: "",
      full_name: "",
      email: "",
      password: "",
      role: "user",
    });
    setSelectedUser(null);
    setIsEditDialogOpen(false);
  };

  const handleOpenDeleteDialog = (user: User) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedUser) return;

    try {
      setIsSaving(true);
      await api.deleteUser(selectedUser.id);

      setUsers(prevUsers =>
        prevUsers.filter(user => user.id !== selectedUser.id)
      );

      toast({
        title: "Success",
        description: "User deleted successfully",
      });

      setSelectedUser(null);
      setIsDeleteDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelDelete = () => {
    setSelectedUser(null);
    setIsDeleteDialogOpen(false);
  };

  const handleOpenInviteDialog = () => {
    setInviteData({
      role: "",
      user_id: "",
      tenant_id: "",
    });
    setAvailableUsers([]);
    setIsInviteDialogOpen(true);
  };

  const handleInviteUser = async () => {
    if (!inviteData.role || !inviteData.user_id || !inviteData.tenant_id) {
      toast({
        title: "Validation Error",
        description: "Please select a role, user, and tenant",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSaving(true);
      await api.inviteUserToTenant({
        user_id: parseInt(inviteData.user_id),
        tenant_id: parseInt(inviteData.tenant_id),
      });

      toast({
        title: "Success",
        description: "User successfully invited to tenant",
      });

      // Reset form and close dialog
      setInviteData({
        role: "",
        user_id: "",
        tenant_id: "",
      });
      setAvailableUsers([]);
      setIsInviteDialogOpen(false);

      // Refresh users to show updated assignments
      await loadUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to invite user to tenant",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelInvite = () => {
    setInviteData({
      role: "",
      user_id: "",
      tenant_id: "",
    });
    setAvailableUsers([]);
    setIsInviteDialogOpen(false);
  };

  const handleImpersonateUser = async (user: User) => {
    try {
      setIsSaving(true);
      
      // Create impersonation token
      const response = await api.createImpersonationToken(user.id);
      
      // Store impersonation token in localStorage and update context
      AuthManager.startImpersonation(
        response.impersonation_token,
        realUser || currentUser!, // Store current admin user as original
        response.target_user // Store impersonated user
      );
      
      // Update local state
      setImpersonating(user);
      
      toast({
        title: "Impersonation Started",
        description: `Now impersonating ${user.full_name || user.username}`,
      });
      
      // Refresh the page to update the auth context
      if(user.role === 'tenant_admin') {
        window.location.href = "/manager/users";
      } else if(user.role === 'video_contributor') {
        window.location.href = "/video/streams";
      } else {
        window.location.href = "/dashboard";
      }
      // window.location.reload();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to start impersonation",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleStopImpersonation = () => {
    // Stop impersonation using AuthManager
    stopImpersonation();
    
    // Clear local state
    setImpersonating(null);
    
    toast({
      title: "Impersonation Stopped",
      description: "Impersonation session ended",
    });
    
    // Refresh the page to update the auth context
    window.location.reload();
  };

  const handleRemoveTenantAssignment = async (userId: number, tenantId: number, tenantName: string) => {
    try {
      setIsSaving(true);
      await api.removeUserFromTenant(userId, tenantId);

      toast({
        title: "Success",
        description: `User removed from tenant "${tenantName}" successfully`,
      });

      // Refresh users to show updated assignments
      await loadUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to remove user from tenant",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDisableMFA = async (user: User) => {
    try {
      setIsSaving(true);
      await api.updateUser(user.id, { mfa_enabled: false });

      toast({
        title: "Success",
        description: "MFA reset successfully",
      });

      // Refresh users to show updated MFA status
      await loadUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to disable MFA",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold">User Management</h2>
          <p className="text-muted-foreground mt-1 text-sm">Manage users and permissions across tenants</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button data-testid="button-add-user" onClick={() => setIsAddDialogOpen(true)} className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" />
            Add User
          </Button>
          <Button data-testid="button-invite-user" variant="outline" onClick={handleOpenInviteDialog} className="w-full sm:w-auto">
            <Shield className="w-4 h-4 mr-2" />
            Invite User
          </Button>
        </div>
      </div>

      {impersonating && (
        <ImpersonationBanner
          impersonatedUser={{
            id: impersonating.id.toString(),
            name: impersonating.full_name || impersonating.username,
            email: impersonating.email
          }}
          onStopImpersonation={handleStopImpersonation}
        />
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-users"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-40" data-testid="select-role-filter">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem> 
                <SelectItem value="tenant_admin">Manager</SelectItem>
                <SelectItem value="video_contributor">Video Contributor</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No users found. Create your first user.</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No users match your search criteria.</p>
            </div>
          ) : (
          <div className="space-y-3">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 md:p-4 rounded-lg border hover-elevate"
                data-testid={`user-item-${user.id}`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Avatar className="w-10 h-10 shrink-0">
                    <AvatarFallback>
                      {(user.full_name || user.username).substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold truncate text-sm md:text-base">{user.full_name || user.username}</h3>
                      <Badge variant="outline" className={`${getRoleColor(user.role)} text-xs`}>
                        {getRoleDisplay(user.role)}
                      </Badge>
                      {user.mfa_enabled && (
                        <Badge variant="outline" className="bg-chart-2/20 text-chart-2 text-xs">
                          <Shield className="w-3 h-3 mr-1" />
                          MFA
                        </Badge>
                      )}
                      {!user.is_active && (
                        <Badge variant="outline" className="bg-muted text-muted-foreground text-xs">
                          Inactive
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <p className="text-xs md:text-sm text-muted-foreground truncate">{user.email}</p>
                      {user.tenant_assignments && user.tenant_assignments.length > 0 && (
                        <>
                          <span className="text-muted-foreground hidden sm:inline">•</span>
                          <div className="flex flex-wrap gap-1">
                            {user.tenant_assignments.map((assignment) => (
                              <span key={assignment.id} className="inline-flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive hover:border-destructive"
                                  onClick={() => handleRemoveTenantAssignment(user.id, assignment.id, assignment.name)}
                                  disabled={isSaving}
                                >
                                  {assignment.name}
                                  <span className="ml-1 text-xs">×</span>
                                </Button>
                              </span>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:justify-end">  
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9"
                    onClick={() => handleImpersonateUser(user)}
                    data-testid={`button-impersonate-${user.id}`}
                    disabled={isSaving || !user.is_active}
                    title="Impersonate User"
                  >
                    <UserCheck className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9"
                    onClick={() => handleDisableMFA(user)}
                    data-testid={`button-disable-mfa-${user.id}`}
                    disabled={isSaving || !user.mfa_enabled}
                    title="Disable MFA"
                  >
                    <ShieldOff className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9"
                    onClick={() => handleOpenEditDialog(user)}
                    data-testid={`button-edit-${user.id}`}
                    title="Edit User"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9"
                    onClick={() => handleOpenDeleteDialog(user)}
                    data-testid={`button-delete-${user.id}`}
                    title="Delete User"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          )}
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl">Add New User</DialogTitle>
            <DialogDescription className="text-sm">
              Create a new user account. Fill in the details below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="user-username">
                Username <span className="text-destructive">*</span>
              </Label>
              <Input
                id="user-username"
                placeholder="e.g., johndoe"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="user-fullname">
                Full Name
              </Label>
              <Input
                id="user-fullname"
                placeholder="e.g., John Doe"
                value={newUser.full_name}
                onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="user-email">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="user-email"
                type="email"
                placeholder="e.g., john@example.com"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="user-password">
                Password <span className="text-destructive">*</span>
              </Label>
              <Input
                id="user-password"
                type="password"
                placeholder="Minimum 8 characters"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="user-role">Role</Label>
              <Select
                value={newUser.role}
                onValueChange={(value: string) => 
                  setNewUser({ ...newUser, role: value, tenant_id: value === "tenant_admin" ? -1 : newUser.tenant_id })
                }
              >
                <SelectTrigger id="user-role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="tenant_admin">Tenant Admin</SelectItem> 
                  <SelectItem value="video_contributor">Video Contributor</SelectItem> 
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="user-tenant">
                Tenant {newUser.role === "video_contributor" ? <span className="text-destructive">*</span> : ""}
              </Label>
              <Select
                value={newUser.tenant_id === -1 ? "" : newUser.tenant_id.toString()}
                onValueChange={(value: string) =>
                  setNewUser({ ...newUser, tenant_id: value ? parseInt(value) : -1 })
                }
                disabled={newUser.role === "tenant_admin"}
              >
                <SelectTrigger id="user-tenant" disabled={newUser.role === "tenant_admin"}>
                  <SelectValue placeholder="Select tenant" />
                </SelectTrigger>
                <SelectContent>
                  {tenants.map((tenant) => (
                    <SelectItem key={tenant.id} value={tenant.id.toString()}>
                      {tenant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCancelAdd}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddUser}
              disabled={isSaving || !newUser.username.trim() || !newUser.email.trim() || !newUser.password.trim() || (newUser.role !== "tenant_admin" && newUser.role == "video_contributor" && newUser.tenant_id === -1)}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {isSaving ? "Creating..." : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl">Edit User</DialogTitle>
            <DialogDescription className="text-sm">
              Update user information below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-user-username">
                Username <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-user-username"
                placeholder="e.g., johndoe"
                value={editUser.username}
                onChange={(e) => setEditUser({ ...editUser, username: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-user-fullname">
                Full Name
              </Label>
              <Input
                id="edit-user-fullname"
                placeholder="e.g., John Doe"
                value={editUser.full_name}
                onChange={(e) => setEditUser({ ...editUser, full_name: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-user-email">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-user-email"
                type="email"
                placeholder="e.g., john@example.com"
                value={editUser.email}
                onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-user-password">
                Password (leave blank to keep current)
              </Label>
              <Input
                id="edit-user-password"
                type="password"
                placeholder="Minimum 8 characters"
                value={editUser.password}
                onChange={(e) => setEditUser({ ...editUser, password: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-user-role">Role</Label>
              <Select
                value={editUser.role}
                onValueChange={(value: string) => 
                  setEditUser({ ...editUser, role: value })
                }
              >
                <SelectTrigger id="edit-user-role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="tenant_admin">Tenant Admin</SelectItem> 
                  <SelectItem value="video_contributor">Video Contributor</SelectItem> 
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCancelEdit}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveEdit}
              disabled={isSaving || !editUser.username.trim() || !editUser.email.trim()}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl">Delete User</DialogTitle>
            <DialogDescription className="text-sm">
              Are you sure you want to delete this user? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="py-4">
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-destructive/10 text-destructive">
                      {(selectedUser.full_name || selectedUser.username).substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-semibold">{selectedUser.full_name || selectedUser.username}</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedUser.email}
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {getRoleDisplay(selectedUser.role)}
                  </Badge>
                </div>
                <div className="mt-3 pt-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    {selectedUser.tenant_assignments && selectedUser.tenant_assignments.length > 0
                      ? `Assigned to ${selectedUser.tenant_assignments.length} tenant(s): ${selectedUser.tenant_assignments.map(t => t.tenant_id).join(', ')}`
                      : 'Not assigned to any tenant'
                    }
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCancelDelete}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {isSaving ? "Deleting..." : "Delete User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite User Dialog */}
      <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg md:text-xl">Invite User to Tenant</DialogTitle>
            <DialogDescription className="text-sm">
              Select a user and tenant to create an assignment. This will allow the user to access the tenant's resources.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="invite-role">
                Role <span className="text-destructive">*</span>
              </Label>
              <Select
                value={inviteData.role}
                onValueChange={(value: string) => {
                  setInviteData({ ...inviteData, role: value, user_id: "" });
                  loadAvailableUsers(value);
                }}
              >
                <SelectTrigger id="invite-role">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="video_contributor">Video Contributor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="invite-user">
                User <span className="text-destructive">*</span>
              </Label>
              <Select
                value={inviteData.user_id}
                onValueChange={(value: string) =>
                  setInviteData({ ...inviteData, user_id: value })
                }
              >
                <SelectTrigger id="invite-user">
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {availableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      {user.full_name || user.username} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="invite-tenant">
                Tenant <span className="text-destructive">*</span>
              </Label>
              <Select
                value={inviteData.tenant_id}
                onValueChange={(value: string) =>
                  setInviteData({ ...inviteData, tenant_id: value })
                }
              >
                <SelectTrigger id="invite-tenant">
                  <SelectValue placeholder="Select a tenant" />
                </SelectTrigger>
                <SelectContent>
                  {tenants.map((tenant) => (
                    <SelectItem key={tenant.id} value={tenant.id.toString()}>
                      {tenant.name} 
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCancelInvite}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleInviteUser}
              disabled={isSaving || !inviteData.role || !inviteData.user_id || !inviteData.tenant_id}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {isSaving ? "Inviting..." : "Invite User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
