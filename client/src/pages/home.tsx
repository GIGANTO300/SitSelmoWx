import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarMenu, 
  SidebarMenuItem, 
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { 
  BarChart3, 
  ShoppingBag, 
  ShoppingCart, 
  Users, 
  Video, 
  MessageSquare, 
  Settings,
  LogOut,
  Building,
  Crown,
  Facebook
} from "lucide-react";
import Dashboard from "@/pages/dashboard";
import Products from "@/pages/products";
import Orders from "@/pages/orders";
import Customers from "@/pages/customers";
import LiveStreams from "@/pages/live-streams";
import Messages from "@/pages/messages";
import SettingsPage from "@/pages/settings";
import TenantManagement from "@/components/tenant-management";
import FacebookApiSettings from "@/pages/facebook-api-settings";

const navigation = [
  { name: "Dashboard", path: "/", icon: BarChart3, component: Dashboard },
  { name: "Products", path: "/products", icon: ShoppingBag, component: Products },
  { name: "Orders", path: "/orders", icon: ShoppingCart, component: Orders },
  { name: "Customers", path: "/customers", icon: Users, component: Customers },
  { name: "Live Streams", path: "/live-streams", icon: Video, component: LiveStreams },
  { name: "Messages", path: "/messages", icon: MessageSquare, component: Messages },
  { name: "Settings", path: "/settings", icon: Settings, component: SettingsPage },
];

const superAdminNavigation = [
  { name: "Tenants", path: "/admin/tenants", icon: Building, component: TenantManagement },
  { name: "Facebook API", path: "/admin/facebook", icon: Facebook, component: FacebookApiSettings },
];

export default function Home() {
  const { user, isSuperAdmin } = useAuth();
  const [location] = useLocation();
  
  // Find current component
  const currentNav = navigation.find(nav => nav.path === location);
  const currentSuperAdminNav = superAdminNavigation.find(nav => nav.path === location);
  const CurrentComponent = currentNav?.component || currentSuperAdminNav?.component || Dashboard;

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full">
        <Sidebar className="border-r">
          <SidebarContent>
            <div className="flex items-center gap-2 px-4 py-6">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">N</span>
                </div>
                <div>
                  <h2 className="font-semibold text-lg">NEXUS</h2>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    {isSuperAdmin ? (
                      <>
                        <Crown className="w-3 h-3" />
                        <span>Super Admin</span>
                      </>
                    ) : (
                      <>
                        <Building className="w-3 h-3" />
                        <span>Tenant Admin</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <SidebarGroup>
              <SidebarGroupLabel>Main</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigation.map((item) => (
                    <SidebarMenuItem key={item.name}>
                      <SidebarMenuButton 
                        asChild
                        isActive={location === item.path}
                      >
                        <a href={item.path} data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}>
                          <item.icon className="w-4 h-4" />
                          <span>{item.name}</span>
                        </a>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {isSuperAdmin && (
              <SidebarGroup>
                <SidebarGroupLabel>Super Admin</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {superAdminNavigation.map((item) => (
                      <SidebarMenuItem key={item.name}>
                        <SidebarMenuButton 
                          asChild
                          isActive={location === item.path}
                        >
                          <a href={item.path} data-testid={`nav-admin-${item.name.toLowerCase()}`}>
                            <item.icon className="w-4 h-4" />
                            <span>{item.name}</span>
                          </a>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            <div className="mt-auto p-4 border-t">
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">
                  Signed in as
                </div>
                <div className="font-medium">
                  {user?.email || 'User'}
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleLogout}
                  className="w-full"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            </div>
          </SidebarContent>
        </Sidebar>

        <div className="flex-1 flex flex-col">
          <header className="border-b px-6 py-3">
            <div className="flex items-center justify-between">
              <SidebarTrigger />
              <div className="flex items-center gap-2">
                {user?.firstName && (
                  <span className="text-sm text-muted-foreground">
                    Welcome back, {user.firstName}
                  </span>
                )}
                <Badge variant={isSuperAdmin ? "default" : "secondary"}>
                  {isSuperAdmin ? "Super Admin" : "Tenant Admin"}
                </Badge>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6 overflow-auto">
            <CurrentComponent />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}