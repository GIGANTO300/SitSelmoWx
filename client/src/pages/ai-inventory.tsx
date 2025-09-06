import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Package, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Bell,
  Settings,
  BarChart3,
  TrendingDown,
  Zap,
  Eye
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  stock: number;
  lowStockThreshold: number;
}

interface InventoryAlert {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  threshold: number;
  status: 'active' | 'acknowledged' | 'resolved';
  createdAt: string;
  acknowledgedAt?: string;
}

export default function AiInventoryPage() {
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [newThreshold, setNewThreshold] = useState<number>(5);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch products with stock info
  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/inventory/products"],
  });

  // Fetch inventory alerts
  const { data: alerts = [], isLoading: alertsLoading } = useQuery<InventoryAlert[]>({
    queryKey: ["/api/inventory/alerts"],
  });

  // Fetch inventory statistics
  const { data: stats } = useQuery({
    queryKey: ["/api/inventory/stats"],
  });

  // Update threshold mutation
  const updateThresholdMutation = useMutation({
    mutationFn: (data: { productId: string; threshold: number }) => 
      apiRequest(`/api/inventory/threshold/${data.productId}`, {
        method: 'PUT',
        body: JSON.stringify({ threshold: data.threshold })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory/products"] });
      toast({
        title: "✅ Limit aktualizovaný",
        description: "Nízky stock limit bol úspešne nastavený",
      });
    }
  });

  // Acknowledge alert mutation
  const acknowledgeAlertMutation = useMutation({
    mutationFn: (alertId: string) => 
      apiRequest(`/api/inventory/alerts/${alertId}/acknowledge`, {
        method: 'POST'
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory/alerts"] });
      toast({
        title: "✅ Alert potvrdený",
        description: "Alert bol označený ako prečítaný",
      });
    }
  });

  // Resolve alert mutation
  const resolveAlertMutation = useMutation({
    mutationFn: (alertId: string) => 
      apiRequest(`/api/inventory/alerts/${alertId}/resolve`, {
        method: 'POST'
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory/alerts"] });
      toast({
        title: "✅ Alert vyriešený",
        description: "Alert bol označený ako vyriešený",
      });
    }
  });

  const handleUpdateThreshold = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProduct) {
      updateThresholdMutation.mutate({
        productId: selectedProduct,
        threshold: newThreshold
      });
    }
  };

  const activeAlerts = alerts.filter(alert => alert.status === 'active');
  const lowStockProducts = products.filter(product => product.stock <= product.lowStockThreshold);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Package className="h-8 w-8 text-orange-600" />
            Smart Inventory Management
          </h1>
          <p className="text-muted-foreground">
            AI-powered zásobovanie a automatické upozornenia
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            <span className="text-sm">Alerts</span>
            <Switch 
              checked={alertsEnabled} 
              onCheckedChange={setAlertsEnabled}
            />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Aktívne Alerts</p>
                <p className="text-2xl font-bold text-red-600">{activeAlerts.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Nízky Stock</p>
                <p className="text-2xl font-bold text-orange-600">{lowStockProducts.length}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Celkové Produkty</p>
                <p className="text-2xl font-bold">{products.length}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monitoring</p>
                <p className="text-2xl font-bold text-green-600">
                  {alertsEnabled ? 'ON' : 'OFF'}
                </p>
              </div>
              <Zap className={`h-8 w-8 ${alertsEnabled ? 'text-green-600' : 'text-gray-400'}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Aktívne Alerts ({activeAlerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {alertsLoading ? (
                <div className="text-center py-4">Načítavam alerts...</div>
              ) : activeAlerts.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-600 opacity-50" />
                  <p>Žiadne aktívne alerts! 🎉</p>
                </div>
              ) : (
                activeAlerts.map((alert) => (
                  <div key={alert.id} className="border rounded-lg p-3 bg-red-50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-medium">{alert.productName}</div>
                      <Badge variant="destructive">Nízky Stock</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mb-3">
                      <p>Stock: {alert.currentStock} / Limit: {alert.threshold}</p>
                      <p className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => acknowledgeAlertMutation.mutate(alert.id)}
                        disabled={acknowledgeAlertMutation.isPending}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Potvrdiť
                      </Button>
                      <Button 
                        size="sm"
                        onClick={() => resolveAlertMutation.mutate(alert.id)}
                        disabled={resolveAlertMutation.isPending}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Vyriešiť
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Threshold Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Nastavenie Limitov
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleUpdateThreshold} className="space-y-3">
              <div>
                <label className="text-sm font-medium">Produkt</label>
                <select 
                  className="w-full mt-1 px-3 py-2 border rounded-md"
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  required
                >
                  <option value="">Vyberte produkt...</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} (Stock: {product.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Nový Limit</label>
                <Input
                  type="number"
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(Number(e.target.value))}
                  min="0"
                  className="mt-1"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={updateThresholdMutation.isPending}
              >
                <Settings className="h-4 w-4 mr-2" />
                Aktualizovať Limit
              </Button>
            </form>

            {/* Current Product Info */}
            {selectedProduct && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                {(() => {
                  const product = products.find(p => p.id === selectedProduct);
                  return product ? (
                    <div>
                      <h4 className="font-medium">{product.name}</h4>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p>Aktuálny Stock: <span className="font-medium">{product.stock}</span></p>
                        <p>Aktuálny Limit: <span className="font-medium">{product.lowStockThreshold}</span></p>
                        <p className="flex items-center gap-1">
                          Status: 
                          {product.stock <= product.lowStockThreshold ? (
                            <Badge variant="destructive" className="ml-1">Nízky Stock</Badge>
                          ) : (
                            <Badge variant="secondary" className="ml-1">V poriadku</Badge>
                          )}
                        </p>
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Products */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-orange-600" />
            Produkty s Nízkym Stock-om ({lowStockProducts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lowStockProducts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>Všetky produkty majú dostatočný stock! ✅</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {lowStockProducts.map((product) => (
                <div key={product.id} className="border rounded-lg p-4 bg-orange-50">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{product.name}</h4>
                    <Badge variant="destructive">
                      {product.stock}/{product.lowStockThreshold}
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground mb-3">
                    <p>Stock: {product.stock} ks</p>
                    <p>Limit: {product.lowStockThreshold} ks</p>
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div 
                        className={`h-2 rounded-full ${
                          product.stock === 0 ? 'bg-red-600' : 
                          product.stock <= product.lowStockThreshold ? 'bg-orange-600' : 'bg-green-600'
                        }`}
                        style={{ 
                          width: `${Math.max((product.stock / product.lowStockThreshold) * 100, 5)}%` 
                        }}
                      />
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-full"
                    onClick={() => {
                      setSelectedProduct(product.id);
                      setNewThreshold(product.lowStockThreshold);
                    }}
                  >
                    <Settings className="h-4 w-4 mr-1" />
                    Nastaviť Limit
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}