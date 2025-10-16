import { useLocation } from "wouter";
import { Building2, LogOut, Moon, Sun, Users, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { AuthManager } from "@/lib/auth";

interface GlobalManagerLayoutProps {
  children: React.ReactNode;
}

export default function GlobalManagerLayout({ children }: GlobalManagerLayoutProps) {
  const [location, setLocation] = useLocation();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  const navItems = [
    { title: "Streams", path: "/manager/streams", icon: Building2 },
    { title: "Users", path: "/manager/users", icon: Users },
    { title: "Invite Users", path: "/manager/invite", icon: UserPlus },
  ];

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 border-r bg-background flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-semibold">tenant manager</h1>
              <p className="text-xs text-muted-foreground">Acme Corporation</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <button
                key={item.path}
                onClick={() => setLocation(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{item.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t space-y-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsDark(!isDark)}
            className="w-full justify-start"
          >
            {isDark ? <Sun className="w-4 h-4 mr-2" /> : <Moon className="w-4 h-4 mr-2" />}
            {isDark ? "Light" : "Dark"} Mode
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              console.log("🚪 Logging out...");
              AuthManager.clearAuth();
              console.log("✅ Auth cleared, redirecting to login");
              setLocation("/");
            }}
            className="w-full justify-start"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
