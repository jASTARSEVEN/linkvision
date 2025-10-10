import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, UserCheck, Loader2 } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import type { UserResponse } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function GlobalManagerUsers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [impersonating, setImpersonating] = useState<UserResponse | null>(null);
  const { toast } = useToast();

  // Debounced search function
  const searchUsers = useCallback(async (query: string) => {
    if (!query.trim()) {
      setUsers([]);
      return;
    }

    setIsLoading(true);
    try {
      console.log(`🔍 Searching users with query: "${query}"`);
      const results = await api.searchUsers(query, { limit: 50 });
      console.log(`✅ Found ${results.length} users`);
      setUsers(results);
    } catch (error) {
      console.error("❌ Search error:", error);
      toast({
        title: "Search failed",
        description: error instanceof Error ? error.message : "Could not search users",
        variant: "destructive",
      });
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  // Debounce the search - wait 500ms after user stops typing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        searchUsers(searchQuery);
      } else {
        setUsers([]);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, searchUsers]);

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
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search users by name, email, or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              disabled={isLoading}
            />
            {isLoading && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Searching...</span>
            </div>
          ) : users.length === 0 && searchQuery ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No users found matching "{searchQuery}"</p>
              <p className="text-sm mt-2">Try a different search term</p>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>Start typing to search for users</p>
              <p className="text-sm mt-2">Search by name, email, or username</p>
            </div>
          ) : (
            <div className="space-y-3">
              {users.map((user) => (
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
    </div>
  );
}
