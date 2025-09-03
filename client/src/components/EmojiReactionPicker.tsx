import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Smile, Heart, ThumbsUp, Flame, Star, Eye } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface EmojiReaction {
  id: string;
  emoji: string;
  targetType: string;
  targetId: string;
  userId?: string;
  customerId?: string;
  platform: string;
  context: string;
  createdAt: Date;
}

export interface ReactionCounts {
  [emoji: string]: number;
}

interface EmojiReactionPickerProps {
  targetType: 'message' | 'product' | 'live_stream';
  targetId: string;
  showCounts?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onReactionChange?: (action: 'added' | 'removed', emoji: string) => void;
}

// 🎭 Predefinované emoji kategórie pre live commerce
const EMOJI_CATEGORIES = {
  reactions: [
    { emoji: '👍', label: 'Páči sa mi', icon: ThumbsUp },
    { emoji: '❤️', label: 'Milujem to', icon: Heart },
    { emoji: '🔥', label: 'Super', icon: Flame },
    { emoji: '⭐', label: 'Top', icon: Star },
    { emoji: '👀', label: 'Zaujímavé', icon: Eye },
    { emoji: '😍', label: 'Úžasné', icon: Smile },
  ],
  emotions: [
    { emoji: '😀', label: 'Veselé' },
    { emoji: '😮', label: 'Prekvapenie' },
    { emoji: '🤔', label: 'Zamyslenie' },
    { emoji: '😢', label: 'Smutné' },
    { emoji: '😡', label: 'Hnev' },
    { emoji: '🥰', label: 'Láska' },
  ],
  commerce: [
    { emoji: '🛒', label: 'Kúpim si' },
    { emoji: '💎', label: 'Luxus' },
    { emoji: '✨', label: 'Kvalita' },
    { emoji: '🎯', label: 'Presne to' },
    { emoji: '💰', label: 'Výhodné' },
    { emoji: '🏆', label: 'Najlepšie' },
  ],
  fashion: [
    { emoji: '👗', label: 'Šaty' },
    { emoji: '👠', label: 'Topánky' },
    { emoji: '💄', label: 'Makeup' },
    { emoji: '👜', label: 'Kabelka' },
    { emoji: '💍', label: 'Šperky' },
    { emoji: '👔', label: 'Oblečenie' },
  ],
};

/**
 * EmojiReactionPicker - Univerzálny komponent pre emoji reakcie v live commerce
 * 
 * Funkcie:
 * - Zobrazenie populárnych emoji reakcií
 * - Toggle reakcií (pridať/odobrať)
 * - Zobrazenie počtu reakcií
 * - Real-time aktualizácie
 * - Tenant isolation
 * 
 * Použitie:
 * - Messages (zákazníci môžu reagovať na správy)
 * - Products (feedback na produkty)
 * - Live streams (real-time reakcie)
 */
