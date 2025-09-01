import { useQuery } from "@tanstack/react-query";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, DollarSign, ShoppingCart } from "lucide-react";

interface PerformanceData {
  revenue: {
    current: number;
    previous: number;
    change: number;
    trend: 'up' | 'down' | 'stable';
  };
  orders: {
    current: number;
    previous: number;
    change: number;
    trend: 'up' | 'down' | 'stable';
  };
  conversion: {
    current: number;
    target: number;
    performance: number; // percentage of target achieved
  };
  overallMood: 'positive' | 'neutral' | 'negative';
}

export default function PerformanceWidget() {
  const { data: performance, isLoading } = useQuery<PerformanceData>({
    queryKey: ["/api/analytics/performance"],
    refetchInterval: 20000, // Refresh every 20 seconds
    staleTime: 10000, // Cache for 10 seconds
    cacheTime: 40000, // Cache for 40 seconds
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 bg-gray-200 rounded w-16"></div>
              <div className="h-6 bg-gray-200 rounded w-20"></div>
              <div className="h-3 bg-gray-200 rounded w-24"></div>
            </div>
          ))}
        </div>
        <div className="h-2 bg-gray-200 rounded"></div>
      </div>
    );
  }

  const performanceData = performance || {
    revenue: {
      current: 2847.50,
      previous: 2456.30,
      change: 15.9,
      trend: 'up' as const
    },
    orders: {
      current: 23,
      previous: 19,
      change: 21.1,
      trend: 'up' as const  
    },
    conversion: {
      current: 3.4,
      target: 4.0,
      performance: 85
    },
    overallMood: 'positive' as const
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'down': return <TrendingDown className="w-4 h-4 text-red-500" />;
      default: return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up': return 'text-green-500';
      case 'down': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return 'text-green-500';
    if (performance >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <div className="space-y-4">
      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <DollarSign className="w-3 h-3" />
            Tržby dnes
          </div>
          <div className="font-bold text-lg" data-testid="performance-revenue">
            €{performanceData.revenue.current.toFixed(2)}
          </div>
          <div className="flex items-center gap-1 text-xs">
            {getTrendIcon(performanceData.revenue.trend)}
            <span className={getTrendColor(performanceData.revenue.trend)} data-testid="revenue-change">
              {performanceData.revenue.change > 0 ? '+' : ''}{performanceData.revenue.change}%
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <ShoppingCart className="w-3 h-3" />
            Objednávky
          </div>
          <div className="font-bold text-lg" data-testid="performance-orders">
            {performanceData.orders.current}
          </div>
          <div className="flex items-center gap-1 text-xs">
            {getTrendIcon(performanceData.orders.trend)}
            <span className={getTrendColor(performanceData.orders.trend)} data-testid="orders-change">
              {performanceData.orders.change > 0 ? '+' : ''}{performanceData.orders.change}%
            </span>
          </div>
        </div>
      </div>

      {/* Conversion target */}
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span>Konverzný cieľ</span>
          <span className={getPerformanceColor(performanceData.conversion.performance)}>
            <span data-testid="conversion-current">{performanceData.conversion.current}%</span>
            {' / '}
            <span data-testid="conversion-target">{performanceData.conversion.target}%</span>
          </span>
        </div>
        <Progress 
          value={performanceData.conversion.performance} 
          className="h-3"
          data-testid="conversion-progress"
        />
        <div className="text-xs text-gray-500 mt-1">
          <span data-testid="conversion-performance">{performanceData.conversion.performance}%</span> z cieľa
        </div>
      </div>

      {/* Performance status */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Výkonnosť:</span>
        <Badge 
          variant={performanceData.overallMood === 'positive' ? 'default' : 
                  performanceData.overallMood === 'neutral' ? 'secondary' : 'destructive'}
          data-testid="performance-mood-badge"
        >
          {performanceData.overallMood === 'positive' ? 'Výborná' :
           performanceData.overallMood === 'neutral' ? 'Priemerná' : 'Pod očakávaním'}
        </Badge>
      </div>
    </div>
  );
}