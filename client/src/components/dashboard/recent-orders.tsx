import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { OrderWithDetails } from "@shared/schema";
import { ShoppingBag } from "lucide-react";
import { Link } from "wouter";

const statusColors = {
  pending: "bg-yellow-500",
  processing: "bg-blue-500", 
  shipped: "bg-green-500",
  delivered: "bg-gray-500",
  cancelled: "bg-red-500",
};

const statusLabels = {
  pending: "Pending",
  processing: "Processing",
  shipped: "Shipped", 
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function RecentOrders() {
  const { data: orders = [], isLoading } = useQuery<OrderWithDetails[]>({
    queryKey: ["/api/orders"],
    refetchInterval: 10000, // Refresh every 10 seconds
    staleTime: 5000, // Cache for 5 seconds
    cacheTime: 20000, // Cache for 20 seconds
  });

  const recentOrders = orders
    .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
    .slice(0, 5);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-muted rounded-lg"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-20"></div>
                      <div className="h-3 bg-muted rounded w-32"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-16"></div>
                    <div className="h-5 bg-muted rounded w-20"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Recent Orders</CardTitle>
          <Link href="/orders">
            <Button variant="ghost" size="sm" data-testid="button-view-all-orders">
              View all
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {recentOrders.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No orders found. Orders will appear here when customers start purchasing.
          </div>
        ) : (
          <div className="space-y-4">
            {recentOrders.map((order) => (
              <div 
                key={order.id} 
                className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border"
                data-testid={`recent-order-${order.id}`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <ShoppingBag className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium" data-testid={`order-number-${order.id}`}>
                      {order.orderNumber}
                    </p>
                    <p className="text-sm text-muted-foreground" data-testid={`order-details-${order.id}`}>
                      {order.customer?.name || "Unknown"} • {order.product?.code || "Unknown Product"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium" data-testid={`order-amount-${order.id}`}>
                    ${order.totalAmount}
                  </p>
                  <Badge 
                    className={`text-white ${statusColors[order.status as keyof typeof statusColors]}`}
                    data-testid={`order-status-${order.id}`}
                  >
                    {statusLabels[order.status as keyof typeof statusLabels]}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
