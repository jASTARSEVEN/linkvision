import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Search, X, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Manager {
  id: number;
  username: string;
  full_name: string | null;
  email: string;
}

interface GlobalManagerAssignmentProps {
  tenantId: number;
  tenantName: string;
  assignedManagers?: Manager[];
  onManagersUpdated?: () => void;
}

export default function GlobalManagerAssignment({
  tenantId,
  tenantName,
  assignedManagers = [],
  onManagersUpdated,
}: GlobalManagerAssignmentProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<Manager[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const { toast } = useToast();

  // Load available managers when dialog opens
  useEffect(() => {
    if (open) {
      loadAvailableManagers();
    }
  }, [open]);

  const loadAvailableManagers = async () => {
    try {
      setIsLoading(true);
      console.log("Loading available managers");
      const users = await api.getAvailableManagers();
      setAvailableUsers(users);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load available managers",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUsers = availableUsers.filter(
    (user) =>
      !assignedManagers.some((m) => m.id === user.id) &&
      ((user.full_name && user.full_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.username.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleAssign = async (userId: number) => {
    try {
      setIsAssigning(true);
      await api.assignManagerToTenant(tenantId, userId);
      
      toast({
        title: "Success",
        description: "Manager assigned successfully",
      });
      
      // Close dialog and notify parent to reload
      setSearchQuery("");
      setOpen(false);
      onManagersUpdated?.();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to assign manager",
        variant: "destructive",
      });
    } finally {
      setIsAssigning(false);
    }
  };

  const handleRemove = async (userId: number) => {
    try {
      await api.removeManagerFromTenant(tenantId, userId);
      
      toast({
        title: "Success",
        description: "Manager unassigned successfully",
      });
      
      // Notify parent to reload
      onManagersUpdated?.();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to unassign manager",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Tenant managers</Label>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <UserPlus className="w-3 h-3 mr-2" />
              Assign Manager
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Assign tenant manager</DialogTitle>
              <DialogDescription>
                Assign a tenant manager to {tenantName}. They will be able to invite users and manage this tenant.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {searchQuery ? "No users match your search" : "No available managers found"}
                  </p>
                ) : (
                  filteredUsers.map((user) => {
                    const displayName = user.full_name || user.username;
                    const initials = user.full_name 
                      ? user.full_name.substring(0, 2).toUpperCase()
                      : user.username.substring(0, 2).toUpperCase();
                    
                    return (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent cursor-pointer"
                        onClick={() => !isAssigning && handleAssign(user.id)}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback>{initials}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{displayName}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                        <Button size="sm" variant="ghost" disabled={isAssigning}>
                          {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : "Assign"}
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {assignedManagers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tenant managers assigned</p>
        ) : (
          assignedManagers.map((manager) => {
            const displayName = manager.full_name || manager.username;
            const initials = manager.full_name 
              ? manager.full_name.substring(0, 2).toUpperCase()
              : manager.username.substring(0, 2).toUpperCase();
            
            return (
              <div
                key={manager.id}
                className="flex items-center justify-between p-3 rounded-lg border bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{displayName}</p>
                    <p className="text-xs text-muted-foreground">{manager.email}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemove(manager.id)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
