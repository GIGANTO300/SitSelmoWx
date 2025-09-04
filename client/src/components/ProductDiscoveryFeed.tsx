import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, Share2, ShoppingCart, Eye, Sparkles, TrendingUp, Clock, Award, Zap, Crown } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

interface DiscoveryProduct {
  id: string;
  name: string;
  description: string;
  price: string;
  images: string[];
  category: string;
  tags: string[];
  viewCount: number;
  likeCount: number;
  isNew: boolean;
  isTrending: boolean;
  discoveryScore: number;
  xpReward: number;
  pointsReward: number;
}

interface DiscoveryAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpEarned: number;
  pointsEarned: number;
}

export function ProductDiscoveryFeed() {
  const [filter, setFilter] = useState<string>("all");
  const [viewedProducts, setViewedProducts] = useState<Set<string>>(new Set());
  const [earnedXP, setEarnedXP] = useState(0);
  const [showAchievement, setShowAchievement] = useState<DiscoveryAchievement | null>(null);

  // Načítanie produktov
  const { data: products, isLoading, refetch } = useQuery<DiscoveryProduct[]>({
    queryKey: ["/api/gamification/discovery-feed", filter]
  });

  // Tracking zobrazenia produktu
  const trackViewMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest(`/api/gamification/track-view`, {
        method: "POST",
        body: JSON.stringify({ productId, activityType: "view" })
      });
    },
    onSuccess: (data) => {
      if (data.xpEarned) {
        setEarnedXP(prev => prev + data.xpEarned);
        
        // Animácia pre získané XP
        toast({
          title: `+${data.xpEarned} XP`,
          description: "Za objavenie nového produktu!",
        });
      }
      
      // Ak bol odomknutý achievement
      if (data.achievement) {
        setShowAchievement(data.achievement);
        setTimeout(() => setShowAchievement(null), 5000);
      }
    }
  });

  // Like produktu
  const likeMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest(`/api/gamification/like-product`, {
        method: "POST",
        body: JSON.stringify({ productId })
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/gamification/discovery-feed"] });
      
      if (data.pointsEarned) {
        toast({
          title: `+${data.pointsEarned} bodov`,
          description: "Za označenie produktu páči sa mi!",
        });
      }
    }
  });

  // Zdieľanie produktu
  const shareMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest(`/api/gamification/share-product`, {
        method: "POST",
        body: JSON.stringify({ productId })
      });
    },
    onSuccess: (data) => {
      if (data.pointsEarned) {
        toast({
          title: `+${data.pointsEarned} bodov`,
          description: "Za zdieľanie produktu!",
        });
      }
    }
  });

  // Tracking zobrazenia pri scrolle
  const handleProductView = (productId: string) => {
    if (!viewedProducts.has(productId)) {
      setViewedProducts(prev => new Set([...prev, productId]));
      trackViewMutation.mutate(productId);
    }
  };

  // Farba karty podľa discovery score
  const getCardGlow = (score: number) => {
    if (score >= 90) return "ring-2 ring-yellow-400 shadow-yellow-200/50";
    if (score >= 75) return "ring-2 ring-purple-400 shadow-purple-200/50";
    if (score >= 60) return "ring-2 ring-blue-400 shadow-blue-200/50";
    return "";
  };

  // Ikona pre špeciálne produkty
  const getSpecialIcon = (product: DiscoveryProduct) => {
    if (product.discoveryScore >= 90) return <Crown className="w-5 h-5 text-yellow-500" />;
    if (product.isTrending) return <TrendingUp className="w-5 h-5 text-orange-500" />;
    if (product.isNew) return <Sparkles className="w-5 h-5 text-blue-500" />;
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header s filtrami */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Objav nové produkty</h2>
          <p className="text-muted-foreground">
            Získaj XP a body za objavovanie
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-lg px-3 py-1">
            <Zap className="w-4 h-4 mr-1" />
            {earnedXP} XP dnes
          </Badge>
        </div>
      </div>

      {/* Filtre */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
        >
          Všetky
        </Button>
        <Button
          variant={filter === "new" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("new")}
          className="gap-1"
        >
          <Sparkles className="w-4 h-4" />
          Novinky
        </Button>
        <Button
          variant={filter === "trending" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("trending")}
          className="gap-1"
        >
          <TrendingUp className="w-4 h-4" />
          Trendy
        </Button>
        <Button
          variant={filter === "rare" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("rare")}
          className="gap-1"
        >
          <Crown className="w-4 h-4" />
          Vzácne
        </Button>
      </div>

      {/* Achievement notifikácia */}
      <AnimatePresence>
        {showAchievement && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 right-4 z-50"
          >
            <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950 dark:to-orange-950 border-yellow-300">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="text-4xl">{showAchievement.icon}</div>
                  <div>
                    <h4 className="font-bold">{showAchievement.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {showAchievement.description}
                    </p>
                    <div className="flex gap-2 mt-1 text-sm">
                      <span className="text-yellow-600">+{showAchievement.xpEarned} XP</span>
                      <span className="text-orange-600">+{showAchievement.pointsEarned} bodov</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Produktový feed */}
      <ScrollArea className="h-[600px]">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-48 w-full" />
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full mb-1" />
                  <Skeleton className="h-4 w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {products?.map((product) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.2 }}
                onViewportEnter={() => handleProductView(product.id)}
              >
                <Card className={`overflow-hidden transition-all ${getCardGlow(product.discoveryScore)}`}>
                  {/* Obrázok produktu */}
                  <div className="relative aspect-square bg-gray-100 dark:bg-gray-800">
                    {product.images[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-gray-400">
                        <ShoppingCart className="w-12 h-12" />
                      </div>
                    )}
                    
                    {/* Odznaky */}
                    <div className="absolute top-2 left-2 flex gap-1">
                      {product.isNew && (
                        <Badge className="bg-blue-500 text-white">Novinka</Badge>
                      )}
                      {product.isTrending && (
                        <Badge className="bg-orange-500 text-white">Trendy</Badge>
                      )}
                      {product.discoveryScore >= 90 && (
                        <Badge className="bg-yellow-500 text-white">Vzácne</Badge>
                      )}
                    </div>
                    
                    {/* XP a body */}
                    <div className="absolute top-2 right-2 flex flex-col gap-1">
                      <Badge variant="secondary" className="bg-white/90 dark:bg-black/90">
                        +{product.xpReward} XP
                      </Badge>
                      <Badge variant="secondary" className="bg-white/90 dark:bg-black/90">
                        +{product.pointsReward} b
                      </Badge>
                    </div>
                  </div>
                  
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold flex items-center gap-2">
                          {product.name}
                          {getSpecialIcon(product)}
                        </h3>
                        <p className="text-2xl font-bold text-primary mt-1">
                          {product.price} €
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pt-0">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {product.description}
                    </p>
                    
                    {/* Tagy */}
                    <div className="flex gap-1 mt-3 flex-wrap">
                      {product.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                  
                  <CardFooter className="pt-0">
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          {product.viewCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="w-4 h-4" />
                          {product.likeCount}
                        </span>
                      </div>
                      
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => likeMutation.mutate(product.id)}
                        >
                          <Heart className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => shareMutation.mutate(product.id)}
                        >
                          <Share2 className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="default">
                          Zobraziť
                        </Button>
                      </div>
                    </div>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}