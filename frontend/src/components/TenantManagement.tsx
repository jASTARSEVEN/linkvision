import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, Plus, Search, Edit, Trash2, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import GlobalManagerAssignment from "./GlobalManagerAssignment";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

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
        <Button data-testid="button-add-tenant" onClick={() => console.log("Add tenant")}>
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
                        onClick={() => console.log("Edit tenant", tenant.id)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => console.log("Delete tenant", tenant.id)}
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
    </div>
  );
}
