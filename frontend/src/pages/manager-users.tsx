import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, Loader2, Edit, Trash2, Plus } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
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
  const [availableTenants, setAvailableTenants] = useState<{id: number; name: string}[]>([]);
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

  // Function to load available tenants for the tenant manager
  const loadAvailableTenants = useCallback(async () => {
    setIsLoadingTenants(true);
    try {
      console.log("📥 Loading available tenants for tenant manager...");
      const tenants = await api.getMyTenants();
      console.log(`✅ Loaded ${tenants.length} tenants for manager`);
      setAvailableTenants(tenants);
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
  }, [toast]);

  // Function to load users from all managed tenants
  const loadManagedUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      console.log("📥 Loading users from all managed tenants...");
      const currentUser = await api.getCurrentUser();
      console.log("🔍 Current User Role:", currentUser?.role);

      // Check if user is a manager (tenant_admin or super_admin)
      if (!currentUser || (currentUser.role !== 'tenant_admin' && currentUser.role !== 'super_admin')) {
        console.warn("⚠️ User is not a manager and cannot view managed users");
        setAllUsers([]);
        setFilteredUsers([]);
        return;
      }

      const results = await api.getMyManagedUsers(0, 1000); // Get more users since we're showing from all tenants
      console.log(`✅ Loaded ${results.length} users from all managed tenants`);
      setAllUsers(results);
      setFilteredUsers(results);
    } catch (error) {
      console.error("❌ Failed to load users:", error);
      toast({
        title: "Failed to load users",
        description: error instanceof Error ? error.message : "Could not load users from managed tenants",
        variant: "destructive",
      });
      setAllUsers([]);
      setFilteredUsers([]);
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  // Load all managed users and available tenants on component mount
  useEffect(() => {
    loadManagedUsers();
    loadAvailableTenants();
  }, [loadManagedUsers, loadAvailableTenants]);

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
      await loadManagedUsers();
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
      await loadManagedUsers();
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
      await loadManagedUsers();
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
    <div className="min-w-[350px] p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">All Managed Users</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Manage users across all your managed tenants and view as them
          </p>
        </div>
        <Button onClick={handleCreateClick} className="flex items-center gap-2 w-full sm:w-auto">
          <Plus className="w-4 h-4" />
          Create User
        </Button>
      </div>

      <Card>
        <CardHeader> 
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Filter users by name, email, or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-sm sm:text-base"
              disabled={isLoading}
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col sm:flex-row items-center justify-center py-8 sm:py-12 gap-3">
              <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-muted-foreground" />
              <span className="text-sm sm:text-base text-muted-foreground">Loading managed users...</span>
            </div>
          ) : filteredUsers.length === 0 && searchQuery ? (
            <div className="text-center py-8 sm:py-12 text-muted-foreground px-4">
              <Search className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-4 opacity-20" />
              <p className="text-sm sm:text-base font-medium">No users found matching "{searchQuery}"</p>
              <p className="text-xs sm:text-sm mt-2">Try a different search term</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 sm:py-12 text-muted-foreground px-4">
              <p className="text-sm sm:text-base font-medium">No managed users found</p>
              <p className="text-xs sm:text-sm mt-2">Users will appear here once they are added to your managed tenants</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    <Avatar className="flex-shrink-0">
                      <AvatarFallback>
                        {user.username.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{user.username}</p>
                      {user.full_name && (
                        <p className="text-sm text-muted-foreground truncate">{user.full_name}</p>
                      )}
                      <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-shrink-0">
                    <Badge variant="outline" className="text-xs">{user.role}</Badge>
                    <Badge
                      variant={user.is_active ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {user.is_active ? "active" : "inactive"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditClick(user)}
                      className="flex-1 sm:flex-initial"
                    >
                      <Edit className="w-3 h-3 sm:mr-2" />
                      <span className="hidden sm:inline">Edit</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteClick(user)}
                      className="flex-1 sm:flex-initial"
                    >
                      <Trash2 className="w-3 h-3 sm:mr-2" />
                      <span className="hidden sm:inline">Delete</span>
                    </Button> 
                  </div>
                   
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md min-w-[350px]">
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
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button onClick={handleEditSubmit} disabled={isSubmitting} className="w-full sm:w-auto">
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
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md min-w-[350px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              This will permanently delete the user{" "}
              <span className="font-semibold">{deletingUser?.username}</span> (
              {deletingUser?.email}). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <AlertDialogCancel disabled={isDeleting} className="w-full sm:w-auto m-0">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 w-full sm:w-auto"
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
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md min-w-[350px]">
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
                      {tenant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
              disabled={isCreating}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button onClick={handleCreateSubmit} disabled={isCreating || !createForm.tenant_id} className="w-full sm:w-auto">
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
