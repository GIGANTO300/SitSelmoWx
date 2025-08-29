import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Plus, 
  Layout, 
  Palette,
  Save,
  RotateCcw
} from "lucide-react";

import WidgetContainer, { type MoodWidgetData } from "./widget-container";
import SentimentWidget from "./sentiment-widget";
import PerformanceWidget from "./performance-widget";
import EngagementWidget from "./engagement-widget";
import HealthWidget from "./health-widget";

interface WidgetLayout {
  id: string;
  widgets: MoodWidgetData[];
  lastModified: string;
}

const defaultWidgets: MoodWidgetData[] = [
  {
    id: "sentiment-1",
    type: "sentiment",
    title: "Sentiment Analysis",
    mood: "positive",
    value: "65% pozitívne",
    description: "Analýza nálady zákazníkov z komentárov",
    position: { x: 0, y: 0, width: 1, height: 2 },
    isVisible: true,
    isMinimized: false,
  },
  {
    id: "performance-1", 
    type: "performance",
    title: "Performance Mood",
    mood: "positive",
    value: "+15.9% tržby",
    description: "Výkonnosť predaja a objednávok", 
    position: { x: 1, y: 0, width: 1, height: 2 },
    isVisible: true,
    isMinimized: false,
  },
  {
    id: "engagement-1",
    type: "engagement", 
    title: "Audience Engagement",
    mood: "positive",
    value: "342 divákov",
    description: "Zapojenie publika do live streamov",
    position: { x: 2, y: 0, width: 1, height: 2 },
    isVisible: true,
    isMinimized: false,
  },
  {
    id: "health-1",
    type: "health",
    title: "System Health", 
    mood: "positive",
    value: "Všetko OK",
    description: "Stav Facebook API a systémov",
    position: { x: 3, y: 0, width: 1, height: 2 },
    isVisible: true,
    isMinimized: false,
  }
];

