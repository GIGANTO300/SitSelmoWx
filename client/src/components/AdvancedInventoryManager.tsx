import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { 
  Package, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  RefreshCw,
  Download,
  Upload,
  Settings,
  Bell,
  BarChart3,
  Users,
  Truck,
  Calendar,
  DollarSign,
  Zap,
  Target,
  ArrowUpCircle,
  ArrowDownCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  reservedStock: number;
  averageSales: number;
  lastRestocked: string;
  supplier: string;
  warehouse: string;
  category: string;
  cost: number;
  sellPrice: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock' | 'overstock';
  trend: 'up' | 'down' | 'stable';
  forecastDays: number;
}

interface InventoryStats {
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  overstockItems: number;
  totalProducts: number;
  monthlyTurnover: number;
  stockAccuracy: number;
  averageStockDays: number;
}

interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  reliability: number;
  totalOrders: number;
  activeProducts: number;
}

interface AdvancedInventoryManagerProps {
  inventory: InventoryItem[];
  stats: InventoryStats;
  suppliers: Supplier[];
  className?: string;
  onStockUpdate?: (itemId: string, newStock: number) => void;
  onReorderAlert?: (items: InventoryItem[]) => void;
  onBulkImport?: (file: File) => void;
  onBulkExport?: () => void;
}

