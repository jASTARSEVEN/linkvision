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
import GlobalManagerStreams from "@/pages/manager-streams";
import AdminLayout from "@/layouts/AdminLayout";
import UserLayout from "@/layouts/UserLayout";
import GlobalManagerLayout from "@/layouts/GlobalManagerLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import GuestRoute from "@/components/GuestRoute";

function Router() { 
  return (
    <Switch>
      {/* Guest Routes - Redirect to dashboard if already logged in */}
      <Route path="/">
        <GuestRoute>
          <Login />
        </GuestRoute>
      </Route>
      {/* <Route path="/signup">
        <GuestRoute>
          <SignUp />
        </GuestRoute>
      </Route> */}
      <Route path="/mfa-verify" component={MFAVerify} />
      
      {/* Admin Routes - Protected */}
      <Route path="/admin/tenants">
        <ProtectedRoute requireAdmin>
          <AdminLayout>
            <AdminTenants />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute requireAdmin>
          <AdminLayout>
            <AdminUsers />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/streams">
        <ProtectedRoute requireAdmin>
          <AdminLayout>
            <StreamConfig />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      
      {/* Global Manager Routes - Protected */}
      <Route path="/manager/streams">
        <ProtectedRoute>
          <GlobalManagerLayout>
            <GlobalManagerStreams />
          </GlobalManagerLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/manager/users">
        <ProtectedRoute>
          <GlobalManagerLayout>
            <GlobalManagerUsers />
          </GlobalManagerLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/manager/invite">
        <ProtectedRoute>
          <GlobalManagerLayout>
            <GlobalManagerInvite />
          </GlobalManagerLayout>
        </ProtectedRoute>
      </Route>

      {/* User Routes - Protected */}
      <Route path="/dashboard">
        <ProtectedRoute>
          <UserLayout>
            <Dashboard />
          </UserLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/viewer">
        <ProtectedRoute>
          <UserLayout>
            <Viewer />
          </UserLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute>
          <UserLayout>
            <UserSettings />
          </UserLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/mfa-setup">
        <ProtectedRoute>
          <UserLayout>
            <MFASetupPage />
          </UserLayout>
        </ProtectedRoute>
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
