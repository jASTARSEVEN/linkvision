import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, Plus, Search, Edit, Trash2, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import GlobalManagerAssignment from "./GlobalManagerAssignment";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  status: "active" | "suspended";
  userCount: number;
  streamCount: number;
  globalManagers?: Array<{ id: string; name: string; email: string }>;
}

export default function TenantManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedTenant, setExpandedTenant] = useState<string | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  
  // Form state for new tenant
  const [newTenant, setNewTenant] = useState({
    name: "",
    subdomain: "",
    status: "active" as "active" | "suspended",
  });

  // Form state for editing tenant
  const [editTenant, setEditTenant] = useState({
    name: "",
    subdomain: "",
    status: "active" as "active" | "suspended",
  });
  
  // todo: remove mock functionality
  const [tenants, setTenants] = useState<Tenant[]>([
    { 
      id: "1", 
      name: "Acme Corporation", 
      subdomain: "acme", 
      status: "active", 
      userCount: 24, 
      streamCount: 12,
      globalManagers: [
        { id: "gm1", name: "Sarah Manager", email: "sarah@acme.com" }
      ]
    },
    { id: "2", name: "TechStart Inc", subdomain: "techstart", status: "active", userCount: 8, streamCount: 5, globalManagers: [] },
    { id: "3", name: "Global Media", subdomain: "globalmedia", status: "suspended", userCount: 45, streamCount: 28, globalManagers: [] },
  ]);

  const handleAssignManager = (tenantId: string, userId: string) => {
    setTenants(prevTenants =>
      prevTenants.map(tenant => {
        if (tenant.id === tenantId) {
          const mockUser = {
            id: userId,
            name: userId === "user1" ? "Alice Johnson" : userId === "user2" ? "Bob Smith" : "Carol Williams",
            email: userId === "user1" ? "alice@example.com" : userId === "user2" ? "bob@example.com" : "carol@example.com"
          };
          return {
            ...tenant,
            globalManagers: [...(tenant.globalManagers || []), mockUser]
          };
        }
        return tenant;
      })
    );
  };

  const handleRemoveManager = (tenantId: string, userId: string) => {
    setTenants(prevTenants =>
      prevTenants.map(tenant => {
        if (tenant.id === tenantId) {
          return {
            ...tenant,
            globalManagers: (tenant.globalManagers || []).filter(m => m.id !== userId)
          };
        }
        return tenant;
      })
    );
  };

  const handleAddTenant = () => {
    if (!newTenant.name.trim() || !newTenant.subdomain.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    const tenant: Tenant = {
      id: Date.now().toString(),
      name: newTenant.name,
      subdomain: newTenant.subdomain,
      status: newTenant.status,
      userCount: 0,
      streamCount: 0,
      globalManagers: [],
    };

    setTenants([...tenants, tenant]);
    
    // Reset form and close dialog
    setNewTenant({
      name: "",
      subdomain: "",
      status: "active",
    });
    setIsAddDialogOpen(false);
  };

  const handleCancelAddDialog = () => {
    // Reset form and close dialog
    setNewTenant({
      name: "",
      subdomain: "",
      status: "active",
    });
    setIsAddDialogOpen(false);
  };

  const handleOpenEditDialog = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setEditTenant({
      name: tenant.name,
      subdomain: tenant.subdomain,
      status: tenant.status,
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editTenant.name.trim() || !editTenant.subdomain.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    if (!selectedTenant) return;

    setTenants(prevTenants =>
      prevTenants.map(tenant => {
        if (tenant.id === selectedTenant.id) {
          return {
            ...tenant,
            name: editTenant.name,
            subdomain: editTenant.subdomain,
            status: editTenant.status,
          };
        }
        return tenant;
      })
    );

    // Reset and close
    setEditTenant({
      name: "",
      subdomain: "",
      status: "active",
    });
    setSelectedTenant(null);
    setIsEditDialogOpen(false);
  };

  const handleCancelEdit = () => {
    setEditTenant({
      name: "",
      subdomain: "",
      status: "active",
    });
    setSelectedTenant(null);
    setIsEditDialogOpen(false);
  };

  const handleOpenDeleteDialog = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!selectedTenant) return;

    setTenants(prevTenants =>
      prevTenants.filter(tenant => tenant.id !== selectedTenant.id)
    );

    setSelectedTenant(null);
    setIsDeleteDialogOpen(false);
  };

  const handleCancelDelete = () => {
    setSelectedTenant(null);
    setIsDeleteDialogOpen(false);
  };

  const filteredTenants = tenants.filter(tenant =>
    tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tenant.subdomain.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tenant Management</h2>
          <p className="text-muted-foreground mt-1">Manage customer organizations and access</p>
        </div>
        <Button data-testid="button-add-tenant" onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Tenant
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search tenants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-tenants"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredTenants.map((tenant) => (
              <Collapsible
                key={tenant.id}
                open={expandedTenant === tenant.id}
                onOpenChange={(open) => setExpandedTenant(open ? tenant.id : null)}
              >
                <div className="rounded-lg border">
                  <div className="flex items-center gap-4 p-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-5 h-5 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold truncate">{tenant.name}</h3>
                        <Badge variant={tenant.status === "active" ? "default" : "secondary"}>
                          {tenant.status}
                        </Badge>
                        {tenant.globalManagers && tenant.globalManagers.length > 0 && (
                          <Badge variant="outline">
                            {tenant.globalManagers.length} {tenant.globalManagers.length === 1 ? 'Manager' : 'Managers'}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <p className="text-sm text-muted-foreground font-mono">
                          {tenant.subdomain}.ligstream.com
                        </p>
                        <span className="text-muted-foreground">•</span>
                        <p className="text-sm text-muted-foreground">
                          {tenant.userCount} users
                        </p>
                        <span className="text-muted-foreground">•</span>
                        <p className="text-sm text-muted-foreground">
                          {tenant.streamCount} streams
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => console.log("View tenant", tenant.id)}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditDialog(tenant);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDeleteDialog(tenant);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <CollapsibleTrigger asChild>
                        <Button size="icon" variant="ghost">
                          {expandedTenant === tenant.id ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                    </div>
                  </div>

                  <CollapsibleContent>
                    <div className="border-t p-4 bg-muted/30">
                      <GlobalManagerAssignment
                        tenantName={tenant.name}
                        assignedManagers={tenant.globalManagers}
                        onAssign={(userId) => handleAssignManager(tenant.id, userId)}
                        onRemove={(userId) => handleRemoveManager(tenant.id, userId)}
                      />
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Add Tenant Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Tenant</DialogTitle>
            <DialogDescription>
              Create a new tenant organization. Fill in the details below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="tenant-name">
                Tenant Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tenant-name"
                placeholder="e.g., Acme Corporation"
                value={newTenant.name}
                onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="tenant-subdomain">
                Subdomain <span className="text-destructive">*</span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="tenant-subdomain"
                  placeholder="e.g., acme"
                  value={newTenant.subdomain}
                  onChange={(e) => setNewTenant({ ...newTenant, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground whitespace-nowrap">
                  .ligstream.com
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Only lowercase letters, numbers, and hyphens allowed
              </p>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="tenant-status">Status</Label>
              <Select
                value={newTenant.status}
                onValueChange={(value: "active" | "suspended") => 
                  setNewTenant({ ...newTenant, status: value })
                }
              >
                <SelectTrigger id="tenant-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCancelAddDialog}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddTenant}
              disabled={!newTenant.name.trim() || !newTenant.subdomain.trim()}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Tenant Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Tenant</DialogTitle>
            <DialogDescription>
              Update the tenant information below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-tenant-name">
                Tenant Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-tenant-name"
                placeholder="e.g., Acme Corporation"
                value={editTenant.name}
                onChange={(e) => setEditTenant({ ...editTenant, name: e.target.value })}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-tenant-subdomain">
                Subdomain <span className="text-destructive">*</span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="edit-tenant-subdomain"
                  placeholder="e.g., acme"
                  value={editTenant.subdomain}
                  onChange={(e) => setEditTenant({ ...editTenant, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground whitespace-nowrap">
                  .ligstream.com
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Only lowercase letters, numbers, and hyphens allowed
              </p>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-tenant-status">Status</Label>
              <Select
                value={editTenant.status}
                onValueChange={(value: "active" | "suspended") => 
                  setEditTenant({ ...editTenant, status: value })
                }
              >
                <SelectTrigger id="edit-tenant-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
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
              disabled={!editTenant.name.trim() || !editTenant.subdomain.trim()}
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
            <DialogTitle>Delete Tenant</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this tenant? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          {selectedTenant && (
            <div className="py-4">
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-destructive/10 rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-destructive" />
                  </div>
                  <div>
                    <p className="font-semibold">{selectedTenant.name}</p>
                    <p className="text-sm text-muted-foreground font-mono">
                      {selectedTenant.subdomain}.ligstream.com
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    This will delete {selectedTenant.userCount} users and {selectedTenant.streamCount} streams.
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
              Delete Tenant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
