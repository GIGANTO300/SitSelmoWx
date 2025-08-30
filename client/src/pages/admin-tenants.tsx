import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Plus, Users, CreditCard, Settings, Trash2, ArrowLeft, LogOut } from "lucide-react";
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

const tenantFormSchema = z.object({
  name: z.string().min(1, "Názov je povinný"),
  email: z.string().email("Neplatný email"),
  status: z.enum(["active", "inactive", "suspended"]),
  subscriptionType: z.string().min(1, "Typ predplatného je povinný"),
});

type TenantFormData = z.infer<typeof tenantFormSchema>;

interface Tenant {
  id: string;
  name: string;
  email: string;
  status: "active" | "inactive" | "suspended";
  subscriptionType: string;
  createdAt: string;
  lastLogin?: string;
  totalOrders: number;
  monthlyRevenue: number;
}

export default function AdminTenants() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [, setLocation] = useLocation();

  // Redirect ak nie je super admin
  useEffect(() => {
    if (!user?.role || user.role !== 'super_admin') {
      setLocation('/');
      return;
    }
  }, [user, setLocation]);

  const form = useForm<TenantFormData>({
    resolver: zodResolver(tenantFormSchema),
    defaultValues: {
      name: "",
      email: "",
      status: "active",
      subscriptionType: "premium",
    },
  });

  // Načítať zoznam tenantov
  const { data: tenants = [], isLoading } = useQuery<Tenant[]>({
    queryKey: ['/api/admin/tenants'],
    retry: false,
  });

  // Vytvoriť nového tenanta
  const createTenantMutation = useMutation({
    mutationFn: async (data: TenantFormData) => {
      return await apiRequest('POST', '/api/admin/tenants', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tenants'] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Úspech",
        description: "Nový tenant bol vytvorený",
      });
    },
    onError: (error) => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa vytvoriť tenanta",
        variant: "destructive",
      });
    },
  });

  // Aktualizovať status tenanta
  const updateStatusMutation = useMutation({
    mutationFn: async ({ tenantId, status }: { tenantId: string, status: string }) => {
      return await apiRequest('PATCH', `/api/admin/tenants/${tenantId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tenants'] });
      toast({
        title: "Úspech",
        description: "Status tenanta bol aktualizovaný",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa aktualizovať status",
        variant: "destructive",
      });
    },
  });

  // Vymazať tenanta
  const deleteTenantMutation = useMutation({
    mutationFn: async (tenantId: string) => {
      return await apiRequest('DELETE', `/api/admin/tenants/${tenantId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tenants'] });
      toast({
        title: "Úspech",
        description: "Tenant bol vymazaný",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa vymazať tenanta",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TenantFormData) => {
    createTenantMutation.mutate(data);
  };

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
                    <SidebarMenuButton 
                      onClick={() => setLocation('/admin/tenants')}
                      className="bg-sidebar-accent text-sidebar-accent-foreground"
                    >
                      <Users className="h-4 w-4" />
                      <span>Správa Tenantov</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setLocation('/admin/facebook')}>
                      <Settings className="h-4 w-4" />
                      <span>Facebook API</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => window.location.href = '/api/logout'}>
                      <LogOut className="h-4 w-4" />
                      <span>Odhlásiť sa</span>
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
            <h1 className="text-lg font-semibold">Admin Panel</h1>
          </header>
          
          <main className="flex-1 overflow-y-auto p-6">
            <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Správa Tenantov</h1>
            <p className="text-muted-foreground">
              Spravujte všetkých zákazníkov vašej SaaS platformy
            </p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-tenant">
                <Plus className="h-4 w-4 mr-2" />
                Nový Tenant
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Vytvoriť nového tenanta</DialogTitle>
                <DialogDescription>
                  Pridajte nového zákazníka do vašej platformy
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Názov organizácie</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Giganto Móda s.r.o." 
                            {...field} 
                            data-testid="input-tenant-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email kontaktu</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="admin@gigantomoda.sk" 
                            type="email" 
                            {...field} 
                            data-testid="input-tenant-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="subscriptionType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Typ predplatného</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-subscription-type">
                              <SelectValue placeholder="Vyberte typ" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="premium">Premium €30/mesiac</SelectItem>
                            <SelectItem value="enterprise">Enterprise (custom)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-tenant-status">
                              <SelectValue placeholder="Vyberte status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Aktívny</SelectItem>
                            <SelectItem value="inactive">Neaktívny</SelectItem>
                            <SelectItem value="suspended">Pozastavený</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                      data-testid="button-cancel-tenant"
                    >
                      Zrušiť
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createTenantMutation.isPending}
                      data-testid="button-save-tenant"
                    >
                      {createTenantMutation.isPending ? "Ukladám..." : "Vytvoriť"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Štatistiky */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Celkovo Tenantov</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-tenants">
                {tenants.length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Aktívni Tenanti</CardTitle>
              <Users className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600" data-testid="text-active-tenants">
                {tenants.filter((t: Tenant) => t.status === 'active').length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mesačný Príjem</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-monthly-revenue">
                €{tenants.filter((t: Tenant) => t.status === 'active').length * 30}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Zoznam tenantov */}
        <Card>
          <CardHeader>
            <CardTitle>Všetci Tenanti</CardTitle>
            <CardDescription>
              Spravujte svojich zákazníkov a ich predplatné
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p>Načítavam tenantov...</p>
            ) : tenants.length === 0 ? (
              <p className="text-muted-foreground">Žiadni tenanti zatiaľ nie sú zaregistrovaní.</p>
            ) : (
              <div className="space-y-4">
                {tenants.map((tenant: Tenant) => (
                  <div
                    key={tenant.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                    data-testid={`card-tenant-${tenant.id}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold" data-testid={`text-tenant-name-${tenant.id}`}>
                          {tenant.name}
                        </h3>
                        {getStatusBadge(tenant.status)}
                      </div>
                      <p className="text-sm text-muted-foreground" data-testid={`text-tenant-email-${tenant.id}`}>
                        {tenant.email}
                      </p>
                      <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                        <span data-testid={`text-tenant-subscription-${tenant.id}`}>
                          {tenant.subscriptionType}
                        </span>
                        <span data-testid={`text-tenant-orders-${tenant.id}`}>
                          {tenant.totalOrders} objednávok
                        </span>
                        <span data-testid={`text-tenant-revenue-${tenant.id}`}>
                          €{tenant.monthlyRevenue}/mesiac
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Select
                        value={tenant.status}
                        onValueChange={(status) => 
                          updateStatusMutation.mutate({ tenantId: tenant.id, status })
                        }
                      >
                        <SelectTrigger className="w-32" data-testid={`select-tenant-status-${tenant.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Aktívny</SelectItem>
                          <SelectItem value="inactive">Neaktívny</SelectItem>
                          <SelectItem value="suspended">Pozastavený</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.location.href = `/admin/tenants/${tenant.id}`}
                        data-testid={`button-tenant-details-${tenant.id}`}
                      >
                        <Settings className="h-4 w-4" />
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (confirm(`Naozaj chcete vymazať tenanta ${tenant.name}?`)) {
                            deleteTenantMutation.mutate(tenant.id);
                          }
                        }}
                        data-testid={`button-delete-tenant-${tenant.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}