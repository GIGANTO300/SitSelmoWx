import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useHelp } from '@/contexts/HelpContext';
import { Search, BookOpen, Filter, X } from 'lucide-react';

const categories = [
  { id: 'all', name: 'Všetko', color: 'default' },
  { id: 'dashboard', name: 'Dashboard', color: 'blue' },
  { id: 'products', name: 'Produkty', color: 'green' },
  { id: 'orders', name: 'Objednávky', color: 'orange' },
  { id: 'live-streams', name: 'Live Streams', color: 'purple' },
  { id: 'ai', name: 'AI Funkcie', color: 'pink' }
] as const;

export default function HelpPanel() {
  const {
    helpItems,
    isHelpPanelOpen,
    searchQuery,
    selectedCategory,
    toggleHelpPanel,
    setSearchQuery,
    setSelectedCategory
  } = useHelp();

  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const filteredHelpItems = helpItems.filter(item => {
    const matchesSearch = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.keywords.some(keyword => keyword.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const toggleExpanded = (itemId: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(itemId)) {
      newExpanded.delete(itemId);
    } else {
      newExpanded.add(itemId);
    }
    setExpandedItems(newExpanded);
  };

  const getCategoryColor = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.color || 'default';
  };

  return (
    <Sheet open={isHelpPanelOpen} onOpenChange={toggleHelpPanel}>
      <SheetContent side="right" className="w-[400px] sm:w-[500px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Pomocník & Návody
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4 mt-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Hľadať v návodoch..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="help-search-input"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                onClick={() => setSearchQuery('')}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>

          {/* Categories */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Filter className="h-4 w-4" />
              <span className="text-sm font-medium">Kategórie</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map(category => (
                <Badge
                  key={category.id}
                  variant={selectedCategory === category.id ? 'default' : 'outline'}
                  className="cursor-pointer hover:bg-accent"
                  onClick={() => setSelectedCategory(category.id)}
                  data-testid={`category-filter-${category.id}`}
                >
                  {category.name}
                  {category.id !== 'all' && (
                    <span className="ml-1">
                      ({helpItems.filter(item => item.category === category.id).length})
                    </span>
                  )}
                </Badge>
              ))}
            </div>
          </div>

          {/* Help Items */}
          <ScrollArea className="h-[calc(100vh-300px)]">
            <div className="space-y-3">
              {filteredHelpItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Žiadne výsledky pre "{searchQuery}"</p>
                  <Button 
                    variant="link" 
                    onClick={() => setSearchQuery('')}
                    className="mt-2"
                  >
                    Vymazať vyhľadávanie
                  </Button>
                </div>
              ) : (
                filteredHelpItems.map(item => (
                  <div key={item.id} className="border rounded-lg p-3 hover:bg-accent/50 transition-colors">
                    <div 
                      className="flex items-start justify-between cursor-pointer"
                      onClick={() => toggleExpanded(item.id)}
                      data-testid={`help-item-${item.id}`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-sm">{item.title}</h4>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${getCategoryColor(item.category)}`}
                          >
                            {categories.find(c => c.id === item.category)?.name || item.category}
                          </Badge>
                        </div>
                        {!expandedItems.has(item.id) && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {item.content}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 ml-2"
                      >
                        {expandedItems.has(item.id) ? '−' : '+'}
                      </Button>
                    </div>
                    
                    {expandedItems.has(item.id) && (
                      <div className="mt-3 pt-3 border-t">
                        <p className="text-sm text-foreground leading-relaxed mb-3">
                          {item.content}
                        </p>
                        {item.keywords.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {item.keywords.map((keyword, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>

          {/* Stats */}
          <div className="border-t pt-4 text-center">
            <p className="text-xs text-muted-foreground">
              Zobrazuje {filteredHelpItems.length} z {helpItems.length} návodov
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}