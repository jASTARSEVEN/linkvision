import { useLocation } from "wouter";
import SignUpPage from "@/components/SignUpPage";

export default function SignUp() {
  const [, setLocation] = useLocation();

  const handleSignUp = (username: string, email: string, password: string) => {
    console.log("Sign up:", { username, email, password });
    // todo: remove mock functionality - implement real authentication
    // Simulate sign up - redirect to user dashboard or admin
    if (username.toLowerCase().includes("admin")) {
      setLocation("/admin/tenants");
    } else {
      setLocation("/dashboard");
    }
  };

  return <SignUpPage onSignUp={handleSignUp} tenantName="LIGStream" />;
}