export default function MoodWidgetsManager() {
  const [widgets, setWidgets] = useState<MoodWidgetData[]>(defaultWidgets);
  const [isAddWidgetOpen, setIsAddWidgetOpen] = useState(false);
  const [draggedWidget, setDraggedWidget] = useState<MoodWidgetData | null>(null);
  const { toast } = useToast();

  const { data: savedLayout } = useQuery<WidgetLayout>({
    queryKey: ["/api/dashboard/mood-widgets"],
    retry: false,
  });

  // Load saved layout on mount
  useEffect(() => {
    if (savedLayout?.widgets) {
      setWidgets(savedLayout.widgets);
    }
  }, [savedLayout]);

  const saveLayoutMutation = useMutation({
    mutationFn: async (layout: MoodWidgetData[]) => {
      const response = await apiRequest("POST", "/api/dashboard/mood-widgets", {
        widgets: layout,
        lastModified: new Date().toISOString()
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/mood-widgets"] });
      toast({
        title: "Úspech",
        description: "Layout widgetov bol uložený",
      });
    },
    onError: () => {
      toast({
        title: "Chyba",
        description: "Nepodarilo sa uložiť layout widgetov",
        variant: "destructive",
      });
    },
  });

  const handleUpdateWidget = (id: string, updates: Partial<MoodWidgetData>) => {
    setWidgets(prev => prev.map(widget => 
      widget.id === id ? { ...widget, ...updates } : widget
    ));
  };

  const handleRemoveWidget = (id: string) => {
    setWidgets(prev => prev.filter(widget => widget.id !== id));
    toast({
      title: "Widget odstránený",
      description: "Widget bol úspešne odstránený z dashboardu",
    });
  };

  const handleAddWidget = (type: MoodWidgetData['type']) => {
    const newWidget: MoodWidgetData = {
      id: `${type}-${Date.now()}`,
      type,
      title: getWidgetTitle(type),
      mood: 'neutral',
      value: "Načítava...",
      description: getWidgetDescription(type),
      position: { x: 0, y: 0, width: 1, height: 2 },
      isVisible: true,
      isMinimized: false,
    };
    
    setWidgets(prev => [...prev, newWidget]);
    setIsAddWidgetOpen(false);
    
    toast({
      title: "Widget pridaný",
      description: `${getWidgetTitle(type)} widget bol pridaný`,
    });
  };

  const handleSaveLayout = () => {
    saveLayoutMutation.mutate(widgets);
  };

  const handleResetLayout = () => {
    setWidgets(defaultWidgets);
    toast({
      title: "Layout obnovený",
      description: "Dashboard bol obnovený na pôvodné nastavenie",
    });
  };

  const handleDragStart = (widget: MoodWidgetData) => {
    setDraggedWidget(widget);
  };

  const handleDragEnd = () => {
    setDraggedWidget(null);
  };

  const handleDrop = (draggedWidget: MoodWidgetData, targetWidget: MoodWidgetData) => {
    if (!draggedWidget || draggedWidget.id === targetWidget.id) return;

    setWidgets(prev => {
      const newWidgets = [...prev];
      const draggedIndex = newWidgets.findIndex(w => w.id === draggedWidget.id);
      const targetIndex = newWidgets.findIndex(w => w.id === targetWidget.id);
      
      if (draggedIndex !== -1 && targetIndex !== -1) {
        // Swap positions
        const draggedPos = newWidgets[draggedIndex].position;
        const targetPos = newWidgets[targetIndex].position;
        
        newWidgets[draggedIndex] = { ...newWidgets[draggedIndex], position: targetPos };
        newWidgets[targetIndex] = { ...newWidgets[targetIndex], position: draggedPos };
      }
      
      return newWidgets;
    });

    toast({
      title: "Widget presunutý",
      description: "Pozícia widgetov bola aktualizovaná",
    });
  };

  const getWidgetTitle = (type: string) => {
    switch (type) {
      case 'sentiment': return 'Sentiment Analysis';
      case 'performance': return 'Performance Mood';
      case 'engagement': return 'Audience Engagement';
      case 'health': return 'System Health';
      default: return 'Unknown Widget';
    }
  };

  const getWidgetDescription = (type: string) => {
    switch (type) {
      case 'sentiment': return 'Analýza nálady zákazníkov';
      case 'performance': return 'Výkonnosť predaja';
      case 'engagement': return 'Zapojenie publika';
      case 'health': return 'Stav systémov';
      default: return 'Popis widgetu';
    }
  };

  const renderWidget = (widget: MoodWidgetData) => {
    const Component = (() => {
      switch (widget.type) {
        case 'sentiment': return SentimentWidget;
        case 'performance': return PerformanceWidget;
        case 'engagement': return EngagementWidget;
        case 'health': return HealthWidget;
        default: return () => <div>Unknown widget type</div>;
      }
    })();

    return (
      <WidgetContainer
        key={widget.id}
        widget={widget}
        onUpdateWidget={handleUpdateWidget}
        onRemoveWidget={handleRemoveWidget}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDrop={handleDrop}
        isDragging={draggedWidget?.id === widget.id}
      >
        <Component />
      </WidgetContainer>
    );
  };

  const visibleWidgets = widgets.filter(w => w.isVisible);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-blue-600" />
              <CardTitle>Mood Widgets Dashboard</CardTitle>
              <Badge variant="secondary" data-testid="widget-count">
                {visibleWidgets.length} aktívnych
              </Badge>
            </div>
            <div className="flex gap-2">
              <Dialog open={isAddWidgetOpen} onOpenChange={setIsAddWidgetOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" data-testid="button-add-widget">
                    <Plus className="w-4 h-4 mr-2" />
                    Pridať Widget
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Pridať Mood Widget</DialogTitle>
                  </DialogHeader>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { type: 'sentiment' as const, title: 'Sentiment Analysis', desc: 'Nálada zákazníkov', color: 'bg-green-100' },
                      { type: 'performance' as const, title: 'Performance Mood', desc: 'Výkonnosť predaja', color: 'bg-blue-100' },
                      { type: 'engagement' as const, title: 'Audience Engagement', desc: 'Zapojenie publika', color: 'bg-purple-100' },
                      { type: 'health' as const, title: 'System Health', desc: 'Stav systémov', color: 'bg-orange-100' },
                    ].map(({ type, title, desc, color }) => (
                      <Button
                        key={type}
                        variant="ghost"
                        className={`h-auto p-4 ${color}`}
                        onClick={() => handleAddWidget(type)}
                        data-testid={`add-widget-${type}`}
                      >
                        <div className="text-center">
                          <div className="font-medium">{title}</div>
                          <div className="text-sm text-gray-500 mt-1">{desc}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSaveLayout}
                disabled={saveLayoutMutation.isPending}
                data-testid="button-save-layout"
              >
                <Save className="w-4 h-4 mr-2" />
                {saveLayoutMutation.isPending ? "Ukladám..." : "Uložiť"}
              </Button>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleResetLayout}
                data-testid="button-reset-layout"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Widgets Grid */}
      {visibleWidgets.length > 0 ? (
        <div 
          className="grid grid-cols-4 gap-6"
          style={{ gridAutoRows: 'minmax(200px, auto)' }}
          data-testid="widgets-grid"
        >
          {visibleWidgets.map(renderWidget)}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Layout className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">Žiadne widgety nie sú zobrazené</p>
            <Button 
              onClick={() => setIsAddWidgetOpen(true)}
              data-testid="button-add-first-widget"
            >
              <Plus className="w-4 h-4 mr-2" />
              Pridať prvý widget
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}