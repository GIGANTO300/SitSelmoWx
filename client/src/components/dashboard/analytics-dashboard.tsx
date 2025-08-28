import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OrderWithDetails, LiveStream } from "@shared/schema";

export default function AnalyticsDashboard() {
  const { data: orders = [], isLoading: ordersLoading } = useQuery<OrderWithDetails[]>({
    queryKey: ["/api/orders"],
  });

  const { data: streams = [], isLoading: streamsLoading } = useQuery<LiveStream[]>({
    queryKey: ["/api/live-streams"],
  });

  // Calculate sales by platform
  const salesByPlatform = orders.reduce((acc, order) => {
    const platform = order.platform || "direct";
    acc[platform] = (acc[platform] || 0) + parseFloat(order.totalAmount);
    return acc;
  }, {} as Record<string, number>);

  const totalSales = Object.values(salesByPlatform).reduce((sum, sales) => sum + sales, 0);

  // Mock customer activities for demonstration
  const customerActivities = [
    {
      id: "1",
      message: "5 new customers joined from Facebook Live",
      time: "2 minutes ago",
      type: "new-customers",
      color: "text-chart-2"
    },
    {
      id: "2", 
      message: "Order payment confirmed",
      time: "5 minutes ago",
      type: "payment",
      color: "text-chart-3"
    },
    {
      id: "3",
      message: "12 viewers asking about dress01",
      time: "8 minutes ago", 
      type: "engagement",
      color: "text-blue-600"
    },
    {
      id: "4",
      message: "Low stock alert: shoes02",
      time: "15 minutes ago",
      type: "inventory",
      color: "text-chart-4"
    }
  ];

  const isLoading = ordersLoading || streamsLoading;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Sales Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="flex justify-between mb-2">
                    <div className="h-4 bg-muted rounded w-24"></div>
                    <div className="h-4 bg-muted rounded w-16"></div>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="h-2 bg-muted-foreground/20 rounded-full"></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="flex items-center space-x-3 p-3 bg-muted/30 rounded-lg">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full"></div>
                    <div className="flex-1 space-y-1">
                      <div className="h-4 bg-muted-foreground/20 rounded w-3/4"></div>
                      <div className="h-3 bg-muted-foreground/20 rounded w-1/3"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Sales Analytics */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(salesByPlatform).length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No sales data available yet. Start selling to see analytics.
              </div>
            ) : (
              Object.entries(salesByPlatform).map(([platform, sales]) => {
                const percentage = totalSales > 0 ? (sales / totalSales) * 100 : 0;
                const platformColors = {
                  facebook: "bg-blue-600",
                  instagram: "bg-pink-500", 
                  tiktok: "bg-black",
                  direct: "bg-chart-2"
                };
                
                return (
                  <div key={platform} data-testid={`analytics-platform-${platform}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground capitalize">
                        {platform === "direct" ? "Direct Messages" : `${platform} Live`}
                      </span>
                      <span className="font-medium" data-testid={`analytics-sales-${platform}`}>
                        ${sales.toFixed(2)}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 mt-1">
                      <div 
                        className={`h-2 rounded-full ${platformColors[platform as keyof typeof platformColors]}`}
                        style={{ width: `${percentage}%` }}
                        data-testid={`analytics-bar-${platform}`}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Customer Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {customerActivities.map((activity) => (
              <div 
                key={activity.id} 
                className="flex items-center space-x-3 p-3 bg-muted/30 rounded-lg"
                data-testid={`activity-${activity.id}`}
              >
                <div className={`w-2 h-2 rounded-full bg-current ${activity.color}`}></div>
                <div className="flex-1">
                  <p className="text-sm" data-testid={`activity-message-${activity.id}`}>
                    {activity.message}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid={`activity-time-${activity.id}`}>
                    {activity.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
