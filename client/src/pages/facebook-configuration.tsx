import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Facebook, Settings, Shield, MessageSquare } from "lucide-react";

interface FacebookApiSettings {
  id: string;
  appId?: string;
  appSecret?: string;
  accessToken?: string;
  appsecretProof?: string;
  webhookVerifyToken?: string;
  webhookUrl?: string;
  isActive: boolean;
  enableSecureMode: boolean;
  instagramMessagingEnabled: boolean;
  dailyRequestLimit: number;
  currentDayRequests: number;
  createdAt: string;
  updatedAt: string;
}

export default function FacebookConfiguration() {
  const [formData, setFormData] = useState<Partial<FacebookApiSettings>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Prednastavené webhook URL
  const defaultWebhookUrl = "https://s14e372-4c74-4d03-8fc4-82b36684dff.ap-southeast-1.r.apigw.io/api/facebook/webhook";

  const { data: settings, isLoading } = useQuery<FacebookApiSettings>({
    queryKey: ["/api/admin/facebook/settings"]
  });

  const updateMutation = useMutation({
    mutationFn: (data: Partial<FacebookApiSettings>) => {
      return apiRequest("/api/admin/facebook/settings", {
        method: "PUT",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      toast({
        title: "Nastavenia uložené",
        description: "Facebook API nastavenia boli úspešne aktualizované.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/facebook/settings"] });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba",
        description: error.message || "Nepodarilo sa uložiť nastavenia.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        ...settings,
        webhookUrl: settings.webhookUrl || defaultWebhookUrl
      });
    } else {
      setFormData({
        isActive: false,
        enableSecureMode: false,
        instagramMessagingEnabled: false,
        webhookUrl: defaultWebhookUrl,
        dailyRequestLimit: 200000
      });
    }
  }, [settings]);

  const handleInputChange = (field: keyof FacebookApiSettings, value: string | boolean | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center gap-2 mb-6">
          <Facebook className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Facebook App Konfigurácia</h1>
        </div>
        <div className="animate-pulse space-y-4">
          <Card>
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex items-center gap-2 mb-6">
        <Facebook className="h-6 w-6 text-blue-600" />
        <h1 className="text-2xl font-bold">Facebook App Konfigurácia</h1>
      </div>

      <div className="space-y-6">
        {/* Základné nastavenia */}
        <Card data-testid="card-basic-settings">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Základné Parametre
            </CardTitle>
            <CardDescription>
              Nastavte základné údaje z vašej Facebook aplikácie
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="app-id">Facebook App ID</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="app-id"
                    data-testid="input-app-id"
                    type="text"
                    placeholder="Zadajte App ID"
                    value={formData.appId || ""}
                    onChange={(e) => handleInputChange("appId", e.target.value)}
                  />
                  <Badge variant={formData.appId ? "default" : "secondary"}>
                    {formData.appId ? "Nastavené" : "Nie je nastavené"}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="app-secret">App Secret</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="app-secret"
                    data-testid="input-app-secret"
                    type="password"
                    placeholder="Zadajte App Secret"
                    value={formData.appSecret || ""}
                    onChange={(e) => handleInputChange("appSecret", e.target.value)}
                  />
                  <Badge variant={formData.appSecret ? "default" : "secondary"}>
                    {formData.appSecret ? "Nastavené" : "Nie je nastavené"}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="access-token">Page Access Token</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="access-token"
                    data-testid="input-access-token"
                    type="password"
                    placeholder="Zadajte Page Access Token"
                    value={formData.accessToken || ""}
                    onChange={(e) => handleInputChange("accessToken", e.target.value)}
                  />
                  <Badge variant={formData.accessToken ? "default" : "secondary"}>
                    {formData.accessToken ? "Nastavené" : "Nie je nastavené"}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="secret-proof">App Secret Proof</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="secret-proof"
                    data-testid="input-secret-proof"
                    type="password"
                    placeholder="Zadajte App Secret Proof"
                    value={formData.appsecretProof || ""}
                    onChange={(e) => handleInputChange("appsecretProof", e.target.value)}
                  />
                  <Badge variant={formData.appsecretProof ? "default" : "secondary"}>
                    {formData.appsecretProof ? "Nastavené" : "Nie je nastavené"}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Webhook nastavenia */}
        <Card data-testid="card-webhook-settings">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Webhook Konfigurácia
            </CardTitle>
            <CardDescription>
              Nastavte webhook pre príjem udalostí z Facebooku
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="webhook-verify-token">Webhook Verify Token</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="webhook-verify-token"
                  data-testid="input-webhook-verify-token"
                  type="text"
                  placeholder="Zadajte Webhook Verify Token"
                  value={formData.webhookVerifyToken || ""}
                  onChange={(e) => handleInputChange("webhookVerifyToken", e.target.value)}
                />
                <Badge variant={formData.webhookVerifyToken ? "default" : "secondary"}>
                  {formData.webhookVerifyToken ? "Nastavené" : "Nie je nastavené"}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="webhook-url">Webhook URL</Label>
              <Input
                id="webhook-url"
                data-testid="input-webhook-url"
                type="url"
                placeholder="Webhook URL"
                value={formData.webhookUrl || ""}
                onChange={(e) => handleInputChange("webhookUrl", e.target.value)}
                readOnly
                className="bg-gray-50"
              />
              <p className="text-sm text-muted-foreground">
                Táto URL sa použije v nastaveniach vašej Facebook aplikácie
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Instagram a bezpečnostné nastavenia */}
        <Card data-testid="card-instagram-security">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Instagram Messaging & Bezpečnosť
            </CardTitle>
            <CardDescription>
              Konfigurácia Instagram správ a bezpečnostných funkcií
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="instagram-messaging">Instagram Messaging</Label>
                <p className="text-sm text-muted-foreground">
                  Povoliť príjem správ z Instagram Direct
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="instagram-messaging"
                  data-testid="switch-instagram-messaging"
                  checked={formData.instagramMessagingEnabled || false}
                  onCheckedChange={(checked) => handleInputChange("instagramMessagingEnabled", checked)}
                />
                <Badge variant={formData.instagramMessagingEnabled ? "default" : "secondary"}>
                  {formData.instagramMessagingEnabled ? "Zapnuté" : "Zakladané"}
                </Badge>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="secure-mode">Secure Mode</Label>
                <p className="text-sm text-muted-foreground">
                  Aktivovať bezpečnostné overenie webhook podpisov
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="secure-mode"
                  data-testid="switch-secure-mode"
                  checked={formData.enableSecureMode || false}
                  onCheckedChange={(checked) => handleInputChange("enableSecureMode", checked)}
                />
                <Badge variant={formData.enableSecureMode ? "default" : "secondary"}>
                  {formData.enableSecureMode ? "Zapnuté" : "Vypnuté"}
                </Badge>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="is-active">Aktivácia API</Label>
                <p className="text-sm text-muted-foreground">
                  Globálne aktivovať Facebook API integráciu
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="is-active"
                  data-testid="switch-is-active"
                  checked={formData.isActive || false}
                  onCheckedChange={(checked) => handleInputChange("isActive", checked)}
                />
                <Badge variant={formData.isActive ? "default" : "destructive"}>
                  {formData.isActive ? "Aktívne" : "Neaktívne"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Štatistiky a limity */}
        <Card data-testid="card-stats">
          <CardHeader>
            <CardTitle>API Limity a Štatistiky</CardTitle>
            <CardDescription>
              Monitorovanie využitia Facebook API
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="daily-limit">Denný limit požiadaviek</Label>
                <Input
                  id="daily-limit"
                  data-testid="input-daily-limit"
                  type="number"
                  min="1000"
                  max="1000000"
                  value={formData.dailyRequestLimit || 200000}
                  onChange={(e) => handleInputChange("dailyRequestLimit", parseInt(e.target.value))}
                />
              </div>

              <div className="space-y-2">
                <Label>Aktuálne využitie</Label>
                <div className="p-2 bg-gray-50 rounded">
                  <span className="text-2xl font-bold" data-testid="text-current-requests">
                    {settings?.currentDayRequests || 0}
                  </span>
                  <span className="text-sm text-muted-foreground ml-2">
                    / {formData.dailyRequestLimit || 200000}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Využitie v %</Label>
                <div className="p-2 bg-gray-50 rounded">
                  <span className="text-2xl font-bold" data-testid="text-usage-percentage">
                    {Math.round(((settings?.currentDayRequests || 0) / (formData.dailyRequestLimit || 200000)) * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Akčné tlačidlá */}
        <div className="flex justify-end gap-4">
          <Button 
            onClick={handleSave} 
            disabled={updateMutation.isPending}
            data-testid="button-save"
          >
            {updateMutation.isPending ? "Ukladá sa..." : "Uložiť nastavenia"}
          </Button>
        </div>
      </div>
    </div>
  );
}