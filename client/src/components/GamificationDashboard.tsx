import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trophy, Star, Zap, Target, Gift, TrendingUp, Users, Crown, Sparkles, Award } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

// Typy pre gamifikáciu
interface Achievement {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  rarity: string;
  points: number;
  xpReward: number;
  requirements: any;
  active: boolean;
  hidden: boolean;
}

interface UserAchievement {
  id: string;
  achievementId: string;
  achievement?: Achievement;
  progress: number;
  progressMax: number;
  completed: boolean;
  unlockedAt: string | null;
}

interface GamificationProfile {
  id: string;
  level: number;
  currentXp: number;
  totalXp: number;
  totalPoints: number;
  availablePoints: number;
  totalAchievements: number;
  productsDiscovered: number;
  categoriesExplored: number;
  daysStreak: number;
  currentTitle: string;
  currentBadge: string | null;
}

interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  icon: string;
  challengeType: string;
  targetCount: number;
  pointReward: number;
  xpReward: number;
  currentProgress?: number;
  completed?: boolean;
  expiresAt: string;
}

interface LeaderboardEntry {
  id: string;
  userId: string;
  user?: {
    firstName: string;
    lastName: string;
    profileImageUrl: string;
  };
  totalPoints: number;
  totalXp: number;
  achievementCount: number;
  rank: number;
}

