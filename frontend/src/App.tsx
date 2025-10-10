import { Switch, Route } from "wouter"; 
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
import MFAVerify from "@/pages/mfa-verify";
import UserSettings from "@/pages/user-settings";
import GlobalManagerUsers from "@/pages/manager-users";
import GlobalManagerInvite from "@/pages/manager-invite";
import AdminLayout from "@/layouts/AdminLayout";
import UserLayout from "@/layouts/UserLayout";
import GlobalManagerLayout from "@/layouts/GlobalManagerLayout";

function Router() { 
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/signup" component={SignUp} />
      <Route path="/mfa-verify" component={MFAVerify} />
      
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
      
      {/* Global Manager Routes */}
      <Route path="/manager/users">
        <GlobalManagerLayout>
          <GlobalManagerUsers />
        </GlobalManagerLayout>
      </Route>
      <Route path="/manager/invite">
        <GlobalManagerLayout>
          <GlobalManagerInvite />
        </GlobalManagerLayout>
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
      <Route path="/settings">
        <UserLayout>
          <UserSettings />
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
    <TooltipProvider>
      <Toaster />
      <Router />
    </TooltipProvider> 
  );
}

export default App;
