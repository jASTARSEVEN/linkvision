import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, Plus, Search, Edit, Trash2, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import GlobalManagerAssignment from "./GlobalManagerAssignment";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Manager {
  id: number;
  username: string;
  full_name: string | null;
  email: string;
}

interface Tenant {
  id: number;
  name: string;
  status: "active" | "suspended";
  user_count: number;
  stream_count: number;
  globalManagers?: Manager[];
}

export default function TenantManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedTenant, setExpandedTenant] = useState<number | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  
  // Form state for new tenant
  const [newTenant, setNewTenant] = useState({
    name: "",
    status: "active" as "active" | "suspended",
  });

  // Form state for editing tenant
  const [editTenant, setEditTenant] = useState({
    name: "",
    status: "active" as "active" | "suspended",
  });
  
  // Load tenants on mount
  useEffect(() => {
    loadTenants();
  }, []);

  const loadTenants = async () => {
    try {
      setIsLoading(true);
      const data = await api.getTenants();
      // Load managers for each tenant
      const tenantsWithManagers = await Promise.all(
        data.map(async (tenant) => {
          try {
            const managers = await api.getTenantManagers(tenant.id); 
            const tmp = managers.map((manager) => {
              return {id: manager.id, username: manager.username, full_name: manager.full_name, email: manager.email};
            }); 
            console.log("@tenant", tenant.id, tmp);
            return { ...tenant, globalManagers: tmp };
          } catch (error) {
            // If error loading managers, just return tenant without managers
            return { ...tenant, globalManagers: [] };
          }
        })
      );
      setTenants(tenantsWithManagers);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load tenants",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadTenantManagers = async (tenantId: number) => {
    try {
      const managers = await api.getTenantManagers(tenantId);
      setTenants(prevTenants =>
        prevTenants.map(tenant => {
          if (tenant.id === tenantId) {
            return { ...tenant, globalManagers: managers };
          }
          return tenant;
        })
      );
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load managers",
        variant: "destructive",
      });
    }
  };

  const handleAddTenant = async () => {
    if (!newTenant.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSaving(true);
      const createdTenant = await api.createTenant({
        name: newTenant.name,
        status: newTenant.status,
      });
      
      setTenants([...tenants, createdTenant]);
      
      toast({
        title: "Success",
        description: "Tenant created successfully",
      });
      
      // Reset form and close dialog
      setNewTenant({
        name: "",
        status: "active",
      });
      setIsAddDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create tenant",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelAddDialog = () => {
    // Reset form and close dialog
    setNewTenant({
      name: "",
      status: "active",
    });
    setIsAddDialogOpen(false);
  };

  const handleOpenEditDialog = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setEditTenant({
      name: tenant.name,
      status: tenant.status,
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editTenant.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (!selectedTenant) return;

    try {
      setIsSaving(true);
      const updatedTenant = await api.updateTenant(selectedTenant.id, {
        name: editTenant.name,
        status: editTenant.status,
      });

      setTenants(prevTenants =>
        prevTenants.map(tenant => {
          if (tenant.id === selectedTenant.id) {
            return updatedTenant;
          }
          return tenant;
        })
      );

      toast({
        title: "Success",
        description: "Tenant updated successfully",
      });

      // Reset and close
      setEditTenant({
        name: "",
        status: "active",
      });
      setSelectedTenant(null);
      setIsEditDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update tenant",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditTenant({
      name: "",
      status: "active",
    });
    setSelectedTenant(null);
    setIsEditDialogOpen(false);
  };

  const handleOpenDeleteDialog = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedTenant) return;

    try {
      setIsSaving(true);
      await api.deleteTenant(selectedTenant.id);

      setTenants(prevTenants =>
        prevTenants.filter(tenant => tenant.id !== selectedTenant.id)
      );

      toast({
        title: "Success",
        description: "Tenant deleted successfully",
      });

      setSelectedTenant(null);
      setIsDeleteDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete tenant",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelDelete = () => {
    setSelectedTenant(null);
    setIsDeleteDialogOpen(false);
  };

  const filteredTenants = tenants.filter(tenant =>
    tenant.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Tenant Management</h2>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">Manage customer organizations and access</p>
        </div>
        <Button 
          data-testid="button-add-tenant" 
          onClick={() => setIsAddDialogOpen(true)}
          className="w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Tenant
        </Button>
      </div>

      <Card>
        <CardHeader className="p-4 sm:p-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search tenants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-sm sm:text-base"
                data-testid="input-search-tenants"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredTenants.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Building2 className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="text-lg font-medium">No tenants found</p>
              <p className="text-sm mt-1">
                {searchQuery ? "Try adjusting your search" : "Click 'Add Tenant' to create one"}
              </p>
            </div>
          ) : (
          <div className="space-y-3">
            {filteredTenants.map((tenant) => (
              <Collapsible
                key={tenant.id}
                open={expandedTenant === tenant.id}
                onOpenChange={(open) => setExpandedTenant(open ? tenant.id : null)}
              >
                <div className="rounded-lg border">
                  <div className="flex items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <h3 className="font-semibold truncate text-sm sm:text-base">{tenant.name}</h3>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant={tenant.status === "active" ? "default" : "secondary"} className="text-xs">
                            {tenant.status}
                          </Badge>
                          {tenant.globalManagers && tenant.globalManagers.length > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {tenant.globalManagers.length} {tenant.globalManagers.length === 1 ? 'Manager' : 'Managers'}
                            </Badge>
                          )}
                        </div>
                      </div>
                      {/* Removed subdomain display */}
                    </div>

                    <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                      {/* <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => console.log("View tenant", tenant.id)}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button> */}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 sm:h-10 sm:w-10"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditDialog(tenant);
                        }}
                      >
                        <Edit className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 sm:h-10 sm:w-10"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDeleteDialog(tenant);
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </Button>
                      <CollapsibleTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-8 w-8 sm:h-10 sm:w-10">
                          {expandedTenant === tenant.id ? (
                            <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                    </div>
                  </div>

                  <CollapsibleContent>
                    <div className="border-t p-3 sm:p-4 bg-muted/30">
                      <GlobalManagerAssignment
                        tenantId={tenant.id}
                        tenantName={tenant.name}
                        assignedManagers={tenant.globalManagers}
                        onManagersUpdated={() => loadTenantManagers(tenant.id)}
                      />
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            ))}
          </div>
          )}
        </CardContent>
      </Card>

      {/* Add Tenant Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-1rem)] sm:max-w-[500px] mx-2 sm:mx-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Add New Tenant</DialogTitle>
            <DialogDescription className="text-sm">
              Create a new tenant organization. Fill in the details below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="tenant-name" className="text-sm sm:text-base">
                Tenant Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tenant-name"
                placeholder="e.g., Acme Corporation"
                value={newTenant.name}
                onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}
                className="text-sm sm:text-base"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="tenant-status" className="text-sm sm:text-base">Status</Label>
              <Select
                value={newTenant.status}
                onValueChange={(value: "active" | "suspended") => 
                  setNewTenant({ ...newTenant, status: value })
                }
              >
                <SelectTrigger id="tenant-status" className="text-sm sm:text-base">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={handleCancelAddDialog}
              disabled={isSaving}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddTenant}
              disabled={!newTenant.name.trim() || isSaving}
              className="w-full sm:w-auto"
            >
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Tenant Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-1rem)] sm:max-w-[500px] mx-2 sm:mx-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Edit Tenant</DialogTitle>
            <DialogDescription className="text-sm">
              Update the tenant information below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-tenant-name" className="text-sm sm:text-base">
                Tenant Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-tenant-name"
                placeholder="e.g., Acme Corporation"
                value={editTenant.name}
                onChange={(e) => setEditTenant({ ...editTenant, name: e.target.value })}
                className="text-sm sm:text-base"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="edit-tenant-status" className="text-sm sm:text-base">Status</Label>
              <Select
                value={editTenant.status}
                onValueChange={(value: "active" | "suspended") => 
                  setEditTenant({ ...editTenant, status: value })
                }
              >
                <SelectTrigger id="edit-tenant-status" className="text-sm sm:text-base">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={handleCancelEdit}
              disabled={isSaving}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSaveEdit}
              disabled={!editTenant.name.trim() || isSaving}
              className="w-full sm:w-auto"
            >
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-1rem)] sm:max-w-[425px] mx-2 sm:mx-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Delete Tenant</DialogTitle>
            <DialogDescription className="text-sm">
              Are you sure you want to delete this tenant? This action will delete stream data which is related to this tenant and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          {selectedTenant && (
            <div className="py-4">
                <div className="bg-muted p-3 sm:p-4 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-destructive/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-destructive" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm sm:text-base truncate">{selectedTenant.name}</p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      This will delete all users and streams.
                    </p>
                  </div>
                </div>
            </div>
          )}
          
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={handleCancelDelete}
              disabled={isSaving}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isSaving}
              className="w-full sm:w-auto"
            >
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete Tenant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
