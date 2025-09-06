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
  Search,
  ChevronUp,
  ChevronDown,
  Filter,
  X,
  Eye,
  Database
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
  
  // NEW: Advanced table functionality
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<'name' | 'isoCode' | 'standardRate'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingCountry, setEditingCountry] = useState<Country | null>(null);
  
  // EDIT FORM STATE - pre ukladanie hodnôt z formulára
  const [editFormValues, setEditFormValues] = useState({
    standardRate: '',
    reducedRate: '',
    superReducedRate: ''
  });

  // ADD FORM STATE - pre pridanie novej DPH sadzby
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [addFormValues, setAddFormValues] = useState({
    countryCode: '',
    countryName: '',
    standardRate: '',
    reducedRate: '',
    superReducedRate: ''
  });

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
        // FIXED: Response should be properly typed result from API
        const result = {
          priceWithoutTax: (response as any).amount || testPrice,
          taxAmount: (response as any).taxAmount || 0,
          priceWithTax: (response as any).priceIncludingTax || testPrice,
          appliedRate: 0.20,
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

  // MUTATION PRE EDITÁCIU DPH SADZIEB - NOVÁ FUNKCIONALITA!
  const updateTaxRateMutation = useMutation({
    mutationFn: async ({ countryId, standardRate, reducedRate, superReducedRate }: {
      countryId: string;
      standardRate: number;
      reducedRate: number; 
      superReducedRate: number;
    }) => {
      console.log(`📤 Sending tax rate update:`, { countryId, standardRate, reducedRate, superReducedRate });
      
      const response = await apiRequest("PUT", `/api/taxes/${countryId}`, {
        standardRate,
        reducedRate,
        superReducedRate
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.message || 'Failed to update tax rates');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log(`✅ Tax rate updated successfully:`, data);
      
      // Invalidate cache to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/taxes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/taxes/countries'] });
      
      toast({
        title: "✅ DPH sadzby uložené!",
        description: `Nové sadzby pre ${editingCountry?.name} boli úspešne uložené.`,
      });
      
      closeEditModal();
    },
    onError: (error) => {
      console.error(`❌ Tax rate update failed:`, error);
      toast({
        title: "❌ Chyba pri ukladaní",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // MUTATION PRE PRIDANIE NOVEJ DPH SADZBY 
  const addTaxRateMutation = useMutation({
    mutationFn: async ({ countryCode, countryName, standardRate, reducedRate, superReducedRate }: {
      countryCode: string;
      countryName: string;
      standardRate: number;
      reducedRate: number;
      superReducedRate: number;
    }) => {
      console.log(`📤 Adding new tax rate:`, { countryCode, countryName, standardRate, reducedRate, superReducedRate });
      
      const response = await apiRequest("POST", "/api/taxes", {
        id: countryCode,
        name: `DPH ${countryName}`, 
        countryId: countryCode,
        standardRate,
        reducedRate,
        superReducedRate,
        enabled: true,
        rateType: 'standard'
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.message || 'Failed to add tax rate');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log(`✅ Tax rate added successfully:`, data);
      
      // Invalidate cache to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/taxes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/taxes/countries'] });
      
      toast({
        title: "✅ Nová DPH sadzba pridaná!",
        description: `Sadzba pre ${addFormValues.countryName} bola úspešne vytvorená.`,
      });
      
      closeAddModal();
    },
    onError: (error) => {
      console.error(`❌ Adding tax rate failed:`, error);
      toast({
        title: "❌ Chyba pri pridávaní",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // SMART FILTERING - priorita ISO kód, potom názov krajiny
  const filteredAndSortedCountries = countries
    .filter((country: Country) => {
      if (!searchQuery || searchQuery.trim() === '') return true;
      
      const query = searchQuery.toLowerCase().trim();
      const countryName = (country.name || '').toLowerCase();
      const countryIso = (country.isoCode || '').toLowerCase();
      
      // SMART LOGIC: Ak query je 2-3 znaky, priorita ISO kód
      if (query.length <= 3) {
        // Pre krátke query (SK, US, DE...) hľadaj presne v ISO alebo na začiatku názvu
        const exactIsoMatch = countryIso === query;
        const nameStartsWithQuery = countryName.startsWith(query);
        const match = exactIsoMatch || nameStartsWithQuery;
        
        console.log(`🎯 Smart search: query="${query}", country="${country.name}" (${country.isoCode}), exactISO=${exactIsoMatch}, nameStarts=${nameStartsWithQuery}, match=${match}`);
        return match;
      } else {
        // Pre dlhšie query hľadaj všade v názve
        const match = countryName.includes(query) || countryIso.includes(query);
        console.log(`🔍 Normal search: query="${query}", country="${country.name}" (${country.isoCode}), match=${match}`);
        return match;
      }
    })
    .sort((a: Country, b: Country) => {
      let aValue: string | number = '';
      let bValue: string | number = '';
      
      switch (sortBy) {
        case 'name':
          aValue = a.name;
          bValue = b.name;
          break;
        case 'isoCode':
          aValue = a.isoCode;
          bValue = b.isoCode;
          break;
        case 'standardRate':
          const aRate = taxRates.find((r: TaxRate) => r.countryId === a.id && r.rateType === 'standard');
          const bRate = taxRates.find((r: TaxRate) => r.countryId === b.id && r.rateType === 'standard');
          aValue = aRate ? parseFloat(aRate.rate) : 0;
          bValue = bRate ? parseFloat(bRate.rate) : 0;
          break;
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  // PAGINATION
  const totalPages = Math.ceil(filteredAndSortedCountries.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCountries = filteredAndSortedCountries.slice(startIndex, startIndex + itemsPerPage);

  // SORTING HANDLER
  const handleSort = (field: 'name' | 'isoCode' | 'standardRate') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1); // Reset to first page when sorting
  };

  // EDIT MODAL HANDLERS
  const openEditModal = (country: Country) => {
    setEditingCountry(country);
    setShowEditModal(true);
    
    // Inicializuj form values s aktuálnymi hodnotami
    setEditFormValues({
      standardRate: '20',  // default values - v budúcnosti z databázy
      reducedRate: '10',
      superReducedRate: '5'
    });
  };

  const closeEditModal = () => {
    setEditingCountry(null);
    setShowEditModal(false);
    setEditFormValues({
      standardRate: '',
      reducedRate: '',
      superReducedRate: ''
    });
  };

  // HANDLER PRE ULOŽENIE ZMIEN - SKUTOČNÝ!
  const handleSaveChanges = () => {
    if (!editingCountry) return;
    
    const { standardRate, reducedRate, superReducedRate } = editFormValues;
    
    // Validácia
    if (!standardRate || !reducedRate || !superReducedRate) {
      toast({
        title: "❌ Chýbajú údaje",
        description: "Vyplň všetky DPH sadzby.",
        variant: "destructive",
      });
      return;
    }
    
    // Volanie mutation
    updateTaxRateMutation.mutate({
      countryId: editingCountry.isoCode,
      standardRate: parseFloat(standardRate),
      reducedRate: parseFloat(reducedRate),
      superReducedRate: parseFloat(superReducedRate)
    });
  };

  // ADD MODAL HANDLERS
  const openAddModal = () => {
    setShowAddModal(true);
    setAddFormValues({
      countryCode: '',
      countryName: '',
      standardRate: '20',
      reducedRate: '10', 
      superReducedRate: '5'
    });
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setAddFormValues({
      countryCode: '',
      countryName: '',
      standardRate: '',
      reducedRate: '',
      superReducedRate: ''
    });
  };

  // HANDLER PRE PRIDANIE NOVEJ SADZBY
  const handleAddTaxRate = () => {
    const { countryCode, countryName, standardRate, reducedRate, superReducedRate } = addFormValues;
    
    // Validácia
    if (!countryCode || !countryName || !standardRate || !reducedRate || !superReducedRate) {
      toast({
        title: "❌ Chýbajú údaje",
        description: "Vyplň všetky povinné polia.",
        variant: "destructive",
      });
      return;
    }

    // Kontrola či kód už neexistuje
    const existingCountry = countries.find(c => c.isoCode.toLowerCase() === countryCode.toUpperCase());
    if (existingCountry) {
      toast({
        title: "❌ Krajina už existuje",
        description: `Krajina s kódom ${countryCode.toUpperCase()} už má nastavené DPH sadzby.`,
        variant: "destructive",
      });
      return;
    }
    
    // Volanie mutation
    addTaxRateMutation.mutate({
      countryCode: countryCode.toUpperCase(),
      countryName,
      standardRate: parseFloat(standardRate),
      reducedRate: parseFloat(reducedRate),
      superReducedRate: parseFloat(superReducedRate)
    });
  };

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
                  <p className="text-2xl font-bold">{filteredAndSortedCountries?.length || 0}</p>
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
                          <span>DPH ({((taxCalculation.appliedRate || 0) * 100).toFixed(1)}%):</span>
                          <span className="font-mono font-semibold">€{(taxCalculation.taxAmount || 0).toFixed(2)}</span>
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
                onClick={openAddModal}
                data-testid="button-add-tax-rate"
              >
                <Plus className="w-4 h-4 mr-2" />
                Pridať sadzbu
              </Button>
            </CardHeader>
            <CardContent>
              {/* ADVANCED SEARCH AND CONTROLS */}
              <div className="mb-6 space-y-4">
                <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
                  {/* Search */}
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Hľadať krajinu alebo ISO kód..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="pl-10"
                      data-testid="input-country-search"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setCurrentPage(1);
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        data-testid="button-clear-search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  
                  {/* Items per page */}
                  <div className="flex items-center gap-2">
                    <Label className="text-sm">Zobraz:</Label>
                    <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                      setItemsPerPage(parseInt(value));
                      setCurrentPage(1);
                    }}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Results info */}
                <div className="text-sm text-gray-600">
                  Zobrazené: {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredAndSortedCountries.length)} z {filteredAndSortedCountries.length} krajín
                  {searchQuery && (
                    <span className="ml-2">
                      (filtrované z {countries.length} celkových krajín)
                    </span>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left p-3">
                        <button 
                          onClick={() => handleSort('name')}
                          className="flex items-center gap-1 hover:text-blue-600 font-semibold"
                          data-testid="sort-by-country"
                        >
                          Krajina
                          {sortBy === 'name' && (
                            sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </th>
                      <th className="text-left p-3">
                        <button 
                          onClick={() => handleSort('isoCode')}
                          className="flex items-center gap-1 hover:text-blue-600 font-semibold"
                          data-testid="sort-by-iso"
                        >
                          ISO
                          {sortBy === 'isoCode' && (
                            sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </th>
                      <th className="text-left p-3">
                        <button 
                          onClick={() => handleSort('standardRate')}
                          className="flex items-center gap-1 hover:text-blue-600 font-semibold"
                          data-testid="sort-by-standard-rate"
                        >
                          Štandardná
                          {sortBy === 'standardRate' && (
                            sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </th>
                      <th className="text-left p-3 font-semibold">Znížená</th>
                      <th className="text-left p-3 font-semibold">Super znížená</th>
                      <th className="text-left p-3 font-semibold">Akcie</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCountries.map((country: Country) => {
                      // FIXED: Use country tax rates that came from backend API
                      // Backend already merged countries with their tax rates
                      const standardRateValue = country.standardRate;
                      const reducedRateValue = country.reducedRate;
                      const superReducedRateValue = country.superReducedRate;
                      
                      return (
                        <tr key={country.id} className="border-b hover:bg-gray-50">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">{country.flag}</span>
                              <div>
                                <div className="font-medium">{country.name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">
                              {country.isoCode}
                            </code>
                          </td>
                          <td className="p-3">
                            {standardRateValue !== undefined && standardRateValue !== null ? (
                              <Badge variant="default" className="bg-blue-100 text-blue-800">
                                {standardRateValue}%
                              </Badge>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            {reducedRateValue !== undefined && reducedRateValue !== null ? (
                              <Badge variant="secondary" className="bg-green-100 text-green-800">
                                {reducedRateValue}%
                              </Badge>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            {superReducedRateValue !== undefined && superReducedRateValue !== null ? (
                              <Badge variant="outline" className="bg-purple-100 text-purple-800">
                                {superReducedRateValue}%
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
                                onClick={() => openEditModal(country)}
                                data-testid={`button-edit-${country.isoCode}`}
                                title={`Editovať DPH sadzby pre ${country.name}`}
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
                
                {/* PAGINATION */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-6 pt-4 border-t">
                    <div className="text-sm text-gray-600">
                      Strana {currentPage} z {totalPages}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        data-testid="button-prev-page"
                      >
                        Predchádzajúca
                      </Button>
                      
                      {/* Page numbers */}
                      <div className="flex gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          const pageNumber = currentPage <= 3 
                            ? i + 1
                            : currentPage >= totalPages - 2
                              ? totalPages - 4 + i
                              : currentPage - 2 + i;
                          
                          if (pageNumber < 1 || pageNumber > totalPages) return null;
                          
                          return (
                            <Button
                              key={pageNumber}
                              variant={pageNumber === currentPage ? "default" : "outline"}
                              size="sm"
                              onClick={() => setCurrentPage(pageNumber)}
                              className="w-10"
                              data-testid={`button-page-${pageNumber}`}
                            >
                              {pageNumber}
                            </Button>
                          );
                        })}
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        data-testid="button-next-page"
                      >
                        Ďalšia
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PRAVIDLÁ TAB - TAX RULE GROUPS MANAGEMENT */}
        <TabsContent value="rules" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                ⚙️ Tax Rule Groups
              </CardTitle>
              <Button 
                onClick={() => {
                  toast({
                    title: "🚧 Vo vývoji",
                    description: "Tax Rule Groups management bude dostupný čoskoro",
                  });
                }}
                data-testid="button-add-rule-group"
              >
                <Plus className="w-4 h-4 mr-2" />
                Pridať skupinu pravidiel
              </Button>
            </CardHeader>
            <CardContent>
              {/* TAX RULE GROUPS LIST */}
              <div className="space-y-4">
                <div className="grid gap-4">
                  {/* Example rule groups - will be loaded from API */}
                  <div className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">SK Standard DPH</h3>
                        <p className="text-sm text-gray-600">Slovenské štandardné DPH pravidlá</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>3 pravidlá</span>
                          <span className="px-2 py-1 bg-green-100 text-green-800 rounded">Aktívne</span>
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">Východzí</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" title="Editovať skupinu">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline" title="Zobraziť pravidlá">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">EU VAT Rules</h3>
                        <p className="text-sm text-gray-600">Európske DPH pravidlá pre všetky krajiny EÚ</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>27 pravidiel</span>
                          <span className="px-2 py-1 bg-green-100 text-green-800 rounded">Aktívne</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" title="Editovať skupinu">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline" title="Zobraziť pravidlá">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4 opacity-60">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">Knihy & Noviny</h3>
                        <p className="text-sm text-gray-600">Špeciálne pravidlá pre tlačoviny a knihy</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>5 pravidiel</span>
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded">Neaktívne</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" title="Editovať skupinu">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline" title="Zobraziť pravidlá">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                  <Database className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <div className="space-y-2">
                    <p className="font-medium">PrestaShop-kompatibilné Tax Rule Groups</p>
                    <p className="text-sm">
                      Vytvárajte komplexné DPH pravidlá pre rôzne krajiny, regióny a PSČ.<br/>
                      Pravidlá sa potom priradia k produktom alebo kategóriám.
                    </p>
                    <div className="mt-4 text-xs text-gray-400">
                      <strong>Hierarchia:</strong> Tax Rule Group → Tax Rules (krajina + región + PSČ) → Tax Rate (%)
                    </div>
                  </div>
                </div>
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

      {/* EDIT MODAL */}
      {showEditModal && editingCountry && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={closeEditModal}>
          <div 
            className="bg-white rounded-lg p-6 w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Edit className="w-5 h-5" />
                Editácia DPH sadzieb
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeEditModal}
                data-testid="button-close-modal"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <span className="text-2xl">{editingCountry.flag}</span>
                <div>
                  <div className="font-medium">{editingCountry.name}</div>
                  <div className="text-sm text-gray-500">ISO: {editingCountry.isoCode}</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Štandardná DPH sadzba (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editFormValues.standardRate}
                    onChange={(e) => setEditFormValues({...editFormValues, standardRate: e.target.value})}
                    placeholder="20.0"
                    data-testid="input-standard-rate"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Znížená DPH sadzba (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editFormValues.reducedRate}
                    onChange={(e) => setEditFormValues({...editFormValues, reducedRate: e.target.value})}
                    placeholder="10.0"
                    data-testid="input-reduced-rate"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Super znížená DPH sadzba (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={editFormValues.superReducedRate}
                    onChange={(e) => setEditFormValues({...editFormValues, superReducedRate: e.target.value})}
                    placeholder="5.0"
                    data-testid="input-super-reduced-rate"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button 
                  onClick={handleSaveChanges}
                  disabled={updateTaxRateMutation.isPending}
                  className="flex-1"
                  data-testid="button-save-rates"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {updateTaxRateMutation.isPending ? 'Ukladám...' : 'Uložiť zmeny'}
                </Button>
                <Button
                  variant="outline"
                  onClick={closeEditModal}
                  data-testid="button-cancel-edit"
                >
                  Zrušiť
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD MODAL PRE PRIDANIE NOVEJ DPH SADZBY */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={closeAddModal}>
          <div 
            className="bg-white rounded-lg p-6 w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Pridanie novej DPH sadzby
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeAddModal}
                data-testid="button-close-add-modal"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>ISO kód krajiny*</Label>
                  <Input
                    type="text"
                    value={addFormValues.countryCode}
                    onChange={(e) => setAddFormValues({...addFormValues, countryCode: e.target.value.toUpperCase()})}
                    placeholder="SK, US, DE..."
                    maxLength={3}
                    data-testid="input-add-country-code"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Názov krajiny*</Label>
                  <Input
                    type="text"
                    value={addFormValues.countryName}
                    onChange={(e) => setAddFormValues({...addFormValues, countryName: e.target.value})}
                    placeholder="Slovenská republika"
                    data-testid="input-add-country-name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Štandardná DPH sadzba (%)*</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={addFormValues.standardRate}
                    onChange={(e) => setAddFormValues({...addFormValues, standardRate: e.target.value})}
                    placeholder="20.0"
                    data-testid="input-add-standard-rate"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Znížená DPH sadzba (%)*</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={addFormValues.reducedRate}
                    onChange={(e) => setAddFormValues({...addFormValues, reducedRate: e.target.value})}
                    placeholder="10.0"
                    data-testid="input-add-reduced-rate"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Super znížená DPH sadzba (%)*</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={addFormValues.superReducedRate}
                    onChange={(e) => setAddFormValues({...addFormValues, superReducedRate: e.target.value})}
                    placeholder="5.0"
                    data-testid="input-add-super-reduced-rate"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button 
                  onClick={handleAddTaxRate}
                  disabled={addTaxRateMutation.isPending}
                  className="flex-1"
                  data-testid="button-save-add"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {addTaxRateMutation.isPending ? 'Pridávam...' : 'Pridať sadzbu'}
                </Button>
                <Button
                  variant="outline"
                  onClick={closeAddModal}
                  data-testid="button-cancel-add"
                >
                  Zrušiť
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}