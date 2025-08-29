import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  GripVertical, 
  Settings, 
  X, 
  Eye,
  EyeOff,
  Maximize2,
  Minimize2
} from "lucide-react";

export interface MoodWidgetData {
  id: string;
  type: 'sentiment' | 'performance' | 'engagement' | 'health';
  title: string;
  mood: 'positive' | 'neutral' | 'negative' | 'unknown';
  value: number | string;
  description: string;
  position: { x: number; y: number; width: number; height: number };
  isVisible: boolean;
  isMinimized: boolean;
}

interface WidgetContainerProps {
  widget: MoodWidgetData;
  onUpdateWidget: (id: string, updates: Partial<MoodWidgetData>) => void;
  onRemoveWidget: (id: string) => void;
  onDragStart?: (widget: MoodWidgetData) => void;
  onDragEnd?: () => void;
  onDrop?: (draggedWidget: MoodWidgetData, targetWidget: MoodWidgetData) => void;
  isDragging?: boolean;
  children: React.ReactNode;
}

const moodColors = {
  positive: "border-green-500 bg-green-50",
  negative: "border-red-500 bg-red-50", 
  neutral: "border-yellow-500 bg-yellow-50",
  unknown: "border-gray-300 bg-gray-50"
};

const moodBadgeColors = {
  positive: "bg-green-500",
  negative: "bg-red-500",
  neutral: "bg-yellow-500", 
  unknown: "bg-gray-500"
};

export default function WidgetContainer({ 
  widget, 
  onUpdateWidget, 
  onRemoveWidget,
  onDragStart,
  onDragEnd,
  onDrop,
  isDragging = false,
  children 
}: WidgetContainerProps) {
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [draggedOver, setDraggedOver] = useState(false);
  const dragRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleToggleVisibility = () => {
    onUpdateWidget(widget.id, { isVisible: !widget.isVisible });
  };

  const handleToggleMinimize = () => {
    onUpdateWidget(widget.id, { isMinimized: !widget.isMinimized });
  };

  const handleRemove = () => {
    onRemoveWidget(widget.id);
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', widget.id);
    e.dataTransfer.effectAllowed = 'move';
    onDragStart?.(widget);
  };

  const handleDragEnd = () => {
    onDragEnd?.();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDraggedOver(true);
  };

  const handleDragLeave = () => {
    setDraggedOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const draggedWidgetId = e.dataTransfer.getData('text/plain');
    setDraggedOver(false);
    
    if (draggedWidgetId !== widget.id && onDrop) {
      const draggedWidget = { id: draggedWidgetId } as MoodWidgetData;
      onDrop(draggedWidget, widget);
    }
  };

  useEffect(() => {
    const cardElement = cardRef.current;
    if (cardElement) {
      cardElement.addEventListener('dragover', handleDragOver);
      cardElement.addEventListener('dragleave', handleDragLeave);
      cardElement.addEventListener('drop', handleDrop);
      
      return () => {
        cardElement.removeEventListener('dragover', handleDragOver);
        cardElement.removeEventListener('dragleave', handleDragLeave);
        cardElement.removeEventListener('drop', handleDrop);
      };
    }
  }, []);

  if (!widget.isVisible) {
    return null;
  }

  return (
    <Card 
      ref={cardRef}
      className={`
        ${moodColors[widget.mood]} 
        ${isDragging ? 'opacity-50 rotate-2 scale-105' : ''} 
        ${draggedOver ? 'ring-2 ring-blue-400 scale-105' : ''}
        transition-all duration-200 hover:shadow-md cursor-move
      `}
      style={{
        gridColumn: `span ${widget.position.width}`,
        gridRow: `span ${widget.position.height}`,
      }}
      draggable="true"
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      data-testid={`mood-widget-${widget.id}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div 
              ref={dragRef}
              className="cursor-grab active:cursor-grabbing p-1 hover:bg-black/5 rounded"
              data-testid={`widget-drag-${widget.id}`}
            >
              <GripVertical className="w-4 h-4 text-gray-400" />
            </div>
            <CardTitle className="text-sm">{widget.title}</CardTitle>
            <Badge 
              className={`w-3 h-3 rounded-full p-0 ${moodBadgeColors[widget.mood]}`}
              data-testid={`mood-indicator-${widget.id}`}
            />
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={handleToggleMinimize}
              data-testid={`button-minimize-${widget.id}`}
            >
              {widget.isMinimized ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
            </Button>
            
            <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm" 
                  className="h-6 w-6 p-0"
                  data-testid={`button-config-${widget.id}`}
                >
                  <Settings className="w-3 h-3" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Widget Nastavenia - {widget.title}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Šírka</label>
                      <select 
                        value={widget.position.width}
                        onChange={(e) => onUpdateWidget(widget.id, { 
                          position: { ...widget.position, width: Number(e.target.value) }
                        })}
                        className="w-full p-2 border rounded"
                        data-testid={`select-width-${widget.id}`}
                      >
                        <option value={1}>1 stĺpec</option>
                        <option value={2}>2 stĺpce</option>
                        <option value={3}>3 stĺpce</option>
                        <option value={4}>4 stĺpce</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Výška</label>
                      <select
                        value={widget.position.height}
                        onChange={(e) => onUpdateWidget(widget.id, {
                          position: { ...widget.position, height: Number(e.target.value) }
                        })}
                        className="w-full p-2 border rounded"
                        data-testid={`select-height-${widget.id}`}
                      >
                        <option value={1}>1 rad</option>
                        <option value={2}>2 rady</option>
                        <option value={3}>3 rady</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <Button
                      variant="outline"
                      onClick={handleToggleVisibility}
                      data-testid={`button-toggle-visibility-${widget.id}`}
                    >
                      {widget.isVisible ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                      {widget.isVisible ? "Skryť" : "Zobraziť"}
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleRemove}
                      data-testid={`button-remove-${widget.id}`}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Odstrániť
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      
      {!widget.isMinimized && (
        <CardContent className="pt-0">
          {children}
        </CardContent>
      )}
    </Card>
  );
}