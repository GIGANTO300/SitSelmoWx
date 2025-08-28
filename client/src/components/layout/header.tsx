import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Bell } from "lucide-react";

export default function Header() {
  return (
    <header className="bg-card border-b border-border p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Live Commerce Dashboard</h1>
          <p className="text-muted-foreground">Manage your social media sales in real-time</p>
        </div>
        <div className="flex items-center space-x-4">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90" data-testid="button-start-live-stream">
            <Plus className="h-4 w-4 mr-2" />
            Start Live Stream
          </Button>
          <button className="relative p-2 text-muted-foreground hover:text-foreground" data-testid="button-notifications">
            <Bell className="h-5 w-5" />
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center text-xs"
            >
              3
            </Badge>
          </button>
        </div>
      </div>
    </header>
  );
}
