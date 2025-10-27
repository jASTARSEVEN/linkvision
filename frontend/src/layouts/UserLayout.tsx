import { useLocation } from "wouter";
import { Video, LogOut, Moon, Sun, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { AuthManager } from "@/lib/auth";
import { useIsMobile } from "@/hooks/use-mobile";

interface UserLayoutProps {
  children: React.ReactNode;
}

export default function UserLayout({ children }: UserLayoutProps) {
  const [, setLocation] = useLocation();
  const [isDark, setIsDark] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background sticky top-0 z-50">
        <div className="flex items-center justify-between p-3 md:p-4">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="w-7 h-7 md:w-8 md:h-8 bg-primary rounded-lg flex items-center justify-center">
              <Video className="w-4 h-4 md:w-5 md:h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-semibold text-sm md:text-base">LIGStream</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Acme Corporation</p>
            </div>
          </div>

          <div className="flex items-center gap-1 md:gap-2">
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 md:h-10 md:w-10"
              onClick={() => setIsDark(!isDark)}
              data-testid="button-theme-toggle"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 md:h-10 md:w-10"
              onClick={() => setLocation("/settings")}
              data-testid="button-settings"
            >
              <Settings className="w-4 h-4" />
            </Button>

            {!isMobile && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  console.log("🚪 Logging out...");
                  AuthManager.clearAuth();
                  console.log("✅ Auth cleared, redirecting to login");
                  setLocation("/");
                }}
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            )}
            {isMobile && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => {
                  console.log("🚪 Logging out...");
                  AuthManager.clearAuth();
                  console.log("✅ Auth cleared, redirecting to login");
                  setLocation("/");
                }}
                data-testid="button-logout-mobile"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
