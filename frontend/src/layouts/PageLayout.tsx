import { useLocation } from "wouter";
import { 
  Building2, 
  LogOut, 
  Moon, 
  Sun, 
  Users, 
  Video,
  Shield,
  Menu,
  Settings,
  Radio
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useState, useEffect } from "react";
import { AuthManager } from "@/lib/auth";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/hooks/useAuth";  

interface PageLayoutProps {
  children: React.ReactNode;
}

export default function PageLayout({ children }: PageLayoutProps) {
  const [location, setLocation] = useLocation();
  const [isDark, setIsDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isMobile = useIsMobile();
  const { user } = useAuth();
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
        { title: "Settings", path: "/admin/settings", icon: Settings },
      ];
    } else if(userRole === "video_contributor") {
      return [
        { title: "Streams", path: "/video/streams", icon: Video },
        { title: "Go Live", path: "/video/go-live", icon: Radio },
      ];
    } else if (userRole === "tenant_admin") {
      return [
        { title: "Streams", path: "/manager/streams", icon: Video },
        { title: "Users", path: "/manager/users", icon: Users }, 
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

  // Sidebar content component to avoid duplication
  const SidebarContent = () => (
    <>
      {/* Sidebar Header */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <img src="/HeaderIcon.png" alt="Logo" className="w-5 h-5" />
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
              onClick={() => {
                setLocation(item.path);
                if (isMobile) setSidebarOpen(false);
              }}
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
              {userRole === "super_admin" ? "Super Admin" : userRole === "tenant_admin" ? "Manager" : userRole === "video_contributor" ? "Video Contributor" : "User"}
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
    </>
  );

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 border-r bg-background flex-col h-screen overflow-y-auto">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <div className="flex flex-col h-full">
            <SidebarContent />
          </div>
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {/* Mobile Header */}
        {isMobile && (
          <div className="sticky top-0 z-50 bg-background border-b px-4 py-3 flex items-center justify-between md:hidden">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <img src="/HeaderIcon.png" alt="Logo" className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-semibold text-sm">{sidebarHeader.title}</h1>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
