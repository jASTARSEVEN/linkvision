import { useLocation } from "wouter";
import { useState } from "react";
import LoginPage from "@/components/LoginPage";
import { api } from "@/lib/api";
import { AuthManager } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (email: string, password: string) => {
    setIsLoading(true);
    
    try {
      console.log('🔐 Step 1: Logging in...');
      // Step 1: Call backend login API to get tokens
      const tokens = await api.login({ email, password });
      console.log('✅ Login successful, got tokens');
      
      // Step 2: Store tokens in localStorage immediately
      localStorage.setItem('ligstream_access_token', tokens.access_token);
      localStorage.setItem('ligstream_refresh_token', tokens.refresh_token);
      console.log('✅ Tokens stored in localStorage');
      
      // Step 3: Get full user data using the access token
      console.log('👤 Step 2: Fetching user data...');
      const user = await api.getCurrentUser();
      console.log('✅ User data retrieved:', user);
      
      // Step 4: Store complete user info
      AuthManager.setAuth(tokens, user);
      console.log('✅ Complete auth data stored');
      
      // Step 5: Show success message
      toast({
        title: "Login successful",
        description: `Welcome back, ${user.username}!`,
      });
      
      // Step 6: Redirect based on user role
      if (user.role === 'super_admin') {
        console.log('🔀 Redirecting to admin panel...');
        setLocation("/admin/tenants");
      } else if (user.role === 'tenant_admin') {
      setLocation("/manager/users");      
      } else {
        console.log('🔀 Redirecting to dashboard...');
        setLocation("/dashboard");
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      setLocation("/");
      // Clear any partial auth data on error
      AuthManager.clearAuth();
      
      // Show error message
      toast({
        title: "Login failed",
        description: error instanceof Error ? error.message : "Invalid credentials",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return <LoginPage onLogin={handleLogin} tenantName="LIGStream" isLoading={isLoading} />;
}
