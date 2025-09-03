import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Star, 
  Trophy, 
  Medal, 
  Award, 
  Heart, 
  ThumbsUp, 
  MessageCircle, 
  Gift,
  Zap,
  Crown,
  Target,
  TrendingUp,
  Users,
  Camera,
  Video
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProductReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  images?: string[];
  videos?: string[];
  date: string;
  verified: boolean;
  helpful: number;
  level: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  badges: string[];
  points: number;
}

interface ReviewStats {
  totalReviews: number;
  averageRating: number;
  ratingDistribution: { [key: number]: number };
  totalPoints: number;
  monthlyGrowth: number;
  topReviewers: Array<{
    name: string;
    points: number;
    level: string;
    avatar?: string;
  }>;
}

interface GamifiedProductReviewSystemProps {
  productId: string;
  productName: string;
  reviews: ProductReview[];
  stats: ReviewStats;
  className?: string;
  onReviewSubmit?: (review: Omit<ProductReview, 'id' | 'date'>) => void;
  onRewardClaim?: (reviewId: string) => void;
}

export function GamifiedProductReviewSystem({
  productId,
  productName,
  reviews,
  stats,
  className,
  onReviewSubmit,
  onRewardClaim
}: GamifiedProductReviewSystemProps) {
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({
    rating: 5,
    comment: '',
    customerName: ''
  });
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'verified' | 'photos' | 'videos'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'helpful' | 'rating' | 'points'>('newest');

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'diamond': return 'text-cyan-600 bg-cyan-100 dark:bg-cyan-900';
      case 'platinum': return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
      case 'gold': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900';
      case 'silver': return 'text-gray-500 bg-gray-100 dark:bg-gray-800';
      case 'bronze': return 'text-orange-600 bg-orange-100 dark:bg-orange-900';
      default: return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'diamond': return Crown;
      case 'platinum': return Award;
      case 'gold': return Trophy;
      case 'silver': return Medal;
      case 'bronze': return Target;
      default: return Star;
    }
  };

  const getPointsForRating = (rating: number) => {
    const basePoints = rating * 10;
    const bonusPoints = rating === 5 ? 25 : 0; // Bonus for 5-star reviews
    return basePoints + bonusPoints;
  };

  const filteredReviews = reviews.filter(review => {
    switch (selectedFilter) {
      case 'verified': return review.verified;
      case 'photos': return review.images && review.images.length > 0;
      case 'videos': return review.videos && review.videos.length > 0;
      default: return true;
    }
  });

  const sortedReviews = [...filteredReviews].sort((a, b) => {
    switch (sortBy) {
      case 'helpful': return b.helpful - a.helpful;
      case 'rating': return b.rating - a.rating;
      case 'points': return b.points - a.points;
      case 'newest':
      default: return new Date(b.date).getTime() - new Date(a.date).getTime();
    }
  });

  const handleSubmitReview = () => {
    const review = {
      ...newReview,
      rating: newReview.rating,
      verified: false,
      helpful: 0,
      level: 'bronze' as const,
      badges: [],
      points: getPointsForRating(newReview.rating),
      images: [],
      videos: []
    };

    onReviewSubmit?.(review);
    setNewReview({ rating: 5, comment: '', customerName: '' });
    setShowReviewForm(false);
  };

  const renderStarRating = (rating: number, interactive = false, size = 'w-4 h-4') => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              size,
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300',
              interactive && 'cursor-pointer hover:text-yellow-400'
            )}
            onClick={interactive ? () => setNewReview({...newReview, rating: star}) : undefined}
          />
        ))}
      </div>
    );
  };

  return (
    <div className={cn("space-y-6", className)}>
      <Card className="border-2 border-gradient-to-r from-purple-200 to-pink-200 dark:from-purple-800 dark:to-pink-800">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="w-5 h-5 text-purple-600" />
            🎮 Gamified Reviews - BRUTÁLNA ÚROVEŇ!
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">
              <Star className="w-3 h-3 mr-1 fill-yellow-400 text-yellow-400" />
              {stats.averageRating.toFixed(1)} / 5.0
            </Badge>
            <Badge variant="outline" className="text-xs">
              👥 {stats.totalReviews} recenzií
            </Badge>
            <Badge variant="outline" className="text-xs">
              💎 {stats.totalPoints} bodov celkom
            </Badge>
            <Badge variant="outline" className="text-xs text-green-600">
              📈 +{stats.monthlyGrowth}% tento mesiac
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Review Statistics Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Rating Distribution */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                📊 Rozloženie hodnotení
              </h3>
              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((rating) => {
                  const count = stats.ratingDistribution[rating] || 0;
                  const percentage = stats.totalReviews > 0 ? (count / stats.totalReviews) * 100 : 0;
                  return (
                    <div key={rating} className="flex items-center gap-3">
                      <span className="text-sm w-6">{rating}★</span>
                      <Progress value={percentage} className="flex-1 h-2" />
                      <span className="text-xs text-gray-600 w-12">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Reviewers Leaderboard */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Crown className="w-4 h-4" />
                🏆 Top recenzenti
              </h3>
              <div className="space-y-2">
                {stats.topReviewers.slice(0, 5).map((reviewer, index) => {
                  const LevelIcon = getLevelIcon(reviewer.level);
                  return (
                    <div key={index} className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`}
                        </span>
                        <LevelIcon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-sm">{reviewer.name}</div>
                        <div className="text-xs text-gray-600">{reviewer.level}</div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        💎 {reviewer.points}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Review Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg">
            <div>
              <h4 className="font-semibold text-sm">💪 Motivujte zákazníkov na recenzie!</h4>
              <p className="text-xs text-gray-600">Body, odznaky a súťaže za kvalitné hodnotenia</p>
            </div>
            <Button
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              data-testid="add-review-button"
            >
              <Star className="w-4 h-4 mr-2" />
              ✨ Pridať recenziu
            </Button>
          </div>

          {/* Review Form */}
          {showReviewForm && (
            <Card className="border border-purple-200 dark:border-purple-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">📝 Nová recenzia</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Meno zákazníka</label>
                  <Input
                    value={newReview.customerName}
                    onChange={(e) => setNewReview({...newReview, customerName: e.target.value})}
                    placeholder="Zadajte meno zákazníka"
                    data-testid="reviewer-name-input"
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium mb-2 block">Hodnotenie</label>
                  {renderStarRating(newReview.rating, true, 'w-6 h-6')}
                  <div className="text-xs text-gray-600 mt-1">
                    Body za recenziu: +{getPointsForRating(newReview.rating)} 💎
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Komentár</label>
                  <Textarea
                    value={newReview.comment}
                    onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                    placeholder="Napíšte podrobný komentár o produkte..."
                    rows={3}
                    data-testid="review-comment-textarea"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSubmitReview}
                    disabled={!newReview.customerName || !newReview.comment}
                    data-testid="submit-review-button"
                  >
                    ✅ Odoslať recenziu
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowReviewForm(false)}
                    data-testid="cancel-review-button"
                  >
                    ❌ Zrušiť
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Filters and Sorting */}
          <div className="flex flex-wrap items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Filter:</span>
              {(['all', 'verified', 'photos', 'videos'] as const).map((filter) => (
                <Button
                  key={filter}
                  size="sm"
                  variant={selectedFilter === filter ? "default" : "outline"}
                  onClick={() => setSelectedFilter(filter)}
                  data-testid={`filter-${filter}-button`}
                >
                  {filter === 'all' && '🔍 Všetky'}
                  {filter === 'verified' && '✅ Overené'}
                  {filter === 'photos' && '📸 S fotkami'}
                  {filter === 'videos' && '🎥 S videami'}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Zoradiť:</span>
              {(['newest', 'helpful', 'rating', 'points'] as const).map((sort) => (
                <Button
                  key={sort}
                  size="sm"
                  variant={sortBy === sort ? "default" : "outline"}
                  onClick={() => setSortBy(sort)}
                  data-testid={`sort-${sort}-button`}
                >
                  {sort === 'newest' && '⏰ Najnovšie'}
                  {sort === 'helpful' && '👍 Najprínosnejšie'}
                  {sort === 'rating' && '⭐ Najvyššie hodnotenie'}
                  {sort === 'points' && '💎 Najviac bodov'}
                </Button>
              ))}
            </div>
          </div>

          {/* Reviews List */}
          <div className="space-y-4">
            {sortedReviews.map((review) => {
              const LevelIcon = getLevelIcon(review.level);
              return (
                <Card key={review.id} className="border border-gray-200 dark:border-gray-700">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-sm">{review.customerName}</span>
                            {review.verified && (
                              <Badge className="text-xs bg-green-100 text-green-800">
                                ✅ Overené
                              </Badge>
                            )}
                            <Badge className={cn("text-xs", getLevelColor(review.level))}>
                              <LevelIcon className="w-3 h-3 mr-1" />
                              {review.level}
                            </Badge>
                          </div>
                          {renderStarRating(review.rating)}
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-600">
                        <div>{new Date(review.date).toLocaleDateString('sk-SK')}</div>
                        <Badge variant="outline" className="text-xs mt-1">
                          💎 +{review.points} bodov
                        </Badge>
                      </div>
                    </div>

                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                      {review.comment}
                    </p>

                    {/* Media Attachments */}
                    {((review.images && review.images.length > 0) || (review.videos && review.videos.length > 0)) && (
                      <div className="mb-3">
                        <div className="flex gap-2 flex-wrap">
                          {review.images?.map((image, index) => (
                            <div key={index} className="relative">
                              <img
                                src={image}
                                alt={`Review image ${index + 1}`}
                                className="w-16 h-16 rounded object-cover border"
                              />
                              <Camera className="absolute top-1 right-1 w-3 h-3 text-white bg-black/50 rounded" />
                            </div>
                          ))}
                          {review.videos?.map((video, index) => (
                            <div key={index} className="relative">
                              <video
                                src={video}
                                className="w-16 h-16 rounded object-cover border"
                                muted
                              />
                              <Video className="absolute top-1 right-1 w-3 h-3 text-white bg-black/50 rounded" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Review Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-4">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          data-testid={`helpful-button-${review.id}`}
                        >
                          <ThumbsUp className="w-3 h-3 mr-1" />
                          Prínosné ({review.helpful})
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          data-testid={`reply-button-${review.id}`}
                        >
                          <MessageCircle className="w-3 h-3 mr-1" />
                          Odpovedať
                        </Button>
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-1">
                        {review.badges.map((badge, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {badge}
                          </Badge>
                        ))}
                        {review.points >= 100 && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs"
                            onClick={() => onRewardClaim?.(review.id)}
                            data-testid={`claim-reward-${review.id}`}
                          >
                            <Gift className="w-3 h-3 mr-1" />
                            🎁 Odmena
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Empty State */}
          {sortedReviews.length === 0 && (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">📝</div>
              <h3 className="text-lg font-semibold mb-2">Zatiaľ žiadne recenzie</h3>
              <p className="text-gray-600 mb-4">Staňte sa prvým, kto ohodnotí tento produkt!</p>
              <Button
                onClick={() => setShowReviewForm(true)}
                data-testid="first-review-button"
              >
                ✨ Napísať prvú recenziu
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}