import { useLocation } from "wouter";
import { useState } from "react";
import SignUpPage from "@/components/SignUpPage";
import { api } from "@/lib/api";
import { AuthManager } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export default function SignUp() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSignUp = async (username: string, email: string, password: string, fullName?: string) => {
    setIsLoading(true);
    
    try {
      // Call backend register API
      const user = await api.register({
        email,
        username,
        password,
        full_name: fullName,
      });
      
      // Auto-login after registration
      const tokens = await api.login({ email, password });
      
      // Store authentication data
      AuthManager.setAuth(tokens, user);
      
      // Show success message
      toast({
        title: "Registration successful",
        description: `Welcome to LinkVision, ${user.username}!`,
      });
      
      // Redirect based on user role
      if (user.role === 'super_admin') {
        setLocation("/admin/tenants");
      } else if (user.role === 'tenant_admin') {
        setLocation("/manager/users");
      } else {
        setLocation("/dashboard");
      }
    } catch (error) {
      // Show error message
      toast({
        title: "Registration failed",
        description: error instanceof Error ? error.message : "Could not create account",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return <SignUpPage onSignUp={handleSignUp} tenantName="LinkVision" isLoading={isLoading} />;
}