export function EmojiReactionPicker({
  targetType,
  targetId,
  showCounts = true,
  size = 'md',
  className = '',
  onReactionChange,
}: EmojiReactionPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<keyof typeof EMOJI_CATEGORIES>('reactions');
  const queryClient = useQueryClient();

  // Získanie existujúcich reakcií
  const { data: reactionsData, isLoading } = useQuery({
    queryKey: ['/api/reactions', targetType, targetId],
    enabled: !!targetId,
  });

  const reactions: EmojiReaction[] = (reactionsData as any)?.reactions || [];
  const reactionCounts: ReactionCounts = (reactionsData as any)?.counts || {};

  // Toggle reakcie mutation
  const toggleReactionMutation = useMutation({
    mutationFn: async (emoji: string) => {
      const response = await apiRequest('POST', '/api/reactions/toggle', {
        targetType,
        targetId,
        emoji,
        platform: 'dashboard',
        context: 'live_commerce'
      });
      return response.json();
    },
    onSuccess: (data: any, emoji: string) => {
      // Invalidate cache pre refresh
      queryClient.invalidateQueries({
        queryKey: ['/api/reactions', targetType, targetId]
      });

      // Callback pre parent komponent
      if (onReactionChange) {
        onReactionChange(data.action, emoji);
      }

      console.log(`🎭 Reaction ${data.action}:`, { emoji, targetType, targetId });
    },
    onError: (error: any) => {
      console.error('❌ Chyba pri toggle reaction:', error);
    },
  });

  const handleEmojiClick = async (emoji: string) => {
    toggleReactionMutation.mutate(emoji);
    // Nechať popover otvorený pre viac reakcií
  };

  const getButtonSize = () => {
    switch (size) {
      case 'sm': return 'h-6 w-6 text-xs';
      case 'lg': return 'h-10 w-10 text-lg';
      default: return 'h-8 w-8 text-sm';
    }
  };

  const getEmojiSize = () => {
    switch (size) {
      case 'sm': return 'text-sm';
      case 'lg': return 'text-xl';
      default: return 'text-base';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-1">
        <div className="w-8 h-8 bg-muted rounded-full animate-pulse" />
        {showCounts && <span className="text-sm text-muted-foreground">...</span>}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`} data-testid={`emoji-picker-${targetType}-${targetId}`}>
      {/* Rýchle emoji buttons pre najpopulárnejšie reakcie */}
      <div className="flex items-center gap-1">
        {EMOJI_CATEGORIES.reactions.slice(0, 3).map(({ emoji, label }) => {
          const count = reactionCounts[emoji] || 0;
          const hasReaction = count > 0;

          return (
            <Button
              key={emoji}
              variant={hasReaction ? 'default' : 'ghost'}
              size="sm"
              className={`${getButtonSize()} ${
                hasReaction 
                  ? 'bg-primary/10 hover:bg-primary/20 text-primary' 
                  : 'hover:bg-muted'
              }`}
              onClick={() => handleEmojiClick(emoji)}
              disabled={toggleReactionMutation.isPending}
              data-testid={`quick-emoji-${emoji}`}
              title={label}
            >
              <span className={getEmojiSize()}>{emoji}</span>
              {showCounts && count > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 text-xs px-1">
                  {count}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>

      {/* Kompletný emoji picker */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className={`${getButtonSize()} hover:bg-muted`}
            data-testid="emoji-picker-trigger"
          >
            <Smile className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        
        <PopoverContent className="w-80 p-0" align="start">
          <div className="flex flex-col h-96">
            {/* Kategórie tabs */}
            <div className="flex border-b">
              {Object.keys(EMOJI_CATEGORIES).map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category as keyof typeof EMOJI_CATEGORIES)}
                  className={`flex-1 py-2 px-3 text-sm font-medium ${
                    activeCategory === category
                      ? 'border-b-2 border-primary text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  data-testid={`category-${category}`}
                >
                  {category === 'reactions' && '👍'}
                  {category === 'emotions' && '😀'}
                  {category === 'commerce' && '🛒'}
                  {category === 'fashion' && '👗'}
                </button>
              ))}
            </div>

            {/* Emoji grid */}
            <div className="flex-1 overflow-y-auto p-2">
              <div className="grid grid-cols-6 gap-2">
                {EMOJI_CATEGORIES[activeCategory].map(({ emoji, label }) => {
                  const count = reactionCounts[emoji] || 0;
                  const hasReaction = count > 0;

                  return (
                    <Button
                      key={emoji}
                      variant="ghost"
                      className={`aspect-square p-2 text-lg hover:bg-muted ${
                        hasReaction ? 'bg-primary/5' : ''
                      }`}
                      onClick={() => handleEmojiClick(emoji)}
                      disabled={toggleReactionMutation.isPending}
                      data-testid={`emoji-option-${emoji}`}
                      title={`${label}${count > 0 ? ` (${count})` : ''}`}
                    >
                      <div className="flex flex-col items-center">
                        <span>{emoji}</span>
                        {count > 0 && (
                          <span className="text-xs text-muted-foreground mt-1">
                            {count}
                          </span>
                        )}
                      </div>
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Celkový počet reakcií */}
      {showCounts && Object.keys(reactionCounts).length > 0 && (
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <span>·</span>
          <span data-testid="total-reactions">
            {Object.values(reactionCounts).reduce((sum, count) => sum + count, 0)} reakcií
          </span>
        </div>
      )}
    </div>
  );
}