export function AdvancedInventoryManager({
  inventory,
  stats,
  suppliers,
  className,
  onStockUpdate,
  onReorderAlert,
  onBulkImport,
  onBulkExport
}: AdvancedInventoryManagerProps) {
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showReorderAlerts, setShowReorderAlerts] = useState(false);
  const [autoReorderEnabled, setAutoReorderEnabled] = useState(false);

  const warehouses = Array.from(new Set(inventory.map(item => item.warehouse)));
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in_stock': return 'text-green-600 bg-green-100 dark:bg-green-900';
      case 'low_stock': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900';
      case 'out_of_stock': return 'text-red-600 bg-red-100 dark:bg-red-900';
      case 'overstock': return 'text-blue-600 bg-blue-100 dark:bg-blue-900';
      default: return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'in_stock': return '✅ Na sklade';
      case 'low_stock': return '⚠️ Nízka zásoba';
      case 'out_of_stock': return '❌ Vypredané';
      case 'overstock': return '📦 Prebytok';
      default: return 'Neznámy';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'down': return <TrendingDown className="w-4 h-4 text-red-600" />;
      default: return <div className="w-4 h-4 bg-gray-400 rounded-full" />;
    }
  };

  const filteredInventory = inventory.filter(item => {
    const matchesWarehouse = selectedWarehouse === 'all' || item.warehouse === selectedWarehouse;
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchesSearch = !searchTerm || 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesWarehouse && matchesStatus && matchesSearch;
  });

  const lowStockItems = inventory.filter(item => item.status === 'low_stock' || item.status === 'out_of_stock');

  const handleStockUpdate = (itemId: string, change: number) => {
    const item = inventory.find(i => i.id === itemId);
    if (item) {
      const newStock = Math.max(0, item.currentStock + change);
      onStockUpdate?.(itemId, newStock);
    }
  };

  const handleBulkReorder = () => {
    if (lowStockItems.length > 0) {
      onReorderAlert?.(lowStockItems);
    }
  };

  const calculateStockPercentage = (current: number, max: number) => {
    return Math.min(100, (current / max) * 100);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onBulkImport) {
      onBulkImport(file);
    }
  };

  return (
    <div className={cn("space-y-6", className)}>
      <Card className="border-2 border-gradient-to-r from-emerald-200 to-teal-200 dark:from-emerald-800 dark:to-teal-800">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Package className="w-5 h-5 text-emerald-600" />
            📦 Advanced Inventory Manager - BRUTÁLNA ÚROVEŇ!
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">
              💰 Celková hodnota: €{stats.totalValue.toLocaleString()}
            </Badge>
            <Badge variant="outline" className="text-xs">
              📦 {stats.totalProducts} produktov
            </Badge>
            <Badge variant="outline" className="text-xs text-red-600">
              ⚠️ {stats.lowStockItems + stats.outOfStockItems} upozornení
            </Badge>
            <Badge variant="outline" className="text-xs text-green-600">
              📈 {stats.stockAccuracy}% presnosť
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Inventory Overview Dashboard */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.totalProducts}</div>
              <div className="text-xs text-gray-600">Celkom produktov</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.lowStockItems}</div>
              <div className="text-xs text-gray-600">Nízka zásoba</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.outOfStockItems}</div>
              <div className="text-xs text-gray-600">Vypredané</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.monthlyTurnover.toFixed(1)}x</div>
              <div className="text-xs text-gray-600">Mesačný obrat</div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReorderAlerts(!showReorderAlerts)}
                className={cn(showReorderAlerts && "bg-red-100 border-red-300")}
                data-testid="toggle-reorder-alerts"
              >
                <Bell className="w-4 h-4 mr-1" />
                {showReorderAlerts ? 'Skryť' : 'Zobraziť'} upozornenia ({lowStockItems.length})
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkReorder}
                disabled={lowStockItems.length === 0}
                data-testid="bulk-reorder-button"
              >
                <RefreshCw className="w-4 h-4 mr-1" />
                Hromadné objednanie
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="file"
                accept=".csv,.xlsx"
                onChange={handleFileUpload}
                className="hidden"
                id="inventory-upload"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => document.getElementById('inventory-upload')?.click()}
                data-testid="import-button"
              >
                <Upload className="w-4 h-4 mr-1" />
                Import
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={onBulkExport}
                data-testid="export-button"
              >
                <Download className="w-4 h-4 mr-1" />
                Export
              </Button>
            </div>
          </div>

          {/* Reorder Alerts */}
          {showReorderAlerts && lowStockItems.length > 0 && (
            <Card className="border-red-200 dark:border-red-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-red-600">
                  <AlertTriangle className="w-4 h-4" />
                  🚨 Upozornenia na doplnenie zásob
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {lowStockItems.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{item.name}</div>
                      <div className="text-xs text-gray-600">
                        SKU: {item.sku} | Sklad: {item.currentStock} ks | Min: {item.minStock} ks
                      </div>
                      <div className="text-xs text-gray-600">
                        Dodávateľ: {item.supplier} | Dodacia lehota: {suppliers.find(s => s.name === item.supplier)?.leadTimeDays || 'N/A'} dní
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={cn("text-xs", getStatusColor(item.status))}>
                        {getStatusLabel(item.status)}
                      </Badge>
                      <Button size="sm" variant="outline">
                        📞 Objednať
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Filters and Search */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div>
              <Label htmlFor="search" className="text-xs">Hľadať</Label>
              <Input
                id="search"
                placeholder="Názov alebo SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-8"
                data-testid="inventory-search-input"
              />
            </div>
            
            <div>
              <Label htmlFor="warehouse" className="text-xs">Sklad</Label>
              <select
                id="warehouse"
                value={selectedWarehouse}
                onChange={(e) => setSelectedWarehouse(e.target.value)}
                className="w-full h-8 px-2 border border-gray-300 rounded text-sm"
                data-testid="warehouse-filter"
              >
                <option value="all">Všetky sklady</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse} value={warehouse}>
                    {warehouse}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="status" className="text-xs">Stav</Label>
              <select
                id="status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full h-8 px-2 border border-gray-300 rounded text-sm"
                data-testid="status-filter"
              >
                <option value="all">Všetky stavy</option>
                <option value="in_stock">Na sklade</option>
                <option value="low_stock">Nízka zásoba</option>
                <option value="out_of_stock">Vypredané</option>
                <option value="overstock">Prebytok</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button size="sm" className="h-8" data-testid="advanced-filters-button">
                <Settings className="w-3 h-3 mr-1" />
                Pokročilé filtre
              </Button>
            </div>
          </div>

          {/* Inventory Table */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-4 py-3 text-left">Produkt</th>
                    <th className="px-4 py-3 text-left">Stav</th>
                    <th className="px-4 py-3 text-left">Sklad</th>
                    <th className="px-4 py-3 text-left">Trend</th>
                    <th className="px-4 py-3 text-left">Hodnota</th>
                    <th className="px-4 py-3 text-left">Akcie</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredInventory.slice(0, 10).map((item) => {
                    const stockPercentage = calculateStockPercentage(item.currentStock, item.maxStock);
                    const totalValue = item.currentStock * item.sellPrice;
                    
                    return (
                      <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="px-4 py-3">
                          <div>
                            <div className="font-medium">{item.name}</div>
                            <div className="text-xs text-gray-600">{item.sku} | {item.category}</div>
                            <div className="text-xs text-gray-600">{item.warehouse} | {item.supplier}</div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={cn("text-xs", getStatusColor(item.status))}>
                            {getStatusLabel(item.status)}
                          </Badge>
                          <div className="mt-1">
                            <Progress value={stockPercentage} className="h-1 w-16" />
                            <div className="text-xs text-gray-600 mt-1">
                              {stockPercentage.toFixed(0)}%
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <span className="font-medium">{item.currentStock}</span>
                              <span className="text-xs text-gray-600">ks</span>
                            </div>
                            {item.reservedStock > 0 && (
                              <div className="text-xs text-yellow-600">
                                Rezervované: {item.reservedStock} ks
                              </div>
                            )}
                            <div className="text-xs text-gray-600">
                              Min: {item.minStock} | Max: {item.maxStock}
                            </div>
                            <div className="text-xs text-gray-600">
                              Predaj: {item.averageSales}/deň
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {getTrendIcon(item.trend)}
                            <div className="text-xs">
                              <div>Prognóza:</div>
                              <div className="font-medium">{item.forecastDays} dní</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <div className="font-medium">€{totalValue.toLocaleString()}</div>
                            <div className="text-xs text-gray-600">
                              Nákup: €{item.cost} | Predaj: €{item.sellPrice}
                            </div>
                            <div className="text-xs text-gray-600">
                              Marža: {((item.sellPrice - item.cost) / item.sellPrice * 100).toFixed(0)}%
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleStockUpdate(item.id, -1)}
                              disabled={item.currentStock <= 0}
                              data-testid={`decrease-stock-${item.id}`}
                            >
                              <ArrowDownCircle className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleStockUpdate(item.id, 1)}
                              data-testid={`increase-stock-${item.id}`}
                            >
                              <ArrowUpCircle className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              data-testid={`reorder-${item.id}`}
                            >
                              📞
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Supplier Management */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4" />
                🤝 Správa dodávateľov
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {suppliers.slice(0, 3).map((supplier) => (
                  <div key={supplier.id} className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{supplier.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {supplier.reliability}% spoľahlivosť
                      </Badge>
                    </div>
                    <div className="space-y-1 text-xs text-gray-600">
                      <p>Kontakt: {supplier.contactPerson}</p>
                      <p>📧 {supplier.email}</p>
                      <p>📞 {supplier.phone}</p>
                      <p>🚚 Dodacia lehota: {supplier.leadTimeDays} dní</p>
                      <p>📦 {supplier.activeProducts} aktívnych produktov</p>
                      <p>🛒 {supplier.totalOrders} objednávok</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Analytics Preview */}
          <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg">
            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              📊 Inventory Analytics
            </h4>
            <div className="text-xs text-gray-600 space-y-1">
              <p>• Priemerný čas obratu zásob: {stats.averageStockDays} dní</p>
              <p>• Mesačný obrat zásob: {stats.monthlyTurnover.toFixed(1)}x</p>
              <p>• Presnosť zásob: {stats.stockAccuracy}%</p>
              <p>• Odporúčame zamerať sa na produkty s pomalým obratom</p>
              <p>• AI odporúča automatické objednávanie pre {lowStockItems.length} produktov</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}