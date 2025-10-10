import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, UserCheck, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import type { UserResponse } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function GlobalManagerUsers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [impersonating, setImpersonating] = useState<UserResponse | null>(null);
  const { toast } = useToast();

  // Load all tenant users on component mount
  useEffect(() => {
    const loadTenantUsers = async () => {
      setIsLoading(true);
      try {
        console.log("📥 Loading all tenant users...");
        const results = await api.getUsers(0, 100);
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

    loadTenantUsers();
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

                   
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
