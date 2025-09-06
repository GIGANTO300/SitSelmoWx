import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import StatsOverview from "@/components/dashboard/stats-overview";
import LiveOrderCollection from "@/components/dashboard/live-order-collection";
import RecentOrders from "@/components/dashboard/recent-orders";
import ProductCatalog from "@/components/dashboard/product-catalog";
import AnalyticsDashboard from "@/components/dashboard/analytics-dashboard";
import MoodWidgetsManager from "@/components/dashboard/mood-widgets/mood-widgets-manager";
import { HelpIcon, LabelWithHelp } from "@/components/help/HelpTooltip";

export default function Dashboard() {
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Header />
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-2">
            <LabelWithHelp helpId="dashboard-overview">
              <h2 className="text-2xl font-bold">Dashboard Overview</h2>
            </LabelWithHelp>
          </div>
          
          <StatsOverview />
          
          {/* Mood Widgets Section */}
          <MoodWidgetsManager />
          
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
