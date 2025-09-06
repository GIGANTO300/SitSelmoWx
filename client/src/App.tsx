import { Switch, Route } from "wouter";
import { lazy } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { HelpProvider } from "@/contexts/HelpContext";
import HelpPanel from "@/components/help/HelpPanel";
import FloatingHelpButton from "@/components/help/FloatingHelpButton";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Products from "@/pages/products";
import ProductEdit from "@/pages/product-edit";
import Orders from "@/pages/orders";
import Customers from "@/pages/customers";
import LiveStreams from "@/pages/live-streams";
import Messages from "@/pages/messages";
import TestUpload from "@/pages/test-upload";
import Settings from "@/pages/settings";
import FacebookApiSettings from "@/pages/facebook-api-settings";
import FacebookConfiguration from "@/pages/facebook-configuration";
import AdminTenants from "@/pages/admin-tenants";
import AdminTenantDetail from "@/pages/admin-tenant-detail";
import Categories from "@/pages/categories";
import Attributes from "@/pages/attributes";
import DiscoveryPage from "@/pages/discovery";
import DataManagement from "@/pages/data-management";
import TaxManagement from "@/pages/tax-management";
import AiChatPage from "@/pages/ai-chat-modern";
import AiChatTemplatesPage from "@/pages/ai-chat";
import AiInventoryPage from "@/pages/ai-inventory";
import AiLoyaltyPage from "@/pages/ai-loyalty";
import AiNotificationsPage from "@/pages/ai-notifications";
import AiAnalyticsPage from "@/pages/ai-analytics";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={Home} />
          <Route path="/products" component={Products} />
          <Route path="/products/new" component={ProductEdit} />
          <Route path="/products/:id/edit" component={ProductEdit} />
          <Route path="/categories" component={Categories} />
          <Route path="/attributes" component={Attributes} />
          <Route path="/orders" component={Orders} />
          <Route path="/customers" component={Customers} />
          <Route path="/live-streams" component={LiveStreams} />
          <Route path="/messages" component={Messages} />
          <Route path="/discovery" component={DiscoveryPage} />
          <Route path="/data-management" component={DataManagement} />
          <Route path="/facebook-config" component={FacebookConfiguration} />
          <Route path="/test-upload" component={TestUpload} />
          <Route path="/settings" component={Settings} />
          <Route path="/tax" component={TaxManagement} />
          <Route path="/ai-chat" component={AiChatPage} />
          <Route path="/ai-chat-templates" component={AiChatTemplatesPage} />
          <Route path="/ai-inventory" component={AiInventoryPage} />
          <Route path="/ai-loyalty" component={AiLoyaltyPage} />
          <Route path="/ai-notifications" component={AiNotificationsPage} />
          <Route path="/ai-analytics" component={AiAnalyticsPage} />
          <Route path="/admin/facebook" component={FacebookApiSettings} />
          <Route path="/admin/tenants/:tenantId" component={AdminTenantDetail} />
          <Route path="/admin/tenants" component={AdminTenants} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HelpProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
          <HelpPanel />
          <FloatingHelpButton />
        </TooltipProvider>
      </HelpProvider>
    </QueryClientProvider>
  );
}

export default App;
