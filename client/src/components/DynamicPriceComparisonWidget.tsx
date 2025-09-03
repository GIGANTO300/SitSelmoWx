import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Percent, 
  Target, 
  AlertTriangle,
  CheckCircle,
  Info,
  Calculator
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PriceData {
  basePrice: number;
  currentPrice: number;
  livePrice?: number;
  wholesalePrice?: number;
  competitorPrices: Array<{
    name: string;
    price: number;
    url?: string;
  }>;
  historicalPrices: Array<{
    date: string;
    price: number;
  }>;
}

interface DynamicPriceComparisonWidgetProps {
  priceData: PriceData;
  productName: string;
  currency?: string;
  className?: string;
  onPriceChange?: (newPrice: number) => void;
}

export function DynamicPriceComparisonWidget({
  priceData,
  productName,
  currency = '€',
  className,
  onPriceChange
}: DynamicPriceComparisonWidgetProps) {
  const [simulatedPrice, setSimulatedPrice] = useState(priceData.currentPrice);
  const [priceHistory, setPriceHistory] = useState(priceData.historicalPrices);
  const [showCalculator, setShowCalculator] = useState(false);

  // Calculate price statistics
  const lowestCompetitorPrice = Math.min(...priceData.competitorPrices.map(c => c.price));
  const highestCompetitorPrice = Math.max(...priceData.competitorPrices.map(c => c.price));
  const averageCompetitorPrice = priceData.competitorPrices.reduce((sum, c) => sum + c.price, 0) / priceData.competitorPrices.length;
  
  const priceAdvantage = ((averageCompetitorPrice - simulatedPrice) / averageCompetitorPrice * 100);
  const marginAnalysis = ((simulatedPrice - (priceData.wholesalePrice || 0)) / simulatedPrice * 100);
  
  const getPriceStatus = (price: number) => {
    if (price < lowestCompetitorPrice) return { status: 'excellent', color: 'green', icon: CheckCircle };
    if (price <= averageCompetitorPrice) return { status: 'good', color: 'blue', icon: Info };
    if (price <= highestCompetitorPrice) return { status: 'warning', color: 'yellow', icon: AlertTriangle };
    return { status: 'high', color: 'red', icon: AlertTriangle };
  };

  const currentStatus = getPriceStatus(simulatedPrice);

  const handlePriceSimulation = (newPrice: string) => {
    const price = parseFloat(newPrice) || 0;
    setSimulatedPrice(price);
    onPriceChange?.(price);
  };

  const getRecommendedPrice = () => {
    // Strategic pricing: slightly below average competitor but above lowest
    const strategicPrice = averageCompetitorPrice * 0.95;
    const minimumPrice = (priceData.wholesalePrice || 0) * 1.3; // 30% markup minimum
    return Math.max(strategicPrice, minimumPrice);
  };

  const applyRecommendedPrice = () => {
    const recommended = getRecommendedPrice();
    setSimulatedPrice(recommended);
    onPriceChange?.(recommended);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <Card className="border-2 border-gradient-to-r from-green-200 to-blue-200 dark:from-green-800 dark:to-blue-800">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <DollarSign className="w-5 h-5 text-green-600" />
            💰 Dynamic Price Analysis - BRUTÁLNA ÚROVEŇ!
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge 
              variant="outline" 
              className={cn(
                "text-xs",
                currentStatus.color === 'green' && "border-green-500 text-green-700",
                currentStatus.color === 'blue' && "border-blue-500 text-blue-700",
                currentStatus.color === 'yellow' && "border-yellow-500 text-yellow-700",
                currentStatus.color === 'red' && "border-red-500 text-red-700"
              )}
            >
              <currentStatus.icon className="w-3 h-3 mr-1" />
              {currentStatus.status === 'excellent' && '🎯 Výborná cena'}
              {currentStatus.status === 'good' && '✅ Dobrá cena'}
              {currentStatus.status === 'warning' && '⚠️ Vysoká cena'}
              {currentStatus.status === 'high' && '🚨 Príliš vysoká'}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {priceAdvantage > 0 ? '📈' : '📉'} {Math.abs(priceAdvantage).toFixed(1)}% vs konkurencia
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Current Price Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Target className="w-4 h-4" />
                💵 Aktuálna analýza ceny
              </h3>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-sm">Vaša cena:</span>
                  <span className="font-bold text-lg text-blue-600">
                    {currency}{simulatedPrice.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between items-center p-2">
                  <span className="text-sm text-gray-600">Najnižšia konkurencia:</span>
                  <span className="font-semibold text-green-600">
                    {currency}{lowestCompetitorPrice.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between items-center p-2">
                  <span className="text-sm text-gray-600">Priemerná konkurencia:</span>
                  <span className="font-semibold">
                    {currency}{averageCompetitorPrice.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between items-center p-2">
                  <span className="text-sm text-gray-600">Najvyššia konkurencia:</span>
                  <span className="font-semibold text-red-600">
                    {currency}{highestCompetitorPrice.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Calculator className="w-4 h-4" />
                📊 Marža a výhodnosť
              </h3>
              
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm">Konkurenčná výhoda:</span>
                    <span className={cn(
                      "font-semibold",
                      priceAdvantage > 0 ? "text-green-600" : "text-red-600"
                    )}>
                      {priceAdvantage > 0 ? '+' : ''}{priceAdvantage.toFixed(1)}%
                    </span>
                  </div>
                  <Progress 
                    value={Math.max(0, Math.min(100, 50 + priceAdvantage))} 
                    className="h-2"
                  />
                </div>

                {priceData.wholesalePrice && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Marža:</span>
                      <span className={cn(
                        "font-semibold",
                        marginAnalysis > 20 ? "text-green-600" : "text-yellow-600"
                      )}>
                        {marginAnalysis.toFixed(1)}%
                      </span>
                    </div>
                    <Progress 
                      value={Math.min(100, marginAnalysis)} 
                      className="h-2"
                    />
                  </div>
                )}

                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
                    <p><strong>Odporúčaná cena:</strong> {currency}{getRecommendedPrice().toFixed(2)}</p>
                    <p className="text-xs">Optimálny pomer marže a konkurencieschopnosti</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Price Simulator */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-base flex items-center gap-2">
                🎮 Price Simulator
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCalculator(!showCalculator)}
                data-testid="toggle-calculator-button"
              >
                <Calculator className="w-4 h-4 mr-1" />
                {showCalculator ? 'Skryť' : 'Kalkulačka'}
              </Button>
            </div>

            {showCalculator && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-2">
                  <Label htmlFor="price-simulator">Simulácia ceny ({currency})</Label>
                  <Input
                    id="price-simulator"
                    type="number"
                    step="0.01"
                    value={simulatedPrice}
                    onChange={(e) => handlePriceSimulation(e.target.value)}
                    placeholder="Zadajte cenu pre simuláciu"
                    data-testid="price-simulator-input"
                  />
                </div>
                <div className="space-y-2 flex flex-col justify-end">
                  <Button
                    onClick={applyRecommendedPrice}
                    variant="outline"
                    size="sm"
                    className="w-full"
                    data-testid="apply-recommended-price-button"
                  >
                    🎯 Použiť odporúčanú cenu
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Competitor Comparison */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-base mb-3 flex items-center gap-2">
              🏪 Porovnanie s konkurenciou
            </h3>
            <div className="space-y-2">
              {priceData.competitorPrices.map((competitor, index) => {
                const difference = ((simulatedPrice - competitor.price) / competitor.price * 100);
                return (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">{competitor.name}</span>
                      {competitor.url && (
                        <a
                          href={competitor.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline"
                        >
                          🔗 odkaz
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">
                        {currency}{competitor.price.toFixed(2)}
                      </span>
                      <Badge 
                        variant="outline"
                        className={cn(
                          "text-xs",
                          difference < 0 ? "text-green-600" : "text-red-600"
                        )}
                      >
                        {difference < 0 ? (
                          <TrendingDown className="w-3 h-3 mr-1" />
                        ) : (
                          <TrendingUp className="w-3 h-3 mr-1" />
                        )}
                        {Math.abs(difference).toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="border-t pt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handlePriceSimulation((lowestCompetitorPrice - 0.01).toString())}
              data-testid="match-lowest-price-button"
            >
              🎯 Podbiť najnižšiu
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handlePriceSimulation(averageCompetitorPrice.toString())}
              data-testid="match-average-price-button"
            >
              📊 Priemerná cena
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handlePriceSimulation(priceData.basePrice.toString())}
              data-testid="reset-base-price-button"
            >
              🔄 Reset na základnú
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}