import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, CreditCard, Settings, TrendingUp, Activity } from "lucide-react";
import { useState, useEffect } from "react";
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
import { useLocation } from "wouter";

interface TenantDetail {
  id: string;
  name: string;
  email: string;
  status: "active" | "inactive" | "suspended";
  subscriptionType: string;
  createdAt: string;
  lastLogin?: string;
  totalOrders: number;
  monthlyRevenue: number;
  stats: {
    totalCustomers: number;
    activeStreams: number;
    totalRevenue: number;
    conversionRate: number;
  };
}

export default function AdminTenantDetail() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [tenantId, setTenantId] = useState<string>('');

  // Get tenant ID from URL
  useEffect(() => {
    const path = window.location.pathname;
    const parts = path.split('/');
    if (parts.length >= 3 && parts[1] === 'admin' && parts[2] === 'tenants') {
      setTenantId(parts[3] || '');
    }
  }, []);

  // Redirect ak nie je super admin
  useEffect(() => {
    if (!user?.role || user.role !== 'super_admin') {
      setLocation('/');
      return;
    }
  }, [user, setLocation]);

  // Načítať detail tenanta
  const { data: tenant, isLoading } = useQuery<TenantDetail>({
    queryKey: ['/api/admin/tenants', tenantId],
    enabled: !!tenantId,
    retry: false,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default" className="bg-green-100 text-green-800">Aktívny</Badge>;
      case "inactive":
        return <Badge variant="secondary">Neaktívny</Badge>;
      case "suspended":
        return <Badge variant="destructive">Pozastavený</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (!isAuthenticated || user?.role !== 'super_admin') {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-muted-foreground">Nemáte oprávnenie na prístup k tejto stránke.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p>Načítavam detail tenanta...</p>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Tenant nebol nájdený.</p>
          <Button onClick={() => setLocation('/admin/tenants')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Späť na zoznam
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-background">
        <Sidebar className="w-64 border-r">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>NEXUS Admin</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setLocation('/')}>
                      <ArrowLeft className="h-4 w-4" />
                      <span>Späť na Dashboard</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setLocation('/admin/tenants')}>
                      <Users className="h-4 w-4" />
                      <span>Všetci Tenanti</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton 
                      onClick={() => setLocation(`/admin/tenants/${tenantId}`)}
                      className="bg-sidebar-accent text-sidebar-accent-foreground"
                    >
                      <Settings className="h-4 w-4" />
                      <span>Detail Tenanta</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setLocation('/admin/facebook')}>
                      <Settings className="h-4 w-4" />
                      <span>Facebook API</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="bg-background border-b p-4 flex items-center gap-4">
            <SidebarTrigger />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation('/admin/tenants')}
              data-testid="button-back-to-tenants"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Späť na tenantov
            </Button>
            <h1 className="text-lg font-semibold">Detail Tenanta: {tenant.name}</h1>
          </header>
          
          <main className="flex-1 overflow-y-auto p-6">
            <div className="space-y-6">
              {/* Základné informácie */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-2xl">{tenant.name}</CardTitle>
                      <CardDescription>{tenant.email}</CardDescription>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(tenant.status)}
                      <Badge variant="outline">{tenant.subscriptionType}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Registrovaný</p>
                      <p className="font-medium" data-testid="text-created-date">
                        {new Date(tenant.createdAt).toLocaleDateString('sk-SK')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Posledné prihlásenie</p>
                      <p className="font-medium" data-testid="text-last-login">
                        {tenant.lastLogin 
                          ? new Date(tenant.lastLogin).toLocaleDateString('sk-SK')
                          : 'Nikdy'
                        }
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Celkové objednávky</p>
                      <p className="font-medium" data-testid="text-total-orders">
                        {tenant.totalOrders}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Mesačný príjem</p>
                      <p className="font-medium" data-testid="text-monthly-revenue">
                        €{tenant.monthlyRevenue}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Štatistiky */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Zákazníci</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-stat-customers">
                      {tenant.stats?.totalCustomers || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Celkovo registrovaných
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Aktívne Streamy</CardTitle>
                    <Activity className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-stat-streams">
                      {tenant.stats?.activeStreams || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Live v tejto chvíli
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Celkový Príjem</CardTitle>
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-stat-revenue">
                      €{tenant.stats?.totalRevenue?.toLocaleString() || '0'}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Všetky objednávky
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Konverzia</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-stat-conversion">
                      {tenant.stats?.conversionRate || 0}%
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Úspešnosť predaja
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Akcie */}
              <Card>
                <CardHeader>
                  <CardTitle>Správa Tenanta</CardTitle>
                  <CardDescription>
                    Dostupné akcie pre tohoto tenanta
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex space-x-4">
                    <Button variant="outline" data-testid="button-reset-password">
                      Resetovať heslo
                    </Button>
                    <Button variant="outline" data-testid="button-view-activity">
                      Zobraziť aktivitu
                    </Button>
                    <Button variant="outline" data-testid="button-export-data">
                      Exportovať dáta
                    </Button>
                    {tenant.status === 'active' ? (
                      <Button variant="destructive" data-testid="button-suspend">
                        Pozastaviť účet
                      </Button>
                    ) : (
                      <Button variant="default" data-testid="button-activate">
                        Aktivovať účet
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}