import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react"; 

interface LoginPageProps {
  onLogin?: (email: string, password: string) => void;
  isLoading?: boolean;
}

export default function LoginPage({ onLogin, isLoading }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(""); 

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin?.(email, password);
  };

  const logoSrc = "LinkVisionLogo trans_bg.png";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-500 p-4">
      <div className="w-full max-w-md">
        <Card className="bg-black border-gray-800">
          <CardHeader>
            <div className="text-center mb-4">
              <div className="inline-flex items-center justify-center mb-3 md:mb-4">
                <img src={logoSrc} alt="Logo" className="h-12 w-auto md:h-16" />
              </div>  
            </div>
            <CardTitle className="text-white">Welcome back</CardTitle>
            <CardDescription className="text-gray-400">Enter your credentials to continue</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  data-testid="input-email"
                  className="bg-gray-600 text-white border-gray-500 placeholder:text-gray-400"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  data-testid="input-password"
                  className="bg-gray-600 text-white border-gray-500 placeholder:text-gray-400"
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading} data-testid="button-login">
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* <p className="text-center text-sm text-muted-foreground mt-4">
          Don't have an account?{" "}
          <Link href="/signup" className="text-primary hover:underline" data-testid="link-signup">
            Sign up
          </Link>
        </p> */}
      </div>
    </div>
  );
}
