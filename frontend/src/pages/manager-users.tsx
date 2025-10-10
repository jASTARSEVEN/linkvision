import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, UserCheck } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

interface User {
  id: string;
  name: string;
  email: string;
  role: "manager" | "user";
  status: "active" | "invited";
}

export default function GlobalManagerUsers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [impersonating, setImpersonating] = useState<User | null>(null);

  const mockUsers: User[] = [
    { id: "1", name: "John Doe", email: "john@acme.com", role: "user", status: "active" },
    { id: "2", name: "Jane Smith", email: "jane@acme.com", role: "manager", status: "active" },
    { id: "3", name: "Bob Wilson", email: "bob@acme.com", role: "user", status: "invited" },
  ];

  const filteredUsers = mockUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleImpersonate = (user: User) => {
    setImpersonating(user);
    console.log("Impersonating:", user);
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Tenant Users</h2>
        <p className="text-muted-foreground mt-1">
          Manage users in your tenant and view as them
        </p>
      </div>

      {impersonating && (
        <Card className="border-amber-500/20 bg-amber-500/10">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-900 dark:text-amber-100">
                    Currently viewing as: {impersonating.name}
                  </p>
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    {impersonating.email}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setImpersonating(null)}
              >
                Stop Impersonation
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent"
              >
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarFallback>
                      {user.name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant="outline">{user.role}</Badge>
                  <Badge
                    variant={user.status === "active" ? "default" : "secondary"}
                  >
                    {user.status}
                  </Badge>
                  {user.status === "active" && (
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
        </CardContent>
      </Card>
    </div>
  );
}
