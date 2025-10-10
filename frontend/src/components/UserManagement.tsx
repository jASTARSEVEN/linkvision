import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, Search, Edit, Trash2, Shield, UserCheck } from "lucide-react";
import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "user" | "super_admin";
  tenants: string[];
  mfaEnabled: boolean;
}

export default function UserManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [impersonating, setImpersonating] = useState<User | null>(null);
  
  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Form state for new user
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    role: "user" as "admin" | "manager" | "user" | "super_admin",
    tenants: "",
    mfaEnabled: false,
  });

  // Form state for editing user
  const [editUser, setEditUser] = useState({
    name: "",
    email: "",
    role: "user" as "admin" | "manager" | "user" | "super_admin",
    tenants: "",
    mfaEnabled: false,
  });

  // todo: remove mock functionality
  const [users, setUsers] = useState<User[]>([
    { id: "1", name: "John Admin", email: "john@acme.com", role: "admin", tenants: ["Acme Corporation"], mfaEnabled: true },
    { id: "2", name: "Sarah Manager", email: "sarah@techstart.com", role: "manager", tenants: ["TechStart Inc"], mfaEnabled: true },
    { id: "3", name: "Mike Viewer", email: "mike@acme.com", role: "user", tenants: ["Acme Corporation", "TechStart Inc"], mfaEnabled: false },
  ]);

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleColor = (role: string) => {
    const colors = {
      admin: "bg-destructive/20 text-destructive",
      manager: "bg-chart-3/20 text-chart-3",
      user: "bg-chart-1/20 text-chart-1",
    };
    return colors[role as keyof typeof colors] || "";
  };

  const handleImpersonate = (user: User) => {
    setImpersonating(user);
    console.log("Impersonating user:", user);
  };

  const handleAddUser = () => {
    if (!newUser.name.trim() || !newUser.email.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    const tenantsArray = newUser.tenants
      .split(",")
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const user: User = {
      id: Date.now().toString(),
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      tenants: tenantsArray,
      mfaEnabled: newUser.mfaEnabled,
    };

    setUsers([...users, user]);

    // Reset form and close dialog
    setNewUser({
      name: "",
      email: "",
      role: "user",
      tenants: "",
      mfaEnabled: false,
    });
    setIsAddDialogOpen(false);
  };

  const handleCancelAdd = () => {
    setNewUser({
      name: "",
      email: "",
      role: "user",
      tenants: "",
      mfaEnabled: false,
    });
    setIsAddDialogOpen(false);
  };

  const handleOpenEditDialog = (user: User) => {
    setSelectedUser(user);
    setEditUser({
      name: user.name,
      email: user.email,
      role: user.role,
      tenants: user.tenants.join(", "),
      mfaEnabled: user.mfaEnabled,
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editUser.name.trim() || !editUser.email.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    if (!selectedUser) return;

    const tenantsArray = editUser.tenants
      .split(",")
      .map(t => t.trim())
      .filter(t => t.length > 0);

    setUsers(prevUsers =>
      prevUsers.map(user => {
        if (user.id === selectedUser.id) {
          return {
            ...user,
            name: editUser.name,
            email: editUser.email,
            role: editUser.role,
            tenants: tenantsArray,
            mfaEnabled: editUser.mfaEnabled,
          };
        }
        return user;
      })
    );

    // Reset and close
    setEditUser({
      name: "",
      email: "",
      role: "user",
      tenants: "",
      mfaEnabled: false,
    });
    setSelectedUser(null);
    setIsEditDialogOpen(false);
  };

  const handleCancelEdit = () => {
    setEditUser({
      name: "",
      email: "",
      role: "user",
      tenants: "",
      mfaEnabled: false,
    });
    setSelectedUser(null);
    setIsEditDialogOpen(false);
  };

  const handleOpenDeleteDialog = (user: User) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!selectedUser) return;

    setUsers(prevUsers =>
      prevUsers.filter(user => user.id !== selectedUser.id)
    );

    setSelectedUser(null);
    setIsDeleteDialogOpen(false);
  };

  const handleCancelDelete = () => {
    setSelectedUser(null);
    setIsDeleteDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">User Management</h2>
          <p className="text-muted-foreground mt-1">Manage users and permissions across tenants</p>
        </div>
        <Button data-testid="button-add-user" onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add User
        </Button>
      </div>

      {impersonating && (
        <ImpersonationBanner
          impersonatedUser={impersonating}
          onStopImpersonation={() => setImpersonating(null)}
        />
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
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
              <SelectTrigger className="w-40" data-testid="select-role-filter">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem> 
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-4 p-4 rounded-lg border hover-elevate"
                data-testid={`user-item-${user.id}`}
              >
                <Avatar className="w-10 h-10">
                  <AvatarFallback>{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{user.name}</h3>
                    <Badge variant="outline" className={getRoleColor(user.role)}>
                      {user.role}
                    </Badge>
                    {user.mfaEnabled && (
                      <Badge variant="outline" className="bg-chart-2/20 text-chart-2">
                        <Shield className="w-3 h-3 mr-1" />
                        MFA
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <span className="text-muted-foreground">•</span>
                    <p className="text-sm text-muted-foreground">
                      {user.tenants.length} tenant{user.tenants.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {user.role !== "super_admin" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleImpersonate(user)}
                    >
                      <UserCheck className="w-3 h-3 mr-2" />
                      Impersonate
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleOpenEditDialog(user)}
                    data-testid={`button-edit-${user.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleOpenDeleteDialog(user)}
                    data-testid={`button-delete-${user.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
            <DialogDescription>
              Create a new user account. Fill in the details below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="user-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="user-name"
                placeholder="e.g., John Doe"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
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
              <Label htmlFor="user-role">Role</Label>
              <Select
                value={newUser.role}
                onValueChange={(value: "admin" | "manager" | "user" | "super_admin") => 
                  setNewUser({ ...newUser, role: value })
                }
              >
                <SelectTrigger id="user-role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>  
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="user-tenants">
                Tenants
              </Label>
              <Input
                id="user-tenants"
                placeholder="e.g., Acme Corp, TechStart Inc (comma-separated)"
                value={newUser.tenants}
                onChange={(e) => setNewUser({ ...newUser, tenants: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Enter tenant names separated by commas
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="user-mfa"
                checked={newUser.mfaEnabled}
                onCheckedChange={(checked) => 
                  setNewUser({ ...newUser, mfaEnabled: checked as boolean })
                }
              />
              <Label 
                htmlFor="user-mfa" 
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Enable MFA (Multi-Factor Authentication)
              </Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCancelAdd}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddUser}
              disabled={!newUser.name.trim() || !newUser.email.trim()}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user information below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-user-name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-user-name"
                placeholder="e.g., John Doe"
                value={editUser.name}
                onChange={(e) => setEditUser({ ...editUser, name: e.target.value })}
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
              <Label htmlFor="edit-user-role">Role</Label>
              <Select
                value={editUser.role}
                onValueChange={(value: "admin" | "manager" | "user" | "super_admin") => 
                  setEditUser({ ...editUser, role: value })
                }
              >
                <SelectTrigger id="edit-user-role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem> 
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-user-tenants">
                Tenants
              </Label>
              <Input
                id="edit-user-tenants"
                placeholder="e.g., Acme Corp, TechStart Inc (comma-separated)"
                value={editUser.tenants}
                onChange={(e) => setEditUser({ ...editUser, tenants: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Enter tenant names separated by commas
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-user-mfa"
                checked={editUser.mfaEnabled}
                onCheckedChange={(checked) => 
                  setEditUser({ ...editUser, mfaEnabled: checked as boolean })
                }
              />
              <Label 
                htmlFor="edit-user-mfa" 
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Enable MFA (Multi-Factor Authentication)
              </Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCancelEdit}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveEdit}
              disabled={!editUser.name.trim() || !editUser.email.trim()}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this user? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="py-4">
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-destructive/10 text-destructive">
                      {selectedUser.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-semibold">{selectedUser.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedUser.email}
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {selectedUser.role}
                  </Badge>
                </div>
                <div className="mt-3 pt-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    User has access to {selectedUser.tenants.length} tenant{selectedUser.tenants.length !== 1 ? 's' : ''}.
                  </p>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCancelDelete}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              Delete User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
