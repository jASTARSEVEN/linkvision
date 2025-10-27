import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { AuthManager } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ImpersonationLogin() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    const handleImpersonationLogin = async () => {
      try {
        // Get impersonation token from URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const impersonationToken = urlParams.get('impersonation_token');

        if (!impersonationToken) {
          throw new Error("No impersonation token found in URL");
        }

        // Login with impersonation token
        const tokenResponse = await api.loginWithImpersonationToken(impersonationToken);
        
        // Get user info
        const user = await api.getCurrentUser();
        
        // Store the tokens
        AuthManager.setAuthTokens(tokenResponse.access_token, tokenResponse.refresh_token, user);
        
        toast({
          title: "Impersonation Login Successful",
          description: `Logged in as ${user.full_name || user.username}`,
        });

        // Redirect to dashboard
        if(user.role === 'tenant_admin') {
          alert("11111")
          setLocation("/manager/users");
        } else {
          setLocation("/dashboard");
        } 
      } catch (error: any) {
        console.error("Impersonation login failed:", error);
        setError(error.message || "Failed to login with impersonation token");
        toast({
          title: "Impersonation Login Failed",
          description: error.message || "Failed to login with impersonation token",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    handleImpersonationLogin();
  }, [setLocation, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center">Impersonation Login</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Logging in with impersonation token...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-destructive">Login Failed</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">{error}</p>
            <button
              onClick={() => window.close()}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              Close Window
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
