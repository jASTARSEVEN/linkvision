import { SidebarProvider } from "@/components/ui/sidebar"
import AdminSidebar from '../AdminSidebar'

export default function AdminSidebarExample() {
  const style = {
    "--sidebar-width": "16rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-[600px] w-full">
        <AdminSidebar
          userRole="admin"
          currentPath="/admin/tenants"
          onNavigate={(path) => console.log('Navigate to:', path)}
          onLogout={() => console.log('Logout')}
        />
        <div className="flex-1 p-8 bg-background">
          <p className="text-muted-foreground">Main content area</p>
        </div>
      </div>
    </SidebarProvider>
  )
}
