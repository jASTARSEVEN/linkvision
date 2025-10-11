import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, UserCheck, Loader2, Edit, Trash2, Plus } from "lucide-react";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import type { UserResponse } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function GlobalManagerUsers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [impersonating, setImpersonating] = useState<UserResponse | null>(null);
  const [availableTenants, setAvailableTenants] = useState<any[]>([]);
  const [isLoadingTenants, setIsLoadingTenants] = useState(false);
  const { toast } = useToast();

  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [editForm, setEditForm] = useState({
    username: "",
    email: "",
    full_name: "",
    is_active: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<UserResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Create user dialog state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    username: "",
    email: "",
    password: "",
    full_name: "",
    role: "user",
    tenant_id: "0",
  });
  const [isCreating, setIsCreating] = useState(false);

  // Function to load available tenants for the global manager
  const loadAvailableTenants = async () => {
    setIsLoadingTenants(true);
    try {
      console.log("📥 Loading available tenants for global manager...");
      api.getMyTenants().then((tenants) => {
        console.log("tenants#######################################");
        // alert(1)
        console.log(`✅ Loaded ${tenants.length} tenants for manager`);
        setAvailableTenants(tenants);
      });
      // const tenants: any[] = await api.getMyTenants();
      // alert(1)
      // console.log(`✅ Loaded ${tenants.length} tenants for manager`);
      // setAvailableTenants(tenants);
    } catch (error) {
      console.error("❌ Failed to load available tenants:", error);
      toast({
        title: "Failed to load tenants",
        description: error instanceof Error ? error.message : "Could not load available tenants",
        variant: "destructive",
      });
      setAvailableTenants([]);
    } finally {
      setIsLoadingTenants(false);
    }
  };

  // Function to load tenant users
  const loadTenantUsers = async () => {
    setIsLoading(true);
    try {
      console.log("📥 Loading all tenant users...");
      const currentUser = await api.getCurrentUser();
      console.log("🔍 Current User Tenant ID:", currentUser?.tenant_id);

      if (!currentUser?.tenant_id) {
        console.warn("⚠️ User has no tenant_id assigned");
        setAllUsers([]);
        setFilteredUsers([]);
        return;
      }

      const results = await api.getUsersByTenantId(currentUser.tenant_id, 0, 100);
      console.log(`✅ Loaded ${results.length} tenant users`);
      setAllUsers(results);
      setFilteredUsers(results);
    } catch (error) {
      console.error("❌ Failed to load users:", error);
      toast({
        title: "Failed to load users",
        description: error instanceof Error ? error.message : "Could not load tenant users",
        variant: "destructive",
      });
      setAllUsers([]);
      setFilteredUsers([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Load all tenant users and available tenants on component mount
  useEffect(() => {
    loadTenantUsers();
    loadAvailableTenants();
  }, [toast]);

  // Filter users based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers(allUsers);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = allUsers.filter(
      (user) =>
        user.username.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        (user.full_name && user.full_name.toLowerCase().includes(query))
    );
    
    setFilteredUsers(filtered);
  }, [searchQuery, allUsers]);

  const handleImpersonate = (user: UserResponse) => {
    setImpersonating(user);
    console.log("Impersonating:", user);
    toast({
      title: "Impersonation started",
      description: `Now viewing as ${user.username}`,
    });
  };

  const handleEditClick = (user: UserResponse) => {
    setEditingUser(user);
    setEditForm({
      username: user.username,
      email: user.email,
      full_name: user.full_name || "",
      is_active: user.is_active,
    });
    setEditDialogOpen(true);
  };

  const handleEditSubmit = async () => {
    if (!editingUser) return;

    setIsSubmitting(true);
    try {
      await api.updateUser(editingUser.id, editForm);
      toast({
        title: "User updated",
        description: `${editForm.username} has been updated successfully`,
      });
      setEditDialogOpen(false);
      setEditingUser(null);
      // Reload users
      await loadTenantUsers();
    } catch (error) {
      console.error("Failed to update user:", error);
      toast({
        title: "Failed to update user",
        description: error instanceof Error ? error.message : "Could not update user",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (user: UserResponse) => {
    setDeletingUser(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingUser) return;

    setIsDeleting(true);
    try {
      await api.deleteUser(deletingUser.id);
      toast({
        title: "User deleted",
        description: `${deletingUser.username} has been deleted successfully`,
      });
      setDeleteDialogOpen(false);
      setDeletingUser(null);
      // Reload users
      await loadTenantUsers();
    } catch (error) {
      console.error("Failed to delete user:", error);
      toast({
        title: "Failed to delete user",
        description: error instanceof Error ? error.message : "Could not delete user",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateClick = () => {
    setCreateForm({
      username: "",
      email: "",
      password: "",
      full_name: "",
      role: "user",
      tenant_id: "",
    });
    setCreateDialogOpen(true);
  };

  const handleCreateSubmit = async () => {
    if (!createForm.tenant_id) {
      toast({
        title: "Tenant selection required",
        description: "Please select a tenant for the new user",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      await api.createUserByManager({
        username: createForm.username,
        email: createForm.email,
        password: createForm.password,
        full_name: createForm.full_name,
        role: createForm.role,
        tenant_id: parseInt(createForm.tenant_id),
      });

      toast({
        title: "User created",
        description: `${createForm.username} has been created successfully in the selected tenant`,
      });

      setCreateDialogOpen(false);
      // Reload users and tenants
      await loadTenantUsers();
      await loadAvailableTenants();
    } catch (error) {
      console.error("Failed to create user:", error);
      toast({
        title: "Failed to create user",
        description: error instanceof Error ? error.message : "Could not create user",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tenant Users</h2>
          <p className="text-muted-foreground mt-1">
            Manage users in your tenant and view as them
          </p>
        </div>
        <Button onClick={handleCreateClick} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Create User
        </Button>
      </div>

      {impersonating && (
        <Card className="border-amber-500/20 bg-amber-500/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-900 dark:text-amber-100">
                    Currently viewing as: {impersonating.username}
                  </p>
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    {impersonating.email}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setImpersonating(null);
                  toast({
                    title: "Impersonation stopped",
                    description: "Returned to your account",
                  });
                }}
              >
                Stop Impersonation
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold">All Tenant Users</h3>
              <p className="text-sm text-muted-foreground">
                {isLoading ? "Loading..." : `${filteredUsers.length} user${filteredUsers.length !== 1 ? "s" : ""} ${searchQuery ? "found" : "total"}`}
              </p>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Filter users by name, email, or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              disabled={isLoading}
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              <span className="ml-3 text-muted-foreground">Loading tenant users...</span>
            </div>
          ) : filteredUsers.length === 0 && searchQuery ? (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="font-medium">No users found matching "{searchQuery}"</p>
              <p className="text-sm mt-2">Try a different search term</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="font-medium">No tenant users found</p>
              <p className="text-sm mt-2">Users will appear here once they are added to your tenant</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarFallback>
                        {user.username.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{user.username}</p>
                      {user.full_name && (
                        <p className="text-sm text-muted-foreground">{user.full_name}</p>
                      )}
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{user.role}</Badge>
                    <Badge
                      variant={user.is_active ? "default" : "secondary"}
                    >
                      {user.is_active ? "active" : "inactive"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditClick(user)}
                    >
                      <Edit className="w-3 h-3 mr-2" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteClick(user)}
                    >
                      <Trash2 className="w-3 h-3 mr-2" />
                      Delete
                    </Button>
                    {user.is_active && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleImpersonate(user)}
                      >
                        <UserCheck className="w-3 h-3 mr-2" />
                        Impersonate
                      </Button>
                    )}
                  </div>
                   
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user information. Changes will be saved immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-username">Username</Label>
              <Input
                id="edit-username"
                value={editForm.username}
                onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                placeholder="Enter username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                placeholder="Enter email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-fullname">Full Name</Label>
              <Input
                id="edit-fullname"
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                placeholder="Enter full name"
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="edit-active"
                checked={editForm.is_active}
                onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                className="w-4 h-4"
              />
              <Label htmlFor="edit-active">Active Account</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleEditSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the user{" "}
              <span className="font-semibold">{deletingUser?.username}</span> (
              {deletingUser?.email}). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete User"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create User Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New User</DialogTitle>
            <DialogDescription>
              Create a new user and assign them to one of your managed tenants.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="create-username">Username</Label>
              <Input
                id="create-username"
                value={createForm.username}
                onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                placeholder="Enter username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-email">Email</Label>
              <Input
                id="create-email"
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                placeholder="Enter email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-password">Password</Label>
              <Input
                id="create-password"
                type="password"
                value={createForm.password}
                onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                placeholder="Enter password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-fullname">Full Name (Optional)</Label>
              <Input
                id="create-fullname"
                value={createForm.full_name}
                onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                placeholder="Enter full name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-role">Role</Label>
              <Select value={createForm.role} onValueChange={(value) => setCreateForm({ ...createForm, role: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem> 
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-tenant">Tenant</Label>
              <Select value={createForm.tenant_id} onValueChange={(value) => setCreateForm({ ...createForm, tenant_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder={isLoadingTenants ? "Loading tenants..." : "Select tenant"} />
                </SelectTrigger>
                <SelectContent>
                  {availableTenants.map((tenant) => (
                    <SelectItem key={tenant.id} value={tenant.id.toString()}>
                      {tenant.name} ({tenant.subdomain})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateSubmit} disabled={isCreating || !createForm.tenant_id}>
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create User"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
