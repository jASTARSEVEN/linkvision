import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Search, X } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface GlobalManagerAssignmentProps {
  tenantName: string;
  assignedManagers?: Array<{ id: string; name: string; email: string }>;
  onAssign?: (userId: string) => void;
  onRemove?: (userId: string) => void;
}

export default function GlobalManagerAssignment({
  tenantName,
  assignedManagers = [],
  onAssign,
  onRemove,
}: GlobalManagerAssignmentProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);

  const mockAvailableUsers = [
    { id: "user1", name: "Alice Johnson", email: "alice@example.com" },
    { id: "user2", name: "Bob Smith", email: "bob@example.com" },
    { id: "user3", name: "Carol Williams", email: "carol@example.com" },
  ];

  const filteredUsers = mockAvailableUsers.filter(
    (user) =>
      !assignedManagers.some((m) => m.id === user.id) &&
      (user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleAssign = (userId: string) => {
    onAssign?.(userId);
    setSearchQuery("");
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Global Managers</Label>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <UserPlus className="w-3 h-3 mr-2" />
              Assign Manager
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Assign Global Manager</DialogTitle>
              <DialogDescription>
                Assign a global manager to {tenantName}. They will be able to invite users and manage this tenant.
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
                {filteredUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No available users found
                  </p>
                ) : (
                  filteredUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent cursor-pointer"
                      onClick={() => handleAssign(user.id)}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback>{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{user.name}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                      <Button size="sm" variant="ghost">
                        Assign
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {assignedManagers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No global managers assigned</p>
        ) : (
          assignedManagers.map((manager) => (
            <div
              key={manager.id}
              className="flex items-center justify-between p-3 rounded-lg border bg-muted/50"
            >
              <div className="flex items-center gap-3">
                <Avatar className="w-8 h-8">
                  <AvatarFallback>{manager.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">{manager.name}</p>
                  <p className="text-xs text-muted-foreground">{manager.email}</p>
                </div>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onRemove?.(manager.id)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
