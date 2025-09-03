import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Lightbulb, 
  TrendingUp, 
  Users, 
  ShoppingCart, 
  Star,
  ArrowRight,
  Eye,
  Heart,
  Zap,
  Target,
  BarChart3,
  Filter,
  Search,
  Sparkles,
  Crown
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RecommendedProduct {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  rating: number;
  reviewCount: number;
  category: string;
  tags: string[];
  conversionRate: number;
  viewCount: number;
  recommendationScore: number;
  recommendationType: 'similar' | 'complementary' | 'trending' | 'ai-suggested' | 'personalized';
  aiReason?: string;
  discount?: number;
  inStock: boolean;
  fastShipping: boolean;
}

interface RecommendationStats {
  totalViews: number;
  clickThroughRate: number;
  conversionRate: number;
  revenueGenerated: number;
  topPerformingCategory: string;
  monthlyGrowth: number;
}

interface ContextualProductRecommendationsProps {
  currentProduct: {
    id: string;
    name: string;
    category: string;
    price: number;
    tags: string[];
  };
  recommendations: RecommendedProduct[];
  stats: RecommendationStats;
  className?: string;
  onProductClick?: (productId: string) => void;
  onRecommendationTrack?: (productId: string, type: string) => void;
}

export function ContextualProductRecommendations({
  currentProduct,
  recommendations,
  stats,
  className,
  onProductClick,
  onRecommendationTrack
}: ContextualProductRecommendationsProps) {
  const [selectedType, setSelectedType] = useState<'all' | 'similar' | 'complementary' | 'trending' | 'ai-suggested' | 'personalized'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'price' | 'rating' | 'views'>('score');

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'similar': return Target;
      case 'complementary': return ShoppingCart;
      case 'trending': return TrendingUp;
      case 'ai-suggested': return Sparkles;
      case 'personalized': return Crown;
      default: return Lightbulb;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'similar': return '🎯 Podobné produkty';
      case 'complementary': return '🛍️ Doplnkové produkty';
      case 'trending': return '🔥 Trendy produkty';
      case 'ai-suggested': return '🤖 AI odporúčania';
      case 'personalized': return '👑 Personalizované';
      default: return '💡 Všetky';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'similar': return 'border-blue-200 bg-blue-50 dark:bg-blue-900/20';
      case 'complementary': return 'border-green-200 bg-green-50 dark:bg-green-900/20';
      case 'trending': return 'border-red-200 bg-red-50 dark:bg-red-900/20';
      case 'ai-suggested': return 'border-purple-200 bg-purple-50 dark:bg-purple-900/20';
      case 'personalized': return 'border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20';
      default: return 'border-gray-200 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const filteredRecommendations = recommendations.filter(product => {
    const matchesType = selectedType === 'all' || product.recommendationType === selectedType;
    const matchesSearch = !searchTerm || 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesType && matchesSearch;
  });

  const sortedRecommendations = [...filteredRecommendations].sort((a, b) => {
    switch (sortBy) {
      case 'price': return a.price - b.price;
      case 'rating': return b.rating - a.rating;
      case 'views': return b.viewCount - a.viewCount;
      case 'score':
      default: return b.recommendationScore - a.recommendationScore;
    }
  });

  const handleProductClick = (product: RecommendedProduct) => {
    onRecommendationTrack?.(product.id, product.recommendationType);
    onProductClick?.(product.id);
  };

  return (
    <div className={cn("space-y-6", className)}>
      <Card className="border-2 border-gradient-to-r from-orange-200 to-red-200 dark:from-orange-800 dark:to-red-800">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lightbulb className="w-5 h-5 text-orange-600" />
            🎯 Contextual Recommendations - BRUTÁLNA ÚROVEŇ!
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">
              👁️ {stats.totalViews.toLocaleString()} zobrazení
            </Badge>
            <Badge variant="outline" className="text-xs">
              🎯 {stats.clickThroughRate.toFixed(1)}% CTR
            </Badge>
            <Badge variant="outline" className="text-xs">
              💰 {stats.conversionRate.toFixed(1)}% konverzia
            </Badge>
            <Badge variant="outline" className="text-xs text-green-600">
              📈 +{stats.monthlyGrowth}% rast
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Performance Stats Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.totalViews.toLocaleString()}</div>
              <div className="text-xs text-gray-600">Celkové zobrazenia</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.clickThroughRate.toFixed(1)}%</div>
              <div className="text-xs text-gray-600">Click-through rate</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.conversionRate.toFixed(1)}%</div>
              <div className="text-xs text-gray-600">Konverzia</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">€{stats.revenueGenerated.toLocaleString()}</div>
              <div className="text-xs text-gray-600">Tržby z odporúčaní</div>
            </div>
          </div>

          {/* Current Product Context */}
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Eye className="w-4 h-4" />
              📍 Kontextové odporúčania pre: {currentProduct.name}
            </h3>
            <div className="flex items-center gap-2 text-xs text-gray-600 flex-wrap">
              <span>Kategória: {currentProduct.category}</span>
              <span>•</span>
              <span>Cena: €{currentProduct.price}</span>
              <span>•</span>
              <div className="flex gap-1">
                {currentProduct.tags.slice(0, 3).map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-gray-500" />
              <Input
                placeholder="Hľadať v odporúčaniach..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1"
                data-testid="search-recommendations-input"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Typ:</span>
              {(['all', 'similar', 'complementary', 'trending', 'ai-suggested', 'personalized'] as const).map((type) => (
                <Button
                  key={type}
                  size="sm"
                  variant={selectedType === type ? "default" : "outline"}
                  onClick={() => setSelectedType(type)}
                  data-testid={`filter-type-${type}`}
                >
                  {getTypeLabel(type)}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Zoradiť:</span>
              {(['score', 'price', 'rating', 'views'] as const).map((sort) => (
                <Button
                  key={sort}
                  size="sm"
                  variant={sortBy === sort ? "default" : "outline"}
                  onClick={() => setSortBy(sort)}
                  data-testid={`sort-${sort}`}
                >
                  {sort === 'score' && '🎯 Skóre'}
                  {sort === 'price' && '💰 Cena'}
                  {sort === 'rating' && '⭐ Hodnotenie'}
                  {sort === 'views' && '👁️ Zobrazenia'}
                </Button>
              ))}
            </div>
          </div>

          {/* Recommendations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedRecommendations.map((product) => {
              const TypeIcon = getTypeIcon(product.recommendationType);
              return (
                <Card 
                  key={product.id} 
                  className={cn(
                    "cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-105",
                    getTypeColor(product.recommendationType),
                    !product.inStock && "opacity-60"
                  )}
                  onClick={() => handleProductClick(product)}
                  data-testid={`recommendation-${product.id}`}
                >
                  <CardContent className="p-4">
                    {/* Product Image */}
                    <div className="relative aspect-square rounded-lg overflow-hidden mb-3 bg-gray-100 dark:bg-gray-800">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Badges */}
                      <div className="absolute top-2 left-2 space-y-1">
                        <Badge className="text-xs bg-white/90 text-gray-800">
                          <TypeIcon className="w-3 h-3 mr-1" />
                          {product.recommendationType}
                        </Badge>
                        {product.discount && (
                          <Badge className="text-xs bg-red-500 text-white">
                            -{product.discount}%
                          </Badge>
                        )}
                      </div>

                      {/* Status Indicators */}
                      <div className="absolute top-2 right-2 space-y-1">
                        {!product.inStock && (
                          <Badge className="text-xs bg-gray-500 text-white">
                            Vypredané
                          </Badge>
                        )}
                        {product.fastShipping && (
                          <Badge className="text-xs bg-blue-500 text-white">
                            ⚡ Rýchle
                          </Badge>
                        )}
                      </div>

                      {/* Recommendation Score */}
                      <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded-full">
                        🎯 {(product.recommendationScore * 100).toFixed(0)}%
                      </div>
                    </div>

                    {/* Product Info */}
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm line-clamp-2" title={product.name}>
                        {product.name}
                      </h4>

                      {/* Rating */}
                      <div className="flex items-center gap-2">
                        <div className="flex items-center">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-xs ml-1">{product.rating.toFixed(1)}</span>
                        </div>
                        <span className="text-xs text-gray-600">
                          ({product.reviewCount} recenzií)
                        </span>
                      </div>

                      {/* Price */}
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-lg">€{product.price.toFixed(2)}</span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="text-sm text-gray-500 line-through">
                            €{product.originalPrice.toFixed(2)}
                          </span>
                        )}
                      </div>

                      {/* AI Reason */}
                      {product.aiReason && (
                        <div className="text-xs text-purple-600 bg-purple-50 dark:bg-purple-900/20 p-2 rounded">
                          🤖 {product.aiReason}
                        </div>
                      )}

                      {/* Tags */}
                      <div className="flex gap-1 flex-wrap">
                        {product.tags.slice(0, 2).map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>

                      {/* Stats */}
                      <div className="flex items-center justify-between text-xs text-gray-600 pt-2 border-t border-gray-200 dark:border-gray-700">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {product.viewCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <BarChart3 className="w-3 h-3" />
                          {(product.conversionRate * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Empty State */}
          {sortedRecommendations.length === 0 && (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">🔍</div>
              <h3 className="text-lg font-semibold mb-2">Žiadne odporúčania</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm ? 'Skúste iné kľúčové slová' : 'Momentálne nie sú dostupné žiadne odporúčania'}
              </p>
              {searchTerm && (
                <Button
                  variant="outline"
                  onClick={() => setSearchTerm('')}
                  data-testid="clear-search-button"
                >
                  Vymazať vyhľadávanie
                </Button>
              )}
            </div>
          )}

          {/* AI Insights */}
          <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg">
            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              🤖 AI Insights
            </h4>
            <div className="text-xs text-gray-600 space-y-1">
              <p>• Najvýkonnejšia kategória: <strong>{stats.topPerformingCategory}</strong></p>
              <p>• Odporúčame zamerať sa na produkty s vysokým CTR a konverziou</p>
              <p>• Personalizované odporúčania majú o 32% vyššiu konverziu</p>
              <p>• Doplnkové produkty generujú najviac tržieb z cross-sellingu</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}