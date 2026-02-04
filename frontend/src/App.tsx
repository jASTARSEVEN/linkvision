import { Switch, Route } from "wouter"; 
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
// import SignUp from "@/pages/signup";
import Dashboard from "@/pages/dashboard"; 
import AdminTenants from "@/pages/admin-tenants";
import AdminUsers from "@/pages/admin-users";
import AdminSettings from "@/pages/admin-settings"; 
import MFASetupPage from "@/pages/mfa-setup";
import MFAVerify from "@/pages/mfa-verify";
import UserSettings from "@/pages/user-settings";
import GlobalManagerUsers from "@/pages/manager-users";
// import GlobalManagerInvite from "@/pages/manager-invite";
import GlobalManagerStreams from "@/pages/manager-streams";
import GoLivePage from "@/pages/go-live";
import StreamViewPage from "@/pages/stream-view";
import VideoStreamsPage from "@/pages/video-streams";

import PageLayout from "@/layouts/PageLayout"; 
import UserLayout from "@/layouts/UserLayout"; 
import ProtectedRoute from "@/components/ProtectedRoute";
import GuestRoute from "@/components/GuestRoute";
import ImpersonationBanner from "@/components/ImpersonationBanner";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { AuthManager } from "@/lib/auth";
import { api } from "@/lib/api";
import type { UserResponse } from "@/lib/api";

function Router() { 
  const { isImpersonating, stopImpersonation, user } = useAuth();

  // Handle impersonation URL parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const impersonationToken = urlParams.get('impersonation_token');
    const originalUserParam = urlParams.get('original_user');

    if (impersonationToken && originalUserParam) {
      const handleImpersonationLogin = async () => {
        try {
          const originalUserData: UserResponse = JSON.parse(decodeURIComponent(originalUserParam));
          
          // Login with impersonation token first to get the impersonated user
          const tokenResponse = await api.loginWithImpersonationToken(impersonationToken);
          
          // Get impersonated user info
          const impersonatedUser = await api.getCurrentUser();
          
          // Store impersonation data with all required parameters
          AuthManager.startImpersonation(impersonationToken, originalUserData, impersonatedUser);
          
          // Store the tokens
          AuthManager.setAuthTokens(tokenResponse.access_token, tokenResponse.refresh_token, impersonatedUser);
          
          // Clear URL parameters
          const newUrl = window.location.origin + window.location.pathname; 
          window.history.replaceState({}, document.title, newUrl);
          
          // Refresh the page to apply impersonation
          window.location.reload();
        } catch (error) {
          console.error('Failed to handle impersonation login:', error);
          // Clear URL parameters on error
          const newUrl = window.location.origin + window.location.pathname;
          window.history.replaceState({}, document.title, newUrl);
        }
      };

      handleImpersonationLogin();
    }
  }, []);

  return (
    <>
      {isImpersonating && user && (
        <ImpersonationBanner
          impersonatedUser={{
            id: user.id.toString(),
            name: user.full_name || user.username,
            email: user.email
          }}
          onStopImpersonation={stopImpersonation}
        />
      )}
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
      <Route path="/mfa-verify">
        <GuestRoute> 
          <MFAVerify /> 
        </GuestRoute>
      </Route>
      
      {/* Admin Routes - Protected */}
      <Route path="/admin/tenants">
        <ProtectedRoute requireAdmin>
          <PageLayout>
            <AdminTenants />
          </PageLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute requireAdmin>
          <PageLayout>
            <AdminUsers />
          </PageLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/admin/streams">
        <ProtectedRoute requireAdmin>
          <PageLayout>
            <GlobalManagerStreams />
          </PageLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/admin/settings">
        <ProtectedRoute requireAdmin>
          <PageLayout>
            <AdminSettings />
          </PageLayout>
        </ProtectedRoute>
      </Route>

      {/* Vidoe Contributor Routes - Protected */} 
      <Route path="/video/streams/:streamId/:encodedWhipUrl">
        <ProtectedRoute>
          <PageLayout>
            <StreamViewPage />
          </PageLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/video/streams/:encodedWhipUrl">
        <ProtectedRoute>
          <PageLayout>
            <StreamViewPage />
          </PageLayout>
        </ProtectedRoute>
      </Route>  
      <Route path="/video/streams">
        <ProtectedRoute>
          <PageLayout>
            <VideoStreamsPage />
          </PageLayout>
        </ProtectedRoute>
      </Route> 
      <Route path="/video/go-live">
        <ProtectedRoute>
          <PageLayout>
            <GoLivePage />
          </PageLayout>
        </ProtectedRoute>
      </Route> 
      {/* <Route path="/admin/settings">
        <ProtectedRoute requireAdmin>
          <PageLayout>
            <AdminSettings />
          </PageLayout>
        </ProtectedRoute>
      </Route> */}
      
      {/* tenant manager Routes - Protected */}
      <Route path="/manager/streams">
        <ProtectedRoute excludeVideoContributor>
          <PageLayout>
            <GlobalManagerStreams />
          </PageLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/manager/users">
        <ProtectedRoute excludeVideoContributor>
          <PageLayout>
            <GlobalManagerUsers />
          </PageLayout>
        </ProtectedRoute>
      </Route>
      {/* <Route path="/manager/invite">
        <ProtectedRoute>
          <PageLayout>
            <GlobalManagerInvite />
          </PageLayout>
        </ProtectedRoute>
      </Route> */}

      {/* User Routes - Protected */}
      <Route path="/dashboard">
        <ProtectedRoute excludeVideoContributor>
          <UserLayout>
            <Dashboard />
          </UserLayout>
        </ProtectedRoute>
      </Route> 
      <Route path="/settings">
        <ProtectedRoute excludeVideoContributor>
          <UserLayout>
            <UserSettings />
          </UserLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/mfa-setup">
        <ProtectedRoute excludeVideoContributor>
          <UserLayout>
            <MFASetupPage />
          </UserLayout>
        </ProtectedRoute>
      </Route>
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
    </>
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
