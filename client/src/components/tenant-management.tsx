import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Building, Plus, Euro, Users, Calendar, Eye } from "lucide-react";
import { createInsertSchema } from "drizzle-zod";
import { tenants, type Tenant, type Subscription } from "@shared/schema";
import { z } from "zod";

const insertTenantSchema = createInsertSchema(tenants).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

type InsertTenant = z.infer<typeof insertTenantSchema>;

export default function TenantManagement() {
  const { toast } = useToast();
  const [showAddDialog, setShowAddDialog] = useState(false);

  const { data: tenantsData = [], isLoading: tenantsLoading } = useQuery<Tenant[]>({
    queryKey: ["/api/admin/tenants"],
  });

  const { data: subscriptionsData = [] } = useQuery<Subscription[]>({
    queryKey: ["/api/admin/subscriptions"],
  });

  const tenantForm = useForm<InsertTenant>({
    resolver: zodResolver(insertTenantSchema),
    defaultValues: {
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      ico: "",
      dic: "",
      icdph: "",
      address: "",
      city: "",
      postalCode: "",
      country: "SK",
      businessType: "",
      website: "",
      description: "",
      status: "active",
      plan: "standard",
      allowsMessaging: true,
      maxCustomers: -1,
      maxMessages: -1,
      currency: "EUR",
      monthlyPrice: "30.00",
    },
  });

  const createTenantMutation = useMutation({
    mutationFn: async (tenantData: InsertTenant) => {
      const response = await apiRequest("POST", "/api/admin/tenants", tenantData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Tenant vytvorený",
        description: "Nový tenant bol úspešne vytvorený",
      });
      tenantForm.reset();
      setShowAddDialog(false);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tenants"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/subscriptions"] });
    },
    onError: (error) => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa vytvoriť tenant",
        variant: "destructive",
      });
    },
  });

  const updateTenantStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/admin/tenants/${id}`, { status });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Status aktualizovaný",
        description: "Status tenant bol úspešne zmenený",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tenants"] });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa aktualizovať status",
        variant: "destructive",
      });
    },
  });

  const getTenantSubscription = (tenantId: string) => {
    return subscriptionsData.find(sub => sub.tenantId === tenantId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-500";
      case "inactive": return "bg-red-500";  
      case "trial": return "bg-blue-500";
      default: return "bg-gray-500";
    }
  };

  const handleSwitchToTenant = (tenantId: string, companyName: string) => {
    // Store current context info in localStorage
    localStorage.setItem('superAdminContext', JSON.stringify({
      originalRole: 'super_admin',
      switchedToTenant: tenantId,
      tenantName: companyName,
      timestamp: new Date().toISOString()
    }));
    
    toast({
      title: "Prepínanie kontextu",
      description: `Vstupujete do dashboardu: ${companyName}`,
    });
    
    // Redirect to home dashboard with tenant context
    window.location.href = `/?tenantId=${tenantId}`;
  };

  if (tenantsLoading) {
    return <div className="p-6">Načítavam tenants...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <Building className="h-8 w-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold">Tenant Management</h1>
            <p className="text-gray-600">Spravujte svojich platiacich zákazníkov</p>
          </div>
        </div>
        
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-tenant" className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Pridať Tenant</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Pridať nového tenant</DialogTitle>
            </DialogHeader>
            <Form {...tenantForm}>
              <form onSubmit={tenantForm.handleSubmit((data) => createTenantMutation.mutate(data))} className="space-y-4">
                <FormField
                  control={tenantForm.control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Názov firmy *</FormLabel>
                      <FormControl>
                        <Input data-testid="input-tenant-name" {...field} placeholder="ABC s.r.o." />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={tenantForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input data-testid="input-tenant-email" type="email" {...field} placeholder="kontakt@firma.sk" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={tenantForm.control}
                  name="contactName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kontaktná osoba *</FormLabel>
                      <FormControl>
                        <Input data-testid="input-tenant-contact" {...field} placeholder="Meno a priezvisko" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={tenantForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefón (voliteľné)</FormLabel>
                      <FormControl>
                        <Input data-testid="input-tenant-phone" {...field} value={field.value || ""} placeholder="+421 xxx xxx xxx" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={tenantForm.control}
                    name="ico"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>IČO</FormLabel>
                        <FormControl>
                          <Input data-testid="input-tenant-ico" {...field} value={field.value || ""} placeholder="12345678" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={tenantForm.control}
                    name="dic"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>DIČ</FormLabel>
                        <FormControl>
                          <Input data-testid="input-tenant-dic" {...field} value={field.value || ""} placeholder="1023456789" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={tenantForm.control}
                    name="icdph"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>IČ DPH</FormLabel>
                        <FormControl>
                          <Input data-testid="input-tenant-vat" {...field} value={field.value || ""} placeholder="SK1023456789" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={tenantForm.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Adresa</FormLabel>
                        <FormControl>
                          <Input data-testid="input-tenant-address" {...field} value={field.value || ""} placeholder="Hlavná 1" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={tenantForm.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mesto</FormLabel>
                        <FormControl>
                          <Input data-testid="input-tenant-city" {...field} value={field.value || ""} placeholder="Bratislava" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={tenantForm.control}
                    name="postalCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>PSČ</FormLabel>
                        <FormControl>
                          <Input data-testid="input-tenant-postal" {...field} value={field.value || ""} placeholder="81101" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={tenantForm.control}
                    name="country"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Krajina</FormLabel>
                        <FormControl>
                          <Select value={field.value || "SK"} onValueChange={field.onChange}>
                            <SelectTrigger data-testid="select-tenant-country">
                              <SelectValue placeholder="Vyberte krajinu" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="SK">Slovensko</SelectItem>
                              <SelectItem value="CZ">Česká republika</SelectItem>
                              <SelectItem value="AT">Rakúsko</SelectItem>
                              <SelectItem value="HU">Maďarsko</SelectItem>
                              <SelectItem value="PL">Poľsko</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={tenantForm.control}
                  name="businessType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Typ podnikania</FormLabel>
                      <FormControl>
                        <Input data-testid="input-tenant-business" {...field} value={field.value || ""} placeholder="módna, elektronika, kozmetika..." />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={tenantForm.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Web stránka</FormLabel>
                      <FormControl>
                        <Input data-testid="input-tenant-website" {...field} value={field.value || ""} placeholder="https://www.firma.sk" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                    Zrušiť
                  </Button>
                  <Button data-testid="button-submit-tenant" type="submit" disabled={createTenantMutation.isPending}>
                    {createTenantMutation.isPending ? "Vytvára..." : "Vytvoriť"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Celkom Tenants</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div data-testid="text-total-tenants" className="text-2xl font-bold">{tenantsData.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktívni Tenants</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div data-testid="text-active-tenants" className="text-2xl font-bold">
              {tenantsData.filter(t => t.status === 'active').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mesačný príjem</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div data-testid="text-monthly-revenue" className="text-2xl font-bold">
              €{(tenantsData.filter(t => t.status === 'active').length * 30).toFixed(0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktívne predplatné</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div data-testid="text-active-subscriptions" className="text-2xl font-bold">
              {subscriptionsData.filter(s => s.status === 'active').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tenants Table */}
      <Card>
        <CardHeader>
          <CardTitle>Tenants Zoznam</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Firma</th>
                  <th className="text-left p-3">Kontakt</th>
                  <th className="text-left p-3">Registračné údaje</th>
                  <th className="text-left p-3">Adresa</th>
                  <th className="text-left p-3">Status</th>
                  <th className="text-left p-3">Predplatné</th>
                  <th className="text-left p-3">Akcie</th>
                </tr>
              </thead>
              <tbody>
                {tenantsData.map((tenant) => {
                  const subscription = getTenantSubscription(tenant.id);
                  return (
                    <tr key={tenant.id} data-testid={`row-tenant-${tenant.id}`} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div>
                          <div data-testid={`text-tenant-name-${tenant.id}`} className="font-medium">{tenant.companyName}</div>
                          <div className="text-sm text-gray-500">{tenant.businessType}</div>
                          {tenant.website && (
                            <a href={tenant.website} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">
                              {tenant.website}
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div>
                          <div data-testid={`text-tenant-contact-${tenant.id}`} className="font-medium">{tenant.contactName}</div>
                          <div data-testid={`text-tenant-email-${tenant.id}`} className="text-sm text-blue-600">{tenant.email}</div>
                          {tenant.phone && <div className="text-sm text-gray-500">{tenant.phone}</div>}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          {tenant.ico && (
                            <div className="text-sm">
                              <span className="text-gray-500">IČO:</span> <span data-testid={`text-tenant-ico-${tenant.id}`}>{tenant.ico}</span>
                            </div>
                          )}
                          {tenant.dic && (
                            <div className="text-sm">
                              <span className="text-gray-500">DIČ:</span> <span data-testid={`text-tenant-dic-${tenant.id}`}>{tenant.dic}</span>
                            </div>
                          )}
                          {tenant.icdph && (
                            <div className="text-sm">
                              <span className="text-gray-500">IČ DPH:</span> <span data-testid={`text-tenant-vat-${tenant.id}`}>{tenant.icdph}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="text-sm">
                          {tenant.address && <div data-testid={`text-tenant-address-${tenant.id}`}>{tenant.address}</div>}
                          {(tenant.city || tenant.postalCode) && (
                            <div>
                              {tenant.postalCode && <span data-testid={`text-tenant-postal-${tenant.id}`}>{tenant.postalCode} </span>}
                              {tenant.city && <span data-testid={`text-tenant-city-${tenant.id}`}>{tenant.city}</span>}
                            </div>
                          )}
                          {tenant.country && <div className="text-gray-500">{tenant.country}</div>}
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge 
                          data-testid={`badge-tenant-status-${tenant.id}`}
                          className={`${getStatusColor(tenant.status)} text-white`}
                        >
                          {tenant.status}
                        </Badge>
                      </td>
                      <td className="p-3">
                        {subscription ? (
                          <div>
                            <div data-testid={`text-subscription-amount-${tenant.id}`} className="font-medium">
                              €{subscription.amount}/mesiac
                            </div>
                            <div className="text-sm text-gray-500">
                              {subscription.status === 'active' ? 'Aktívne' : 'Neaktívne'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-red-500">Žiadne predplatné</span>
                        )}
                      </td>
                      <td data-testid={`text-tenant-created-${tenant.id}`} className="p-3">
                        {new Date(tenant.createdAt!).toLocaleDateString('sk-SK')}
                      </td>
                      <td className="p-3">
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSwitchToTenant(tenant.id, tenant.companyName)}
                            data-testid={`button-switch-${tenant.id}`}
                            className="flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            Vstúpiť
                          </Button>
                          <Select
                            value={tenant.status}
                            onValueChange={(status) => 
                              updateTenantStatusMutation.mutate({ id: tenant.id, status })
                            }
                          >
                            <SelectTrigger data-testid={`select-status-${tenant.id}`} className="w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="inactive">Inactive</SelectItem>
                              <SelectItem value="trial">Trial</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {tenantsData.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500">
                      Žiadni tenanti ešte nie sú vytvorení. Pridajte svojho prvého tenant.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}