export function GamificationDashboard() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Načítanie profilu
  const { data: profile, isLoading: profileLoading } = useQuery<GamificationProfile>({
    queryKey: ["/api/gamification/profile"]
  });

  // Načítanie úspechov
  const { data: achievements, isLoading: achievementsLoading } = useQuery<UserAchievement[]>({
    queryKey: ["/api/gamification/achievements"]
  });

  // Načítanie denných výziev
  const { data: challenges, isLoading: challengesLoading } = useQuery<DailyChallenge[]>({
    queryKey: ["/api/gamification/daily-challenges"]
  });

  // Načítanie rebríčka
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/gamification/leaderboard"]
  });

  // XP pre ďalší level
  const getXpForLevel = (level: number) => level * 1000;
  const xpForNextLevel = profile ? getXpForLevel(profile.level + 1) : 1000;
  const xpProgress = profile ? (profile.currentXp / xpForNextLevel) * 100 : 0;

  // Filtrovanie úspechov podľa kategórie
  const filteredAchievements = achievements?.filter(ua => 
    selectedCategory === "all" || ua.achievement?.category === selectedCategory
  );

  // Ikona pre raritu
  const getRarityIcon = (rarity: string) => {
    switch (rarity) {
      case "legendary": return <Crown className="w-4 h-4 text-yellow-500" />;
      case "epic": return <Sparkles className="w-4 h-4 text-purple-500" />;
      case "rare": return <Star className="w-4 h-4 text-blue-500" />;
      default: return <Award className="w-4 h-4 text-gray-500" />;
    }
  };

  // Farba pre raritu
  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case "legendary": return "bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800";
      case "epic": return "bg-purple-50 border-purple-200 dark:bg-purple-950 dark:border-purple-800";
      case "rare": return "bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800";
      default: return "bg-gray-50 border-gray-200 dark:bg-gray-900 dark:border-gray-700";
    }
  };

  return (
    <div className="space-y-6">
      {/* Profil hráča */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl flex items-center gap-2">
                <Trophy className="w-6 h-6 text-yellow-500" />
                {profile?.currentTitle || "Nováčik"}
              </CardTitle>
              <CardDescription>
                Level {profile?.level || 1} • {profile?.totalPoints || 0} bodov
              </CardDescription>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Denný streak</p>
              <p className="text-2xl font-bold flex items-center gap-1">
                <Zap className="w-5 h-5 text-orange-500" />
                {profile?.daysStreak || 0} dní
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* XP Progress */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Level {profile?.level || 1}</span>
                <span>{profile?.currentXp || 0} / {xpForNextLevel} XP</span>
                <span>Level {(profile?.level || 0) + 1}</span>
              </div>
              <Progress value={xpProgress} className="h-3" />
            </div>

            {/* Štatistiky */}
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold">{profile?.totalAchievements || 0}</p>
                <p className="text-xs text-muted-foreground">Odznakov</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{profile?.productsDiscovered || 0}</p>
                <p className="text-xs text-muted-foreground">Objavených</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{profile?.categoriesExplored || 0}</p>
                <p className="text-xs text-muted-foreground">Kategórií</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{profile?.availablePoints || 0}</p>
                <p className="text-xs text-muted-foreground">Bodov k dispozícii</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hlavné taby */}
      <Tabs defaultValue="achievements" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="achievements">Odznaky</TabsTrigger>
          <TabsTrigger value="challenges">Denné výzvy</TabsTrigger>
          <TabsTrigger value="leaderboard">Rebríček</TabsTrigger>
        </TabsList>

        {/* Odznaky */}
        <TabsContent value="achievements" className="space-y-4">
          {/* Filter kategórií */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            <Button
              variant={selectedCategory === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("all")}
            >
              Všetky
            </Button>
            <Button
              variant={selectedCategory === "discovery" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("discovery")}
            >
              Objavovanie
            </Button>
            <Button
              variant={selectedCategory === "purchase" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("purchase")}
            >
              Nákupy
            </Button>
            <Button
              variant={selectedCategory === "social" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("social")}
            >
              Sociálne
            </Button>
            <Button
              variant={selectedCategory === "special" ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory("special")}
            >
              Špeciálne
            </Button>
          </div>

          {/* Zoznam odznakov */}
          <ScrollArea className="h-[500px]">
            <div className="grid gap-4">
              {filteredAchievements?.map((ua) => (
                <Card 
                  key={ua.id} 
                  className={`${ua.completed ? getRarityColor(ua.achievement?.rarity || "common") : "opacity-60"} border-2`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="text-4xl">
                        {ua.achievement?.icon || "🏆"}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold">{ua.achievement?.name}</h4>
                          {getRarityIcon(ua.achievement?.rarity || "common")}
                          {ua.completed && (
                            <Badge variant="success" className="ml-auto">
                              ✓ Odomknuté
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {ua.achievement?.description}
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1">
                              <Trophy className="w-4 h-4" />
                              {ua.achievement?.points} bodov
                            </span>
                            <span className="flex items-center gap-1">
                              <Star className="w-4 h-4" />
                              {ua.achievement?.xpReward} XP
                            </span>
                          </div>
                          {!ua.completed && (
                            <div className="flex items-center gap-2">
                              <Progress value={(ua.progress / ua.progressMax) * 100} className="w-20 h-2" />
                              <span className="text-xs text-muted-foreground">
                                {ua.progress}/{ua.progressMax}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Denné výzvy */}
        <TabsContent value="challenges" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Denné výzvy</CardTitle>
              <CardDescription>
                Dokončite výzvy a získajte odmeny!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {challenges?.map((challenge) => (
                  <div key={challenge.id} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="text-3xl">{challenge.icon}</div>
                    <div className="flex-1">
                      <h4 className="font-semibold">{challenge.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {challenge.description}
                      </p>
                      <div className="flex items-center gap-4 mt-2">
                        <Progress 
                          value={(challenge.currentProgress || 0) / challenge.targetCount * 100} 
                          className="flex-1 h-2"
                        />
                        <span className="text-sm">
                          {challenge.currentProgress || 0}/{challenge.targetCount}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm">
                        <span className="flex items-center gap-1">
                          <Gift className="w-4 h-4" />
                          {challenge.pointReward} bodov
                        </span>
                        <span className="flex items-center gap-1">
                          <Star className="w-4 h-4" />
                          {challenge.xpReward} XP
                        </span>
                      </div>
                    </div>
                    {challenge.completed && (
                      <Badge variant="success">Dokončené</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rebríček */}
        <TabsContent value="leaderboard" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Rebríček najlepších
              </CardTitle>
              <CardDescription>
                Tento týždeň • Top 10 hráčov
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {leaderboard?.map((entry, index) => (
                  <div
                    key={entry.id}
                    className={`flex items-center gap-4 p-4 rounded-lg border ${
                      index === 0 ? "bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-800" :
                      index === 1 ? "bg-gray-50 border-gray-200 dark:bg-gray-900 dark:border-gray-700" :
                      index === 2 ? "bg-orange-50 border-orange-200 dark:bg-orange-950 dark:border-orange-800" :
                      ""
                    }`}
                  >
                    <div className="text-2xl font-bold w-12 text-center">
                      {entry.rank === 1 ? "🥇" :
                       entry.rank === 2 ? "🥈" :
                       entry.rank === 3 ? "🥉" :
                       `#${entry.rank}`}
                    </div>
                    <img
                      src={entry.user?.profileImageUrl || "/profile-pics/default-avatar.svg"}
                      alt=""
                      className="w-10 h-10 rounded-full"
                    />
                    <div className="flex-1">
                      <p className="font-semibold">
                        {entry.user?.firstName} {entry.user?.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {entry.achievementCount} odznakov
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">{entry.totalPoints}</p>
                      <p className="text-xs text-muted-foreground">bodov</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}