import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import SignUp from "@/pages/signup";
import Dashboard from "@/pages/dashboard";
import AdminTenants from "@/pages/admin-tenants";
import AdminUsers from "@/pages/admin-users";
import StreamConfig from "@/pages/stream-config";
import Viewer from "@/pages/viewer";
import MFASetupPage from "@/pages/mfa-setup";
import AdminLayout from "@/layouts/AdminLayout";
import UserLayout from "@/layouts/UserLayout";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/signup" component={SignUp} />
      
      {/* Admin Routes */}
      <Route path="/admin/tenants">
        <AdminLayout>
          <AdminTenants />
        </AdminLayout>
      </Route>
      <Route path="/admin/users">
        <AdminLayout>
          <AdminUsers />
        </AdminLayout>
      </Route>
      <Route path="/admin/streams">
        <AdminLayout>
          <StreamConfig />
        </AdminLayout>
      </Route>
      
      {/* User Routes */}
      <Route path="/dashboard">
        <UserLayout>
          <Dashboard />
        </UserLayout>
      </Route>
      <Route path="/viewer">
        <UserLayout>
          <Viewer />
        </UserLayout>
      </Route>
      <Route path="/mfa-setup">
        <UserLayout>
          <MFASetupPage />
        </UserLayout>
      </Route>
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
