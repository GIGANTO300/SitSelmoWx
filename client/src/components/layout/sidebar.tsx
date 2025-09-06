import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { 
  BarChart3, 
  Video, 
  ShoppingCart, 
  Package, 
  Users, 
  MessageCircle, 
  Settings,
  Store,
  Shield,
  Facebook,
  FolderOpen,
  Tag,
  Cog,
  Calculator,
  Globe,
  Receipt,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: BarChart3 },
  { name: "Live Streams", href: "/live-streams", icon: Video, badge: 3 },
  { name: "Orders", href: "/orders", icon: ShoppingCart, badge: 12 },
  { name: "Products", href: "/products", icon: Package },
  { name: "Categories", href: "/categories", icon: FolderOpen },
  { name: "Attributes", href: "/attributes", icon: Tag },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Messages", href: "/messages", icon: MessageCircle, badge: 7 },
  
  // TAX/DPH MANAGEMENT - PRESTASHOP ŠTÝL
  { name: "Tax Management", href: "/tax", icon: Calculator, badge: "DPH" },
  { name: "Localization", href: "/localization", icon: Globe },
  { name: "Invoices", href: "/invoices", icon: Receipt },
  
  { name: "Facebook Config", href: "/facebook-config", icon: Cog },
  { name: "Settings", href: "/settings", icon: Settings },
];

const superAdminNavigation = [
  { name: "Admin Panel", href: "/admin/tenants", icon: Shield },
  { name: "Facebook API", href: "/admin/facebook", icon: Facebook },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-sidebar-primary rounded-lg flex items-center justify-center">
            <Store className="h-4 w-4 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-sidebar-foreground">NEXUS</h1>
            <p className="text-xs text-muted-foreground">Live Commerce</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            
            return (
              <li key={item.name}>
                <Link 
                  href={item.href}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-md transition-colors ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:text-sidebar-foreground hover:bg-muted"
                  }`}
                  data-testid={`nav-link-${item.name.toLowerCase().replace(' ', '-')}`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="font-medium">{item.name}</span>
                  {item.badge && (
                    <Badge 
                      variant={item.name === "Live Streams" ? "destructive" : "secondary"} 
                      className={`ml-auto text-xs ${
                        item.name === "Live Streams" ? "notification-badge" : ""
                      }`}
                      data-testid={`badge-${item.name.toLowerCase().replace(' ', '-')}`}
                    >
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              </li>
            );
          })}
          
          {/* Super Admin Section */}
          {user?.role === 'super_admin' && (
            <>
              <li className="pt-4">
                <div className="px-3 mb-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Super Admin
                  </h3>
                </div>
              </li>
              {superAdminNavigation.map((item) => {
                const isActive = location === item.href;
                const Icon = item.icon;
                
                return (
                  <li key={item.name}>
                    <Link 
                      href={item.href}
                      className={`flex items-center space-x-3 px-3 py-2 rounded-md transition-colors ${
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground hover:text-sidebar-foreground hover:bg-muted"
                      }`}
                      data-testid={`nav-link-admin-${item.name.toLowerCase().replace(' ', '-')}`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </>
          )}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center space-x-3">
          <img 
            src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=40" 
            alt="User profile" 
            className="w-8 h-8 rounded-full object-cover"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-sidebar-foreground">Sarah Chen</p>
            <p className="text-xs text-muted-foreground truncate">Store Owner</p>
          </div>
          <button className="text-muted-foreground hover:text-sidebar-foreground">
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
