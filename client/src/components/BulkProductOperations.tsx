import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { 
  Package, 
  Upload, 
  Download, 
  Trash2, 
  Edit, 
  Copy, 
  Eye, 
  EyeOff,
  DollarSign,
  Tag,
  Settings,
  Zap,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Filter,
  Search,
  MoreVertical
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BulkOperation {
  id: string;
  type: 'price_update' | 'category_change' | 'status_update' | 'delete' | 'duplicate' | 'export' | 'import';
  title: string;
  description: string;
  icon: any;
  color: string;
  dangerous?: boolean;
}

interface BulkOperationResult {
  success: number;
  failed: number;
  total: number;
  errors: string[];
  processedItems: string[];
}

interface ProductSelection {
  id: string;
  name: string;
  sku: string;
  price: number;
  category: string;
  status: 'active' | 'inactive';
  selected: boolean;
}

interface BulkProductOperationsProps {
  products: ProductSelection[];
  className?: string;
  onBulkOperation?: (operation: string, selectedIds: string[], data?: any) => Promise<BulkOperationResult>;
  onProductSelection?: (selectedIds: string[]) => void;
}

export function BulkProductOperations({
  products,
  className,
  onBulkOperation,
  onProductSelection
}: BulkProductOperationsProps) {
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [lastOperation, setLastOperation] = useState<BulkOperationResult | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkCategory, setBulkCategory] = useState('');
  const [priceChangeType, setPriceChangeType] = useState<'absolute' | 'percentage'>('absolute');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bulkOperations: BulkOperation[] = [
    {
      id: 'price_update',
      type: 'price_update',
      title: '💰 Hromadná aktualizácia cien',
      description: 'Upraviť ceny vybraných produktov',
      icon: DollarSign,
      color: 'text-green-600 bg-green-100 border-green-300'
    },
    {
      id: 'category_change',
      type: 'category_change',
      title: '🏷️ Zmena kategórie',
      description: 'Presunúť produkty do inej kategórie',
      icon: Tag,
      color: 'text-blue-600 bg-blue-100 border-blue-300'
    },
    {
      id: 'status_update',
      type: 'status_update',
      title: '👁️ Zmena viditeľnosti',
      description: 'Aktivovať/deaktivovať produkty',
      icon: Eye,
      color: 'text-purple-600 bg-purple-100 border-purple-300'
    },
    {
      id: 'duplicate',
      type: 'duplicate',
      title: '📋 Duplikovať produkty',
      description: 'Vytvoriť kópie vybraných produktov',
      icon: Copy,
      color: 'text-orange-600 bg-orange-100 border-orange-300'
    },
    {
      id: 'export',
      type: 'export',
      title: '📥 Export do CSV/Excel',
      description: 'Stiahnuť dáta vybraných produktov',
      icon: Download,
      color: 'text-teal-600 bg-teal-100 border-teal-300'
    },
    {
      id: 'delete',
      type: 'delete',
      title: '🗑️ Vymazať produkty',
      description: 'Nenávratne odstrániť vybrané produkty',
      icon: Trash2,
      color: 'text-red-600 bg-red-100 border-red-300',
      dangerous: true
    }
  ];

  const categories = Array.from(new Set(products.map(p => p.category)));

  const filteredProducts = products.filter(product => {
    const matchesSearch = !searchTerm || 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || product.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = filteredProducts.map(p => p.id);
      setSelectedProducts(allIds);
      onProductSelection?.(allIds);
    } else {
      setSelectedProducts([]);
      onProductSelection?.([]);
    }
  };

  const handleProductSelect = (productId: string, checked: boolean) => {
    let newSelection: string[];
    if (checked) {
      newSelection = [...selectedProducts, productId];
    } else {
      newSelection = selectedProducts.filter(id => id !== productId);
    }
    setSelectedProducts(newSelection);
    onProductSelection?.(newSelection);
  };

  const handleBulkOperation = async (operation: BulkOperation, data?: any) => {
    if (selectedProducts.length === 0) {
      alert('Žiadne produkty nie sú vybrané!');
      return;
    }

    if (operation.dangerous) {
      const confirmed = confirm(`Ste si istí, že chcete vykonať akciu "${operation.title}" na ${selectedProducts.length} produktoch? Táto akcia je nenávratná!`);
      if (!confirmed) return;
    }

    setIsProcessing(true);
    setProcessingProgress(0);

    try {
      // Simulate processing progress
      const progressInterval = setInterval(() => {
        setProcessingProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const result = await onBulkOperation?.(operation.type, selectedProducts, data) || {
        success: selectedProducts.length,
        failed: 0,
        total: selectedProducts.length,
        errors: [],
        processedItems: selectedProducts
      };

      clearInterval(progressInterval);
      setProcessingProgress(100);
      setLastOperation(result);
      
      // Reset selection after successful operation
      if (result.success > 0) {
        setSelectedProducts([]);
        onProductSelection?.([]);
      }

    } catch (error) {
      console.error('Bulk operation failed:', error);
      setLastOperation({
        success: 0,
        failed: selectedProducts.length,
        total: selectedProducts.length,
        errors: [error instanceof Error ? error.message : 'Neznáma chyba'],
        processedItems: []
      });
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
        setProcessingProgress(0);
      }, 1000);
    }
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleBulkOperation({
        id: 'import',
        type: 'import',
        title: 'Import produktov',
        description: 'Importovať produkty zo súboru',
        icon: Upload,
        color: 'text-indigo-600 bg-indigo-100 border-indigo-300'
      }, { file });
    }
  };

  return (
    <div className={cn("space-y-6", className)}>
      <Card className="border-2 border-gradient-to-r from-violet-200 to-purple-200 dark:from-violet-800 dark:to-purple-800">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Zap className="w-5 h-5 text-violet-600" />
            ⚡ Bulk Operations - BRUTÁLNA ÚROVEŇ!
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">
              📦 {products.length} produktov celkom
            </Badge>
            <Badge variant="outline" className="text-xs">
              ✅ {selectedProducts.length} vybraných
            </Badge>
            {lastOperation && (
              <Badge variant="outline" className="text-xs text-green-600">
                ✅ Posledná operácia: {lastOperation.success}/{lastOperation.total} úspešných
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Processing Status */}
          {isProcessing && (
            <Card className="border-blue-200 dark:border-blue-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
                  <span className="font-medium">Spracovávam hromadnú operáciu...</span>
                </div>
                <Progress value={processingProgress} className="h-2" />
                <div className="text-sm text-gray-600 mt-2">
                  Spracováváme {selectedProducts.length} produktov... {processingProgress.toFixed(0)}%
                </div>
              </CardContent>
            </Card>
          )}

          {/* Operation Result */}
          {lastOperation && !isProcessing && (
            <Card className={cn("border", 
              lastOperation.failed === 0 ? "border-green-200 dark:border-green-800" : "border-yellow-200 dark:border-yellow-800"
            )}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  {lastOperation.failed === 0 ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-yellow-600" />
                  )}
                  <span className="font-medium">
                    Operácia dokončená: {lastOperation.success} úspešných, {lastOperation.failed} neúspešných
                  </span>
                </div>
                {lastOperation.errors.length > 0 && (
                  <div className="text-sm text-red-600 space-y-1">
                    <p>Chyby:</p>
                    <ul className="list-disc list-inside ml-2">
                      {lastOperation.errors.slice(0, 3).map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Rýchle akcie:</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleSelectAll(true)}
                data-testid="select-all-button"
              >
                ✅ Vybrať všetko
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleSelectAll(false)}
                data-testid="deselect-all-button"
              >
                ❌ Zrušiť výber
              </Button>
            </div>
            
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.json"
                onChange={handleFileImport}
                className="hidden"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                data-testid="import-file-button"
              >
                <Upload className="w-4 h-4 mr-1" />
                📁 Import súbor
              </Button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div>
              <Label htmlFor="bulk-search" className="text-xs">Hľadať produkty</Label>
              <Input
                id="bulk-search"
                placeholder="Názov alebo SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-8"
                data-testid="bulk-search-input"
              />
            </div>
            
            <div>
              <Label htmlFor="status-filter" className="text-xs">Stav</Label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="w-full h-8 px-2 border border-gray-300 rounded text-sm"
                data-testid="status-filter"
              >
                <option value="all">Všetky stavy</option>
                <option value="active">Aktívne</option>
                <option value="inactive">Neaktívne</option>
              </select>
            </div>

            <div>
              <Label htmlFor="category-filter" className="text-xs">Kategória</Label>
              <select
                id="category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full h-8 px-2 border border-gray-300 rounded text-sm"
                data-testid="category-filter"
              >
                <option value="all">Všetky kategórie</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                className="h-8"
                data-testid="advanced-options-button"
              >
                <Settings className="w-3 h-3 mr-1" />
                Pokročilé
              </Button>
            </div>
          </div>

          {/* Advanced Options */}
          {showAdvancedOptions && (
            <Card className="border-gray-200 dark:border-gray-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">🔧 Pokročilé nastavenia</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="bulk-price" className="text-xs">Hromadná cena</Label>
                    <div className="flex gap-2">
                      <Input
                        id="bulk-price"
                        placeholder="Nová cena..."
                        value={bulkPrice}
                        onChange={(e) => setBulkPrice(e.target.value)}
                        className="h-8"
                        data-testid="bulk-price-input"
                      />
                      <select
                        value={priceChangeType}
                        onChange={(e) => setPriceChangeType(e.target.value as any)}
                        className="h-8 px-2 border border-gray-300 rounded text-sm"
                        data-testid="price-change-type"
                      >
                        <option value="absolute">€</option>
                        <option value="percentage">%</option>
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="bulk-category" className="text-xs">Hromadná kategória</Label>
                    <select
                      id="bulk-category"
                      value={bulkCategory}
                      onChange={(e) => setBulkCategory(e.target.value)}
                      className="w-full h-8 px-2 border border-gray-300 rounded text-sm"
                      data-testid="bulk-category-select"
                    >
                      <option value="">Vybrať kategóriu...</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Bulk Operations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bulkOperations.map((operation) => {
              const IconComponent = operation.icon;
              const isDisabled = selectedProducts.length === 0 || isProcessing;
              
              return (
                <Card
                  key={operation.id}
                  className={cn(
                    "cursor-pointer transition-all duration-200 hover:shadow-lg",
                    operation.color.replace('text-', 'hover:border-').replace('bg-', '').replace('border-', 'border-'),
                    isDisabled && "opacity-50 cursor-not-allowed",
                    operation.dangerous && "border-red-300 dark:border-red-700"
                  )}
                  onClick={() => !isDisabled && handleBulkOperation(operation, {
                    price: bulkPrice,
                    category: bulkCategory,
                    priceChangeType
                  })}
                  data-testid={`bulk-operation-${operation.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <IconComponent className={cn("w-5 h-5 mt-1", operation.color.split(' ')[0])} />
                      <div className="flex-1">
                        <h3 className="font-medium text-sm mb-1">{operation.title}</h3>
                        <p className="text-xs text-gray-600 mb-3">{operation.description}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium">
                            {selectedProducts.length} produktov
                          </span>
                          {operation.dangerous && (
                            <Badge variant="outline" className="text-xs text-red-600">
                              ⚠️ Nebezpečné
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Product Selection Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="w-4 h-4" />
                📦 Výber produktov ({selectedProducts.length}/{filteredProducts.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                      <tr>
                        <th className="px-4 py-3 text-left w-12">
                          <Checkbox
                            checked={selectedProducts.length === filteredProducts.length && filteredProducts.length > 0}
                            onCheckedChange={handleSelectAll}
                            data-testid="select-all-checkbox"
                          />
                        </th>
                        <th className="px-4 py-3 text-left">Produkt</th>
                        <th className="px-4 py-3 text-left">SKU</th>
                        <th className="px-4 py-3 text-left">Cena</th>
                        <th className="px-4 py-3 text-left">Kategória</th>
                        <th className="px-4 py-3 text-left">Stav</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredProducts.slice(0, 50).map((product) => (
                        <tr
                          key={product.id}
                          className={cn(
                            "hover:bg-gray-50 dark:hover:bg-gray-800",
                            selectedProducts.includes(product.id) && "bg-blue-50 dark:bg-blue-900/20"
                          )}
                        >
                          <td className="px-4 py-3">
                            <Checkbox
                              checked={selectedProducts.includes(product.id)}
                              onCheckedChange={(checked) => handleProductSelect(product.id, checked as boolean)}
                              data-testid={`select-product-${product.id}`}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium">{product.name}</div>
                          </td>
                          <td className="px-4 py-3 text-gray-600">{product.sku}</td>
                          <td className="px-4 py-3 font-medium">€{product.price.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="text-xs">
                              {product.category}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              className={cn(
                                "text-xs",
                                product.status === 'active'
                                  ? "bg-green-100 text-green-800 dark:bg-green-900"
                                  : "bg-gray-100 text-gray-800 dark:bg-gray-800"
                              )}
                            >
                              {product.status === 'active' ? '✅ Aktívny' : '❌ Neaktívny'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {filteredProducts.length > 50 && (
                <div className="mt-3 text-center text-sm text-gray-600">
                  Zobrazených prvých 50 z {filteredProducts.length} produktov.
                  Použite filtre pre spresnenie výberu.
                </div>
              )}
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}