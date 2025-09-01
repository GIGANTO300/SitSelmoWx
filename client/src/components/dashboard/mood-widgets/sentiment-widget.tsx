import { useQuery } from "@tanstack/react-query";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Smile, Meh, Frown, MessageSquare } from "lucide-react";

interface SentimentData {
  positive: number;
  neutral: number;  
  negative: number;
  totalComments: number;
  overallMood: 'positive' | 'neutral' | 'negative';
  topKeywords: string[];
}

export default function SentimentWidget() {
  const { data: sentiment, isLoading } = useQuery<SentimentData>({
    queryKey: ["/api/analytics/sentiment"],
    refetchInterval: 20000, // Refresh every 20 seconds
    staleTime: 10000, // Cache for 10 seconds
    cacheTime: 40000, // Cache for 40 seconds
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-gray-200 rounded"></div>
          <div className="h-4 bg-gray-200 rounded w-24"></div>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i}>
              <div className="h-3 bg-gray-200 rounded mb-1"></div>
              <div className="h-2 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const sentimentData = sentiment || {
    positive: 65,
    neutral: 25,
    negative: 10,
    totalComments: 847,
    overallMood: 'positive' as const,
    topKeywords: ['super', 'krásne', 'kvalita', 'rýchle', 'skvelé']
  };

  const moodIcon = {
    positive: <Smile className="w-5 h-5 text-green-500" />,
    neutral: <Meh className="w-5 h-5 text-yellow-500" />, 
    negative: <Frown className="w-5 h-5 text-red-500" />
  };

  const moodLabel = {
    positive: "Pozitívna",
    neutral: "Neutrálna",
    negative: "Negatívna"
  };

  return (
    <div className="space-y-4">
      {/* Overall mood indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {moodIcon[sentimentData.overallMood]}
          <span className="font-medium" data-testid="sentiment-overall-mood">
            {moodLabel[sentimentData.overallMood]}
          </span>
        </div>
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <MessageSquare className="w-4 h-4" />
          <span data-testid="sentiment-total-comments">{sentimentData.totalComments}</span>
        </div>
      </div>

      {/* Sentiment breakdown */}
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="flex items-center gap-1">
              <Smile className="w-3 h-3 text-green-500" />
              Pozitívne
            </span>
            <span data-testid="sentiment-positive-percent">{sentimentData.positive}%</span>
          </div>
          <Progress 
            value={sentimentData.positive} 
            className="h-2"
            data-testid="progress-positive"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="flex items-center gap-1">
              <Meh className="w-3 h-3 text-yellow-500" />
              Neutrálne
            </span>
            <span data-testid="sentiment-neutral-percent">{sentimentData.neutral}%</span>
          </div>
          <Progress 
            value={sentimentData.neutral} 
            className="h-2"
            data-testid="progress-neutral"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="flex items-center gap-1">
              <Frown className="w-3 h-3 text-red-500" />
              Negatívne  
            </span>
            <span data-testid="sentiment-negative-percent">{sentimentData.negative}%</span>
          </div>
          <Progress 
            value={sentimentData.negative} 
            className="h-2"
            data-testid="progress-negative"
          />
        </div>
      </div>

      {/* Top keywords */}
      <div>
        <div className="text-sm font-medium mb-2">Najčastejšie slová:</div>
        <div className="flex flex-wrap gap-1">
          {sentimentData.topKeywords.slice(0, 5).map((keyword, index) => (
            <Badge 
              key={keyword} 
              variant="secondary" 
              className="text-xs"
              data-testid={`keyword-${index}`}
            >
              {keyword}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}