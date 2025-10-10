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

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "user";
  tenants: string[];
  mfaEnabled: boolean;
}

export default function UserManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [impersonating, setImpersonating] = useState<User | null>(null);

  // todo: remove mock functionality
  const mockUsers: User[] = [
    { id: "1", name: "John Admin", email: "john@acme.com", role: "admin", tenants: ["Acme Corporation"], mfaEnabled: true },
    { id: "2", name: "Sarah Manager", email: "sarah@techstart.com", role: "manager", tenants: ["TechStart Inc"], mfaEnabled: true },
    { id: "3", name: "Mike Viewer", email: "mike@acme.com", role: "user", tenants: ["Acme Corporation", "TechStart Inc"], mfaEnabled: false },
  ];

  const filteredUsers = mockUsers.filter(user => {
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">User Management</h2>
          <p className="text-muted-foreground mt-1">Manage users and permissions across tenants</p>
        </div>
        <Button data-testid="button-add-user" onClick={() => console.log("Add user")}>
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
                <SelectItem value="admin">Admin</SelectItem>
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
                    onClick={() => console.log("Edit user", user.id)}
                    data-testid={`button-edit-${user.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => console.log("Delete user", user.id)}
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
    </div>
  );
}
