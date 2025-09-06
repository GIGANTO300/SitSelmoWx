import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useHelp } from '@/contexts/HelpContext';
import { HelpCircle, ChevronUp, ChevronDown } from 'lucide-react';
import { useLocation } from 'wouter';

// Quick help suggestions based on current route
const routeHelpSuggestions = {
  '/': ['dashboard-overview'],
  '/products': ['products-management'],
  '/orders': ['orders-processing'],
  '/live-streams': ['live-streams'],
  '/ai-chat': ['ai-chat-support'],
  '/ai-inventory': ['inventory-management'],
  '/ai-loyalty': ['loyalty-program'],
  '/ai-notifications': ['notifications-system'],
  '/ai-analytics': ['analytics-insights']
};

export default function FloatingHelpButton() {
  const { toggleHelpPanel, helpItems } = useHelp();
  const [isMinimized, setIsMinimized] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [location] = useLocation();

  // Get relevant help suggestions for current page
  const currentSuggestions = routeHelpSuggestions[location as keyof typeof routeHelpSuggestions] || [];
  const suggestedItems = helpItems.filter(item => currentSuggestions.includes(item.id));

  // Auto-show suggestions on page change
  useEffect(() => {
    if (currentSuggestions.length > 0) {
      setShowSuggestions(true);
      const timer = setTimeout(() => setShowSuggestions(false), 5000); // Auto-hide after 5s
      return () => clearTimeout(timer);
    }
  }, [location, currentSuggestions.length]);

  const handleTogglePanel = () => {
    toggleHelpPanel();
    setShowSuggestions(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className="space-y-3">
        {/* Quick Suggestions */}
        {showSuggestions && !isMinimized && suggestedItems.length > 0 && (
          <div className="bg-white border border-blue-200 rounded-lg shadow-lg p-3 max-w-xs">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-blue-900">💡 Tip pre túto stránku:</h4>
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0"
                onClick={() => setShowSuggestions(false)}
              >
                ×
              </Button>
            </div>
            {suggestedItems.slice(0, 2).map(item => (
              <div key={item.id} className="text-xs text-blue-800 mb-1 last:mb-0">
                • {item.title}
              </div>
            ))}
            <Button
              variant="link"
              size="sm"
              className="text-xs p-0 h-auto mt-2 text-blue-600"
              onClick={handleTogglePanel}
            >
              Zobraziť viac tipov →
            </Button>
          </div>
        )}

        {/* Main Help Button */}
        <div className="relative">
          {!isMinimized ? (
            <div className="bg-blue-600 text-white rounded-lg shadow-lg overflow-hidden">
              <div className="flex items-center">
                <Button
                  onClick={handleTogglePanel}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-r-none px-4 py-3 h-auto flex items-center gap-2"
                  data-testid="floating-help-button"
                >
                  <HelpCircle className="h-5 w-5" />
                  <span className="font-medium">Potrebujete pomoc?</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-blue-700 rounded-l-none px-2 h-12"
                  onClick={() => setIsMinimized(true)}
                  data-testid="minimize-help-button"
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </div>
              
              {currentSuggestions.length > 0 && (
                <div className="px-4 pb-3">
                  <Badge variant="secondary" className="text-xs bg-blue-500 text-white">
                    {currentSuggestions.length} tip{currentSuggestions.length > 1 ? 'ov' : ''} pre túto stránku
                  </Badge>
                </div>
              )}
            </div>
          ) : (
            <Button
              onClick={() => setIsMinimized(false)}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg"
              data-testid="expand-help-button"
            >
              <div className="flex flex-col items-center gap-1">
                <HelpCircle className="h-5 w-5" />
                <ChevronUp className="h-3 w-3" />
              </div>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}