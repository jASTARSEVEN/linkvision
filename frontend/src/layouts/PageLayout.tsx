import { useLocation } from "wouter";
import { 
  Building2, 
  LogOut, 
  Moon, 
  Sun, 
  Users, 
  UserPlus, 
  Video,
  Shield 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useState, useEffect } from "react";
import { AuthManager } from "@/lib/auth";

interface PageLayoutProps {
  children: React.ReactNode;
}

export default function PageLayout({ children }: PageLayoutProps) {
  const [location, setLocation] = useLocation();
  const [isDark, setIsDark] = useState(false);
  const user = AuthManager.getUser();
  const userRole = user?.role || "user";

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  const handleLogout = () => {
    console.log("🚪 Logging out...");
    AuthManager.clearAuth();
    console.log("✅ Auth cleared, redirecting to login");
    setLocation("/");
  };

  // Get user initials for avatar
  const getUserInitials = () => {
    if (!user?.username) return "U";
    return user.username
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Navigation items based on role
  const getNavItems = () => {
    if (userRole === "super_admin") {
      return [
        { title: "Tenants", path: "/admin/tenants", icon: Building2 },
        { title: "Streams", path: "/admin/streams", icon: Video },
        { title: "Users", path: "/admin/users", icon: Users },
      ];
    } else if (userRole === "tenant_admin") {
      return [
        { title: "Streams", path: "/manager/streams", icon: Video },
        { title: "Users", path: "/manager/users", icon: Users },
        { title: "Invite Users", path: "/manager/invite", icon: UserPlus },
      ];
    }
    // Default fallback
    return [];
  };

  const navItems = getNavItems();

  // Get sidebar title and icon based on role
  const getSidebarHeader = () => {
    if (userRole === "super_admin") {
      return {
        icon: Shield,
        title: "Admin Portal",
        subtitle: user?.full_name || user?.username || "Super Admin"
      };
    } else if (userRole === "tenant_admin") {
      return {
        icon: Building2,
        title: "Manager Portal",
        subtitle: user?.full_name || user?.username || "Manager"
      };
    }
    return {
      icon: Building2,
      title: "Portal",
      subtitle: user?.full_name || user?.username || "User"
    };
  };

  const sidebarHeader = getSidebarHeader();
  const HeaderIcon = sidebarHeader.icon;

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-background flex flex-col">
        {/* Sidebar Header */}
        <div className="p-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <HeaderIcon className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-semibold text-sm">{sidebarHeader.title}</h1>
              <p className="text-xs text-muted-foreground">{sidebarHeader.subtitle}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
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
                data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{item.title}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t space-y-3">
          {/* User Info */}
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar className="w-8 h-8">
              <AvatarFallback>{getUserInitials()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {user?.full_name || user?.username || "User"}
              </p>
              <p className="text-xs text-muted-foreground capitalize">
                {userRole === "super_admin" ? "Super Admin" : userRole === "tenant_admin" ? "Manager" : userRole}
              </p>
            </div>
          </div>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsDark(!isDark)}
            className="w-full justify-start"
            data-testid="button-theme-toggle"
          >
            {isDark ? (
              <Sun className="w-4 h-4 mr-2" />
            ) : (
              <Moon className="w-4 h-4 mr-2" />
            )}
            {isDark ? "Light" : "Dark"} Mode
          </Button>

          {/* Logout */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
