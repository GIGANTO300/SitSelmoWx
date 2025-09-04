import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Upload, Download, FileSpreadsheet, FileText, Code2, 
  CheckCircle, XCircle, AlertCircle, Loader2, 
  ShoppingBag, Package, Users, ShoppingCart, Link
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ImportExportManagerProps {
  tenantId?: string;
}

export function ImportExportManager({ tenantId }: ImportExportManagerProps) {
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importType, setImportType] = useState<"products" | "orders" | "customers">("products");
  const [exportFormat, setExportFormat] = useState<"csv" | "xlsx" | "xml" | "json">("csv");
  const [exportFields, setExportFields] = useState<string[]>([]);
  const [prestaShopConfig, setPrestaShopConfig] = useState({
    url: "",
    apiKey: "",
    enabled: false
  });

  // Import mutácia
  const importMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return apiRequest(`/api/import/${importType}`, {
        method: "POST",
        body: formData
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Import dokončený",
        description: `Importovaných: ${data.imported}, Zlyhalo: ${data.failed}`,
        variant: data.failed > 0 ? "default" : "default"
      });
      
      // Refresh dát
      queryClient.invalidateQueries({ queryKey: [`/api/${importType}`] });
      setImportFile(null);
    },
    onError: (error: any) => {
      toast({
        title: "Chyba importu",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Export mutácia
  const exportMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/export/${importType}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          format: exportFormat,
          fields: exportFields.length > 0 ? exportFields : undefined
        })
      });

      if (!response.ok) throw new Error("Export zlyhal");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${importType}-${new Date().toISOString().split("T")[0]}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    onSuccess: () => {
      toast({
        title: "Export úspešný",
        description: "Súbor bol stiahnutý"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Chyba exportu",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // PrestaShop synchronizácia
  const syncMutation = useMutation({
    mutationFn: async (action: "products" | "orders" | "customers" | "all") => {
      return apiRequest("/api/prestashop/sync", {
        method: "POST",
        body: JSON.stringify({
          ...prestaShopConfig,
          syncType: action
        })
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Synchronizácia dokončená",
        description: `Produkty: ${data.products?.imported || 0}, Objednávky: ${data.orders?.imported || 0}, Zákazníci: ${data.customers?.imported || 0}`
      });
      
      queryClient.invalidateQueries();
    },
    onError: (error: any) => {
      toast({
        title: "Chyba synchronizácie",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleImport = () => {
    if (!importFile) {
      toast({
        title: "Vyberte súbor",
        description: "Prosím vyberte súbor na import",
        variant: "destructive"
      });
      return;
    }

    const formData = new FormData();
    formData.append("file", importFile);
    importMutation.mutate(formData);
  };

  const availableFields = {
    products: ["code", "name", "description", "price", "stock", "ean13", "weight", "active"],
    orders: ["orderNumber", "status", "total", "customer", "items", "createdAt"],
    customers: ["name", "email", "phone", "totalSpent", "orderCount", "tags"]
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="import" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="import">Import</TabsTrigger>
          <TabsTrigger value="export">Export</TabsTrigger>
          <TabsTrigger value="prestashop">PrestaShop</TabsTrigger>
        </TabsList>

        {/* Import Tab */}
        <TabsContent value="import" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Import dát</CardTitle>
              <CardDescription>
                Importujte produkty, objednávky alebo zákazníkov z CSV, XLSX alebo XML súborov
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Typ importu */}
              <div className="space-y-2">
                <Label>Typ dát</Label>
                <Select value={importType} onValueChange={(v: any) => setImportType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="products">
                      <div className="flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4" />
                        Produkty
                      </div>
                    </SelectItem>
                    <SelectItem value="orders">
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="w-4 h-4" />
                        Objednávky
                      </div>
                    </SelectItem>
                    <SelectItem value="customers">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Zákazníci
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Výber súboru */}
              <div className="space-y-2">
                <Label htmlFor="import-file">Súbor na import</Label>
                <Input
                  id="import-file"
                  type="file"
                  accept=".csv,.xlsx,.xls,.xml"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                />
                {importFile && (
                  <p className="text-sm text-muted-foreground">
                    Vybraný súbor: {importFile.name} ({(importFile.size / 1024).toFixed(2)} KB)
                  </p>
                )}
              </div>

              {/* Podporované formáty */}
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Podporované formáty:</strong>
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>CSV - oddeľovač čiarka alebo bodkočiarka</li>
                    <li>XLSX/XLS - Excel súbory</li>
                    <li>XML - PrestaShop kompatibilný formát</li>
                  </ul>
                </AlertDescription>
              </Alert>

              {/* Import button */}
              <Button 
                onClick={handleImport} 
                disabled={!importFile || importMutation.isPending}
                className="w-full"
              >
                {importMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Importujem...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Spustiť import
                  </>
                )}
              </Button>

              {/* Import výsledky */}
              {importMutation.data && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Výsledky importu:</strong>
                    <ul className="list-disc list-inside mt-2">
                      <li>Úspešne importované: {importMutation.data.imported}</li>
                      <li>Zlyhalo: {importMutation.data.failed}</li>
                      {importMutation.data.errors?.length > 0 && (
                        <li className="text-destructive">
                          Chyby: {importMutation.data.errors.join(", ")}
                        </li>
                      )}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Export Tab */}
        <TabsContent value="export" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Export dát</CardTitle>
              <CardDescription>
                Exportujte vaše dáta do rôznych formátov
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Typ exportu */}
              <div className="space-y-2">
                <Label>Typ dát</Label>
                <Select value={importType} onValueChange={(v: any) => setImportType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="products">Produkty</SelectItem>
                    <SelectItem value="orders">Objednávky</SelectItem>
                    <SelectItem value="customers">Zákazníci</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Formát exportu */}
              <div className="space-y-2">
                <Label>Formát</Label>
                <Select value={exportFormat} onValueChange={(v: any) => setExportFormat(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="csv">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        CSV
                      </div>
                    </SelectItem>
                    <SelectItem value="xlsx">
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet className="w-4 h-4" />
                        Excel (XLSX)
                      </div>
                    </SelectItem>
                    <SelectItem value="xml">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4" />
                        XML (PrestaShop)
                      </div>
                    </SelectItem>
                    <SelectItem value="json">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4" />
                        JSON
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Výber polí */}
              <div className="space-y-2">
                <Label>Polia na export</Label>
                <ScrollArea className="h-[150px] w-full border rounded-md p-3">
                  <div className="space-y-2">
                    {availableFields[importType].map(field => (
                      <div key={field} className="flex items-center space-x-2">
                        <Checkbox
                          id={field}
                          checked={exportFields.includes(field)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setExportFields([...exportFields, field]);
                            } else {
                              setExportFields(exportFields.filter(f => f !== field));
                            }
                          }}
                        />
                        <Label htmlFor={field} className="text-sm font-normal">
                          {field}
                        </Label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <p className="text-sm text-muted-foreground">
                  {exportFields.length === 0 ? "Všetky polia" : `Vybrané: ${exportFields.length}`}
                </p>
              </div>

              {/* Export button */}
              <Button 
                onClick={() => exportMutation.mutate()} 
                disabled={exportMutation.isPending}
                className="w-full"
              >
                {exportMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Exportujem...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Stiahnuť export
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PrestaShop Tab */}
        <TabsContent value="prestashop" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>PrestaShop integrácia</CardTitle>
              <CardDescription>
                Prepojte váš PrestaShop obchod pre synchronizáciu produktov a objednávok
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Konfigurácia */}
              <div className="space-y-2">
                <Label htmlFor="ps-url">PrestaShop URL</Label>
                <Input
                  id="ps-url"
                  placeholder="https://vašobchod.sk"
                  value={prestaShopConfig.url}
                  onChange={(e) => setPrestaShopConfig({...prestaShopConfig, url: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ps-api">API kľúč</Label>
                <Input
                  id="ps-api"
                  type="password"
                  placeholder="Váš PrestaShop WebService API kľúč"
                  value={prestaShopConfig.apiKey}
                  onChange={(e) => setPrestaShopConfig({...prestaShopConfig, apiKey: e.target.value})}
                />
                <p className="text-sm text-muted-foreground">
                  API kľúč nájdete v PrestaShop admin → Pokročilé parametre → WebService
                </p>
              </div>

              {/* Test pripojenia */}
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => {
                  // Test connection
                  apiRequest("/api/prestashop/test", {
                    method: "POST",
                    body: JSON.stringify(prestaShopConfig)
                  }).then(() => {
                    toast({ title: "Pripojenie úspešné!" });
                  }).catch(() => {
                    toast({ 
                      title: "Pripojenie zlyhalo",
                      variant: "destructive"
                    });
                  });
                }}
              >
                <Link className="mr-2 h-4 w-4" />
                Test pripojenia
              </Button>

              {/* Synchronizačné akcie */}
              <div className="space-y-2">
                <Label>Synchronizácia</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button 
                    variant="secondary"
                    onClick={() => syncMutation.mutate("products")}
                    disabled={!prestaShopConfig.url || !prestaShopConfig.apiKey || syncMutation.isPending}
                  >
                    <Package className="mr-2 h-4 w-4" />
                    Sync produkty
                  </Button>
                  <Button 
                    variant="secondary"
                    onClick={() => syncMutation.mutate("orders")}
                    disabled={!prestaShopConfig.url || !prestaShopConfig.apiKey || syncMutation.isPending}
                  >
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    Sync objednávky
                  </Button>
                  <Button 
                    variant="secondary"
                    onClick={() => syncMutation.mutate("customers")}
                    disabled={!prestaShopConfig.url || !prestaShopConfig.apiKey || syncMutation.isPending}
                  >
                    <Users className="mr-2 h-4 w-4" />
                    Sync zákazníci
                  </Button>
                  <Button 
                    onClick={() => syncMutation.mutate("all")}
                    disabled={!prestaShopConfig.url || !prestaShopConfig.apiKey || syncMutation.isPending}
                  >
                    Sync všetko
                  </Button>
                </div>
              </div>

              {/* Automatická synchronizácia */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="auto-sync"
                  checked={prestaShopConfig.enabled}
                  onCheckedChange={(checked) => 
                    setPrestaShopConfig({...prestaShopConfig, enabled: checked as boolean})
                  }
                />
                <Label htmlFor="auto-sync">
                  Automatická synchronizácia každú hodinu
                </Label>
              </div>

              {/* Výsledky synchronizácie */}
              {syncMutation.data && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Výsledky synchronizácie:</strong>
                    {syncMutation.data.products && (
                      <div>Produkty: {syncMutation.data.products.imported} importovaných</div>
                    )}
                    {syncMutation.data.orders && (
                      <div>Objednávky: {syncMutation.data.orders.imported} importovaných</div>
                    )}
                    {syncMutation.data.customers && (
                      <div>Zákazníci: {syncMutation.data.customers.imported} importovaných</div>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}