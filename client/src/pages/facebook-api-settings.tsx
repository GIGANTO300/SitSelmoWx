import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Settings, 
  Wifi, 
  WifiOff, 
  Edit, 
  Save,
  Facebook,
  Activity,
  Users,
  MessageSquare,
  BarChart3,
  Plus,
  Trash2,
  ExternalLink
} from "lucide-react";

const facebookSettingsSchema = z.object({
  appId: z.string().min(1, "App ID je povinné"),
  appSecret: z.string().min(1, "App Secret je povinný"),
  webhookVerifyToken: z.string().min(1, "Webhook Verify Token je povinný"),
});

const facebookPageSchema = z.object({
  pageId: z.string().min(1, "Page ID je povinné"),
  pageName: z.string().min(1, "Názov stránky je povinný"),
  accessToken: z.string().min(1, "Access Token je povinný"),
  webhookSecret: z.string().min(1, "Webhook Secret je povinný"),
  tenantId: z.string().min(1, "Tenant ID je povinné"),
});

type FacebookSettings = z.infer<typeof facebookSettingsSchema>;
type FacebookPage = z.infer<typeof facebookPageSchema>;

export default function FacebookApiSettings() {
  const [isEditMode, setIsEditMode] = useState(false);
  const [showPageDialog, setShowPageDialog] = useState(false);
  const { toast } = useToast();

  const { data: settings, isLoading } = useQuery<FacebookSettings & { isConfigured: boolean; status: string }>({
    queryKey: ["/api/admin/facebook/settings"],
  });

  const { data: apiStats } = useQuery<{
    totalRequests: number;
    dailyLimit: number;
    activePages: number;
    activeTenants: number;
  }>({
    queryKey: ["/api/admin/facebook/stats"],
  });

  const { data: facebookPages, isLoading: pagesLoading } = useQuery<(FacebookPage & { isActive: boolean; createdAt: string })[]>({
    queryKey: ["/api/facebook/pages"],
  });

  const form = useForm<FacebookSettings>({
    resolver: zodResolver(facebookSettingsSchema),
    defaultValues: {
      appId: settings?.appId || "",
      appSecret: "",
      webhookVerifyToken: settings?.webhookVerifyToken || "",
    },
  });

  const pageForm = useForm<FacebookPage>({
    resolver: zodResolver(facebookPageSchema),
    defaultValues: {
      pageId: "",
      pageName: "",
      accessToken: "",
      webhookSecret: "Misko300mib@", // Default webhook secret
      tenantId: "test-super-admin", // Default tenant for now
    },
  });

  // Update form when settings load
  useEffect(() => {
    if (settings) {
      form.reset({
        appId: settings.appId || "",
        appSecret: "",
        webhookVerifyToken: settings.webhookVerifyToken || "",
      });
    }
  }, [settings, form]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: FacebookSettings) => {
      const response = await apiRequest("PUT", "/api/admin/facebook/settings", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/facebook/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/facebook/stats"] });
      setIsEditMode(false);
      toast({
        title: "Úspech",
        description: "Facebook API nastavenia boli aktualizované",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba",
        description: error.message || "Nepodarilo sa aktualizovať nastavenia",
        variant: "destructive",
      });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/admin/facebook/test-connection");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Úspech",
        description: `Facebook API pripojenie je funkčné. App: ${data.appName}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba",
        description: error.message || "Facebook API pripojenie neúspešné",
        variant: "destructive",
      });
    },
  });

  const addPageMutation = useMutation({
    mutationFn: async (data: FacebookPage) => {
      const response = await apiRequest("POST", "/api/facebook/pages", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Stránka pridaná",
        description: "Facebook stránka bola úspešne pripojená.",
      });
      setShowPageDialog(false);
      pageForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/facebook/pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/facebook/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba",
        description: error.message || "Nepodarilo sa pridať stránku.",
        variant: "destructive",
      });
    },
  });

  const deletePageMutation = useMutation({
    mutationFn: async (pageId: string) => {
      const response = await apiRequest("DELETE", `/api/facebook/pages/${pageId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Stránka odstránená",
        description: "Facebook stránka bola úspešne odpojená.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/facebook/pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/facebook/stats"] });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba",
        description: error.message || "Nepodarilo sa odstrániť stránku.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FacebookSettings) => {
    updateSettingsMutation.mutate(data);
  };

  const onPageSubmit = (data: FacebookPage) => {
    addPageMutation.mutate(data);
  };

  const handleDeletePage = (pageId: string) => {
    if (confirm('Naozaj chcete odstrániť túto Facebook stránku?')) {
      deletePageMutation.mutate(pageId);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
        <div className="h-64 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Facebook API Nastavenia</h1>
          <p className="text-gray-600">Centrálna správa Facebook integrácie pre všetkých tenantov</p>
        </div>
        <Badge variant={settings?.isConfigured ? "default" : "destructive"}>
          {settings?.isConfigured ? "Aktívne" : "Nie je nastavené"}
        </Badge>
      </div>

      {/* API Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Facebook className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">App Status</p>
                <div className="flex items-center gap-2">
                  {settings?.isConfigured ? (
                    <>
                      <Wifi className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-medium">Pripojené</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-4 h-4 text-red-500" />
                      <span className="text-sm font-medium">Nepripojené</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Activity className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">API Volania Dnes</p>
                <p className="text-2xl font-bold" data-testid="text-api-requests">
                  {apiStats?.totalRequests?.toLocaleString() || "0"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">Aktívni Tenanti</p>
                <p className="text-2xl font-bold" data-testid="text-active-tenants">
                  {apiStats?.activeTenants || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <MessageSquare className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-500">Pripojené Stránky</p>
                <p className="text-2xl font-bold" data-testid="text-connected-pages">
                  {apiStats?.activePages || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Facebook App Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Facebook App Konfigurácia
            </CardTitle>
            <div className="flex gap-2">
              {settings?.isConfigured && !isEditMode && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => testConnectionMutation.mutate()}
                  disabled={testConnectionMutation.isPending}
                  data-testid="button-test-connection"
                >
                  <Wifi className="w-4 h-4 mr-2" />
                  {testConnectionMutation.isPending ? "Testujem..." : "Test Pripojenie"}
                </Button>
              )}
              <Button
                variant={isEditMode ? "default" : "outline"}
                size="sm"
                onClick={() => setIsEditMode(!isEditMode)}
                data-testid="button-edit-settings"
              >
                {isEditMode ? (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Zrušiť
                  </>
                ) : (
                  <>
                    <Edit className="w-4 h-4 mr-2" />
                    Upraviť
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!isEditMode ? (
            <div className="space-y-4">
              <div>
                <Label>Facebook App ID</Label>
                <div className="p-3 bg-gray-50 rounded border" data-testid="text-app-id">
                  {settings?.appId ? `${settings.appId.substring(0, 8)}...` : "Nie je nastavené"}
                </div>
              </div>
              <div>
                <Label>App Secret</Label>
                <div className="p-3 bg-gray-50 rounded border" data-testid="text-app-secret">
                  {settings?.appSecret ? "••••••••••••••••" : "Nie je nastavené"}
                </div>
              </div>
              <div>
                <Label>Webhook Verify Token</Label>
                <div className="p-3 bg-gray-50 rounded border" data-testid="text-webhook-token">
                  {settings?.webhookVerifyToken ? "••••••••••••••••" : "Nie je nastavené"}
                </div>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="appId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Facebook App ID</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="Zadajte Facebook App ID"
                          data-testid="input-app-id"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="appSecret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Facebook App Secret</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="password"
                          placeholder="Zadajte Facebook App Secret"
                          data-testid="input-app-secret"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="webhookVerifyToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Webhook Verify Token</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="Zadajte Webhook Verify Token"
                          data-testid="input-webhook-token"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2">
                  <Button 
                    type="submit" 
                    disabled={updateSettingsMutation.isPending}
                    data-testid="button-save-settings"
                  >
                    {updateSettingsMutation.isPending ? "Ukladám..." : "Uložiť Nastavenia"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsEditMode(false)}
                    data-testid="button-cancel-edit"
                  >
                    Zrušiť
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>

      {/* Webhook Configuration Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Webhook Konfigurácia
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Webhook URL pre Facebook Developer Console:</Label>
            <div className="p-3 bg-blue-50 border border-blue-200 rounded font-mono text-sm" data-testid="text-webhook-url">
              https://[vaša-doména]/api/facebook/webhook
            </div>
          </div>
          <div>
            <Label>Požadované Permissions:</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {[
                "pages_show_list",
                "pages_read_engagement", 
                "pages_manage_posts",
                "pages_messaging",
                "instagram_basic",
                "instagram_manage_comments"
              ].map((permission) => (
                <Badge key={permission} variant="secondary" className="text-xs">
                  {permission}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Platform Usage Statistics */}
      {settings?.isConfigured && (
        <Card>
          <CardHeader>
            <CardTitle>Platform Štatistiky</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded">
                <div className="text-2xl font-bold text-blue-600" data-testid="text-total-tenants">
                  {apiStats?.activeTenants || 0}
                </div>
                <div className="text-sm text-gray-600">Aktívni Tenanti</div>
              </div>
              
              <div className="text-center p-4 bg-green-50 rounded">
                <div className="text-2xl font-bold text-green-600" data-testid="text-connected-pages">
                  {apiStats?.activePages || 0}
                </div>
                <div className="text-sm text-gray-600">Pripojené Stránky</div>
              </div>

              <div className="text-center p-4 bg-purple-50 rounded">
                <div className="text-2xl font-bold text-purple-600" data-testid="text-api-calls">
                  {apiStats?.totalRequests?.toLocaleString() || 0}
                </div>
                <div className="text-sm text-gray-600">API Volania Dnes</div>
              </div>

              <div className="text-center p-4 bg-orange-50 rounded">
                <div className="text-2xl font-bold text-orange-600" data-testid="text-api-limit">
                  {apiStats?.dailyLimit?.toLocaleString() || "∞"}
                </div>
                <div className="text-sm text-gray-600">Denný Limit</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Facebook Pages Management */}
      {settings?.isConfigured && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Facebook className="h-5 w-5" />
              Pripojené Facebook Stránky
            </CardTitle>
            <Dialog open={showPageDialog} onOpenChange={setShowPageDialog}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="button-add-page">
                  <Plus className="h-4 w-4 mr-1" />
                  Pridať Stránku
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Pridať Facebook Stránku</DialogTitle>
                </DialogHeader>
                <Form {...pageForm}>
                  <form onSubmit={pageForm.handleSubmit(onPageSubmit)} className="space-y-4">
                    <FormField
                      control={pageForm.control}
                      name="pageId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Facebook Page ID</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="103642906029873"
                              data-testid="input-page-id"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={pageForm.control}
                      name="pageName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Názov Stránky</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="gigantomoda live"
                              data-testid="input-page-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={pageForm.control}
                      name="accessToken"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Page Access Token</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              type="password"
                              placeholder="EAAxxxxxxxx..."
                              data-testid="input-access-token"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={pageForm.control}
                      name="webhookSecret"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Webhook Secret</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="Misko300mib@"
                              data-testid="input-webhook-secret"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={pageForm.control}
                      name="tenantId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tenant ID</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="test-super-admin"
                              data-testid="input-tenant-id"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end gap-2">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setShowPageDialog(false)}
                        data-testid="button-cancel-page"
                      >
                        Zrušiť
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={addPageMutation.isPending}
                        data-testid="button-submit-page"
                      >
                        {addPageMutation.isPending ? "Pridávam..." : "Pridať Stránku"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            {pagesLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-16 bg-gray-200 rounded animate-pulse"></div>
              </div>
            ) : facebookPages && facebookPages.length > 0 ? (
              <div className="space-y-3">
                {facebookPages.map((page) => (
                  <div 
                    key={page.id} 
                    className="flex items-center justify-between p-3 border rounded-lg"
                    data-testid={`page-item-${page.pageId}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Facebook className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium" data-testid={`text-page-name-${page.pageId}`}>
                          {page.pageName}
                        </h4>
                        <p className="text-sm text-gray-500" data-testid={`text-page-id-${page.pageId}`}>
                          ID: {page.pageId}
                        </p>
                        <p className="text-xs text-gray-400" data-testid={`text-page-date-${page.pageId}`}>
                          Pridané: {new Date(page.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={page.isActive ? "default" : "secondary"} data-testid={`badge-status-${page.pageId}`}>
                        {page.isActive ? "Aktívna" : "Neaktívna"}
                      </Badge>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => window.open(`https://facebook.com/${page.pageId}`, '_blank')}
                        data-testid={`button-view-${page.pageId}`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => handleDeletePage(page.id)}
                        disabled={deletePageMutation.isPending}
                        data-testid={`button-delete-${page.pageId}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Facebook className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p data-testid="text-no-pages">Žiadne Facebook stránky nie sú pripojené</p>
                <p className="text-sm">Kliknite na "Pridať Stránku" pre pripojenie prvej stránky</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}