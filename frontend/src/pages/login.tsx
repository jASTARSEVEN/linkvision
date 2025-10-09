import { useLocation } from "wouter";
import LoginPage from "@/components/LoginPage";

export default function Login() {
  const [, setLocation] = useLocation();

  const handleLogin = (username: string, password: string) => {
    console.log("Login:", { username, password });
    // todo: remove mock functionality - implement real authentication
    // Simulate login - redirect to user dashboard or admin
    if (username.toLowerCase().includes("admin")) {
      setLocation("/admin/tenants");
    } else {
      setLocation("/dashboard");
    }
  };

  return <LoginPage onLogin={handleLogin} tenantName="LIGStream" />;
}
