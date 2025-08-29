import { useQuery } from "@tanstack/react-query";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Activity, Eye, Heart, MessageCircle, Share2 } from "lucide-react";

interface EngagementData {
  liveViewers: {
    current: number;
    peak: number;
    trend: 'rising' | 'falling' | 'stable';
  };
  interactions: {
    comments: number;
    likes: number;
    shares: number;
    reactions: number;
  };
  engagementRate: number;
  audienceEnergy: 'high' | 'medium' | 'low';
  overallMood: 'positive' | 'neutral' | 'negative';
}

export default function EngagementWidget() {
  const { data: engagement, isLoading } = useQuery<EngagementData>({
    queryKey: ["/api/analytics/engagement"],
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gray-200 rounded-full"></div>
          <div className="h-4 bg-gray-200 rounded w-20"></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="text-center">
              <div className="h-6 bg-gray-200 rounded w-8 mx-auto mb-1"></div>
              <div className="h-3 bg-gray-200 rounded w-12 mx-auto"></div>
            </div>
          ))}
        </div>
        <div className="h-2 bg-gray-200 rounded"></div>
      </div>
    );
  }

  const engagementData = engagement || {
    liveViewers: {
      current: 342,
      peak: 567,
      trend: 'rising' as const
    },
    interactions: {
      comments: 89,
      likes: 234,
      shares: 45,
      reactions: 156
    },
    engagementRate: 78,
    audienceEnergy: 'high' as const,
    overallMood: 'positive' as const
  };

  const getEnergyColor = (energy: string) => {
    switch (energy) {
      case 'high': return 'text-green-500 bg-green-100';
      case 'medium': return 'text-yellow-500 bg-yellow-100';
      case 'low': return 'text-red-500 bg-red-100';
      default: return 'text-gray-500 bg-gray-100';
    }
  };

  const getEnergyLabel = (energy: string) => {
    switch (energy) {
      case 'high': return 'Vysoká energia';
      case 'medium': return 'Stredná energia';
      case 'low': return 'Nízka energia';
      default: return 'Neznáma';
    }
  };

  const getTrendIndicator = (trend: string) => {
    switch (trend) {
      case 'rising': return '📈';
      case 'falling': return '📉';
      default: return '➡️';
    }
  };

  return (
    <div className="space-y-4">
      {/* Audience energy indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-500" />
          <span className="font-medium">Energia publika</span>
        </div>
        <Badge 
          className={getEnergyColor(engagementData.audienceEnergy)}
          data-testid="audience-energy-badge"
        >
          {getEnergyLabel(engagementData.audienceEnergy)}
        </Badge>
      </div>

      {/* Live viewers */}
      <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-blue-500" />
          <span className="text-sm">Live diváci</span>
        </div>
        <div className="text-right">
          <div className="font-bold" data-testid="live-viewers-current">
            {engagementData.liveViewers.current} {getTrendIndicator(engagementData.liveViewers.trend)}
          </div>
          <div className="text-xs text-gray-500">
            Peak: <span data-testid="live-viewers-peak">{engagementData.liveViewers.peak}</span>
          </div>
        </div>
      </div>

      {/* Interactions grid */}
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="p-2 bg-purple-50 rounded">
          <MessageCircle className="w-4 h-4 text-purple-500 mx-auto mb-1" />
          <div className="font-semibold" data-testid="comments-count">{engagementData.interactions.comments}</div>
          <div className="text-xs text-gray-500">Komentáre</div>
        </div>
        
        <div className="p-2 bg-red-50 rounded">
          <Heart className="w-4 h-4 text-red-500 mx-auto mb-1" />
          <div className="font-semibold" data-testid="likes-count">{engagementData.interactions.likes}</div>
          <div className="text-xs text-gray-500">Páči</div>
        </div>

        <div className="p-2 bg-green-50 rounded">
          <Share2 className="w-4 h-4 text-green-500 mx-auto mb-1" />
          <div className="font-semibold" data-testid="shares-count">{engagementData.interactions.shares}</div>
          <div className="text-xs text-gray-500">Zdieľania</div>
        </div>

        <div className="p-2 bg-orange-50 rounded">
          <Activity className="w-4 h-4 text-orange-500 mx-auto mb-1" />
          <div className="font-semibold" data-testid="reactions-count">{engagementData.interactions.reactions}</div>
          <div className="text-xs text-gray-500">Reakcie</div>
        </div>
      </div>

      {/* Engagement rate */}
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span>Engagement Rate</span>
          <span className="font-medium" data-testid="engagement-rate">
            {engagementData.engagementRate}%
          </span>
        </div>
        <Progress 
          value={engagementData.engagementRate} 
          className="h-3"
          data-testid="engagement-progress"
        />
        <div className="text-xs text-gray-500 mt-1">
          {engagementData.engagementRate >= 80 ? 'Výborné' : 
           engagementData.engagementRate >= 60 ? 'Dobré' : 
           engagementData.engagementRate >= 40 ? 'Priemerné' : 'Slabé'} zapojenie
        </div>
      </div>
    </div>
  );
}