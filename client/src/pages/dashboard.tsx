import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import StatsOverview from "@/components/dashboard/stats-overview";
import LiveOrderCollection from "@/components/dashboard/live-order-collection";
import RecentOrders from "@/components/dashboard/recent-orders";
import ProductCatalog from "@/components/dashboard/product-catalog";
import AnalyticsDashboard from "@/components/dashboard/analytics-dashboard";

export default function Dashboard() {
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Header />
        <div className="p-6 space-y-6">
          <StatsOverview />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LiveOrderCollection />
            <RecentOrders />
          </div>
          <ProductCatalog />
          <AnalyticsDashboard />
        </div>
      </main>
    </div>
  );
}
