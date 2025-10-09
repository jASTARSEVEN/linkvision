import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, Plus, Search, Edit, Trash2, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  status: "active" | "suspended";
  userCount: number;
  streamCount: number;
}

export default function TenantManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  
  // todo: remove mock functionality
  const mockTenants: Tenant[] = [
    { id: "1", name: "Acme Corporation", subdomain: "acme", status: "active", userCount: 24, streamCount: 12 },
    { id: "2", name: "TechStart Inc", subdomain: "techstart", status: "active", userCount: 8, streamCount: 5 },
    { id: "3", name: "Global Media", subdomain: "globalmedia", status: "suspended", userCount: 45, streamCount: 28 },
  ];

  const filteredTenants = mockTenants.filter(tenant =>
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
              <div
                key={tenant.id}
                className="flex items-center gap-4 p-4 rounded-lg border hover-elevate"
                data-testid={`tenant-item-${tenant.id}`}
              >
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{tenant.name}</h3>
                    <Badge variant={tenant.status === "active" ? "default" : "secondary"}>
                      {tenant.status}
                    </Badge>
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
                    data-testid={`button-view-${tenant.id}`}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => console.log("Edit tenant", tenant.id)}
                    data-testid={`button-edit-${tenant.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => console.log("Delete tenant", tenant.id)}
                    data-testid={`button-delete-${tenant.id}`}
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
