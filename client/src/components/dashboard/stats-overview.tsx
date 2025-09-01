import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, ShoppingCart, Eye, TrendingUp } from "lucide-react";

interface AnalyticsData {
  revenue: string;
  activeOrders: number;
  liveViewers: number;
  conversionRate: string;
}

export default function StatsOverview() {
  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics/dashboard"],
    refetchInterval: 10000, // Refresh every 10 seconds
    staleTime: 5000, // Cache for 5 seconds
    cacheTime: 20000, // Cache for 20 seconds
  });

  const stats = [
    {
      title: "Today's Revenue",
      value: analytics ? `$${analytics.revenue}` : "$0.00",
      icon: DollarSign,
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
      change: "+12.5%",
      changeLabel: "vs yesterday",
      testId: "stat-revenue"
    },
    {
      title: "Active Orders",
      value: analytics?.activeOrders ?? 0,
      icon: ShoppingCart,
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
      change: "+5",
      changeLabel: "new orders",
      testId: "stat-orders"
    },
    {
      title: "Live Viewers",
      value: analytics?.liveViewers ?? 0,
      icon: Eye,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      change: "+18",
      changeLabel: "in last 5 min",
      testId: "stat-viewers"
    },
    {
      title: "Conversion Rate",
      value: analytics ? `${analytics.conversionRate}%` : "0%",
      icon: TrendingUp,
      color: "text-chart-5",
      bgColor: "bg-chart-5/10",
      change: "+2.1%",
      changeLabel: "vs last week",
      testId: "stat-conversion"
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-muted rounded w-3/4 mb-4"></div>
                <div className="h-3 bg-muted rounded w-1/3"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title} data-testid={stat.testId}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold" data-testid={`${stat.testId}-value`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`${stat.bgColor} p-3 rounded-full`}>
                  <Icon className={`h-5 w-5 ${stat.color} ${stat.title === "Live Viewers" ? "live-pulse" : ""}`} />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <span className={`${stat.color} font-medium`}>{stat.change}</span>
                <span className="text-muted-foreground ml-2">{stat.changeLabel}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
