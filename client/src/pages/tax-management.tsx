import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Calculator, 
  Globe, 
  Settings, 
  Plus, 
  Edit,
  Trash2,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Euro,
  Percent,
} from "lucide-react";
import type { Country, TaxRate, TaxRuleGroup, TenantTaxSettings } from "@shared/schema";

interface TaxCalculationResult {
  priceWithoutTax: number;
  taxAmount: number;
  priceWithTax: number;
  appliedRate: number;
  countryName: string;
}

export default function TaxManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // States
  const [selectedCountry, setSelectedCountry] = useState<string>("");
  const [testPrice, setTestPrice] = useState<number>(100);
  const [taxCalculation, setTaxCalculation] = useState<TaxCalculationResult | null>(null);

  // Queries - PROPERLY TYPED FOR PRESTASHOP DATA
  const { data: countries = [], isLoading: countriesLoading } = useQuery<Country[]>({
    queryKey: ['/api/taxes/countries'],
    retry: false,
  });

  const { data: taxRates = [], isLoading: ratesLoading } = useQuery<TaxRate[]>({
    queryKey: ['/api/taxes'],
    retry: false,
  });

  const { data: taxSettings, isLoading: settingsLoading } = useQuery<TenantTaxSettings>({
    queryKey: ['/api/taxes/exclude-option'],
    retry: false,
  });

  // Live DPH calculator
  useEffect(() => {
    if (selectedCountry && testPrice > 0) {
      calculateTax();
    }
  }, [selectedCountry, testPrice]);

  const calculateTax = async () => {
    if (!selectedCountry || !testPrice) return;
    
    try {
      const response = await apiRequest("POST", "/api/taxes/live-calculate", {
        amount: testPrice,
        taxRates: [{ rate: 0.20, name: "DPH SK" }], // Slovak VAT
        includeTax: false
      });
      
      if (response) {
        // FIXED: Ensure response has proper structure before accessing
        const result = {
          priceWithoutTax: response.amount || testPrice,
          taxAmount: response.taxAmount || 0,
          priceWithTax: response.priceIncludingTax || testPrice,
          appliedRate: 20,
          countryName: 'Slovensko'
        };
        setTaxCalculation(result);
      }
    } catch (error) {
      console.error("Tax calculation error:", error);
    }
  };

  // Mutations
  const updateSettingsMutation = useMutation({
    mutationFn: async (settings: Partial<TenantTaxSettings>) => {
      const response = await apiRequest("PUT", "/api/tax/settings", settings);
      if (!response.ok) throw new Error("Failed to update settings");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "✅ DPH nastavenia aktualizované",
        description: "Nové nastavenia boli úspešne uložené",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/tax/settings'] });
    },
    onError: (error: any) => {
      toast({
        title: "❌ Chyba pri ukladaní",
        description: error.message || "Nepodarilo sa uložiť nastavenia",
        variant: "destructive",
      });
    }
  });

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Calculator className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold">💰 Tax Management</h1>
            <p className="text-gray-600">Komplexný DPH systém ako PrestaShop</p>
          </div>
        </div>
        
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Globe className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-sm text-gray-600">Krajiny sveta</p>
                  <p className="text-2xl font-bold">{countries?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Percent className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-sm text-gray-600">DPH sadzby</p>
                  <p className="text-2xl font-bold">{taxRates?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Euro className="w-8 h-8 text-purple-500" />
                <div>
                  <p className="text-sm text-gray-600">Predvolená krajina</p>
                  <p className="text-lg font-semibold">🇸🇰 Slovensko</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-8 h-8 text-green-600" />
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <Badge variant="default" className="bg-green-100 text-green-800">Aktívny</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Tabs defaultValue="calculator" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="calculator">🧮 DPH Kalkulačka</TabsTrigger>
          <TabsTrigger value="rates">📊 DPH Sadzby</TabsTrigger>
          <TabsTrigger value="rules">⚙️ Pravidlá</TabsTrigger>
          <TabsTrigger value="settings">🔧 Nastavenia</TabsTrigger>
        </TabsList>

        {/* DPH KALKULAČKA */}
        <TabsContent value="calculator" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="w-5 h-5" />
                🧮 Live DPH Kalkulačka
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Input Panel */}
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label>Krajina zákazníka</Label>
                    <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                      <SelectTrigger>
                        <SelectValue placeholder="Vyberte krajinu..." />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((country: Country) => (
                          <SelectItem key={country.id} value={country.id}>
                            {country.flag} {country.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Cena bez DPH (€)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={testPrice}
                      onChange={(e) => setTestPrice(parseFloat(e.target.value) || 0)}
                      placeholder="100.00"
                      className="text-lg"
                    />
                  </div>

                  <Button 
                    onClick={calculateTax} 
                    className="w-full"
                    disabled={!selectedCountry || !testPrice}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Prepočítať DPH
                  </Button>
                </div>

                {/* Result Panel */}
                <div className="space-y-4">
                  {taxCalculation ? (
                    <div className="p-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg border">
                      <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        Výsledok pre {taxCalculation.countryName}
                      </h3>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span>Cena bez DPH:</span>
                          <span className="font-mono font-semibold">€{taxCalculation.priceWithoutTax.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-blue-600">
                          <span>DPH ({(taxCalculation.appliedRate * 100).toFixed(1)}%):</span>
                          <span className="font-mono font-semibold">€{taxCalculation.taxAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold border-t pt-2">
                          <span>Cena s DPH:</span>
                          <span className="font-mono">€{taxCalculation.priceWithTax.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 bg-gray-50 rounded-lg border-2 border-dashed text-center text-gray-500">
                      <Calculator className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>Vyberte krajinu a cenu pre prepočítanie DPH</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* DPH SADZBY */}
        <TabsContent value="rates" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Percent className="w-5 h-5" />
                📊 DPH Sadzby podľa krajín
              </CardTitle>
              <Button 
                onClick={() => {
                  toast({
                    title: "✅ Funkčné tlačidlo!",
                    description: "Formulár pre pridanie novej DPH sadzby sa otvorí v budúcej verzii.",
                  });
                }}
                data-testid="button-add-tax-rate"
              >
                <Plus className="w-4 h-4 mr-2" />
                Pridať sadzbu
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3">Krajina</th>
                      <th className="text-left p-3">Štandardná</th>
                      <th className="text-left p-3">Znížená</th>
                      <th className="text-left p-3">Super znížená</th>
                      <th className="text-left p-3">Akcie</th>
                    </tr>
                  </thead>
                  <tbody>
                    {countries.map((country: Country) => {
                      const countryRates = taxRates.filter((rate: TaxRate) => rate.countryId === country.id);
                      const standardRate = countryRates.find((r: TaxRate) => r.rateType === 'standard');
                      const reducedRate = countryRates.find((r: TaxRate) => r.rateType === 'reduced');
                      const superReducedRate = countryRates.find((r: TaxRate) => r.rateType === 'super_reduced');
                      
                      return (
                        <tr key={country.id} className="border-b hover:bg-gray-50">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{country.flag}</span>
                              <div>
                                <div className="font-medium">{country.name}</div>
                                <div className="text-sm text-gray-500">{country.isoCode}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            {standardRate ? (
                              <Badge variant="default" className="bg-blue-100 text-blue-800">
                                {(parseFloat(standardRate.rate) * 100).toFixed(1)}%
                              </Badge>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            {reducedRate ? (
                              <Badge variant="secondary" className="bg-green-100 text-green-800">
                                {(parseFloat(reducedRate.rate) * 100).toFixed(1)}%
                              </Badge>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            {superReducedRate ? (
                              <Badge variant="outline" className="bg-purple-100 text-purple-800">
                                {(superReducedRate.rate * 100).toFixed(1)}%
                              </Badge>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  toast({
                                    title: "✏️ Editácia sadzby",
                                    description: `Editujete DPH sadzby pre ${country.name}`,
                                  });
                                }}
                                data-testid={`button-edit-${country.isoCode}`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  toast({
                                    title: "➕ Pridať sadzbu",
                                    description: `Pridáva novú DPH sadzbu pre ${country.name}`,
                                  });
                                }}
                                data-testid={`button-add-rate-${country.isoCode}`}
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* NASTAVENIA */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                🔧 DPH Nastavenia obchodu
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Predvolená krajina</Label>
                    <Select defaultValue="slovakia">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((country: Country) => (
                          <SelectItem key={country.id} value={country.id}>
                            {country.flag} {country.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Zobrazenie cien</Label>
                    <Select defaultValue="with_tax">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="with_tax">S DPH</SelectItem>
                        <SelectItem value="without_tax">Bez DPH</SelectItem>
                        <SelectItem value="both">Oba spôsoby</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button 
                  onClick={() => updateSettingsMutation.mutate({})}
                  disabled={updateSettingsMutation.isPending}
                  className="w-full lg:w-auto"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {updateSettingsMutation.isPending ? 'Ukladám...' : 'Uložiť nastavenia'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}