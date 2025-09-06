import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Star, 
  Trophy, 
  Users, 
  Gift,
  Crown,
  Sparkles,
  TrendingUp,
  Award,
  Plus,
  Coins
} from "lucide-react";

interface CustomerLoyalty {
  id: string;
  customerId: string;
  customerName: string;
  points: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  totalSpent: number;
  ordersCount: number;
  lastActivity: string;
}

interface LoyaltyReward {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  tier: string;
  isActive: boolean;
}

interface LoyaltyStats {
  totalCustomers: number;
  totalPointsAwarded: number;
  totalRewards: number;
  tierDistribution: {
    Bronze: number;
    Silver: number;
    Gold: number;
    Platinum: number;
  };
}

export default function AiLoyaltyPage() {
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [pointsToAward, setPointsToAward] = useState<number>(0);
  const [newReward, setNewReward] = useState({
    name: "",
    description: "",
    pointsCost: 0,
    tier: "Bronze"
  });
  const [isAddingReward, setIsAddingReward] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch loyalty data
  const { data: customers = [], isLoading: customersLoading } = useQuery<CustomerLoyalty[]>({
    queryKey: ["/api/loyalty/customers"],
  });

  const { data: rewards = [], isLoading: rewardsLoading } = useQuery<LoyaltyReward[]>({
    queryKey: ["/api/loyalty/rewards"],
  });

  const { data: stats } = useQuery<LoyaltyStats>({
    queryKey: ["/api/loyalty/stats"],
  });

  // Award points mutation
  const awardPointsMutation = useMutation({
    mutationFn: (data: { customerId: string; points: number; reason: string }) => 
      apiRequest('/api/loyalty/award-points', {
        method: 'POST',
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loyalty/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/loyalty/stats"] });
      toast({
        title: "🎉 Body pridané",
        description: `${pointsToAward} bodov bolo úspešne pridaných zákazníkovi`,
      });
      setPointsToAward(0);
      setSelectedCustomer("");
    }
  });

  // Create reward mutation
  const createRewardMutation = useMutation({
    mutationFn: (reward: Omit<LoyaltyReward, 'id' | 'isActive'>) => 
      apiRequest('/api/loyalty/rewards', {
        method: 'POST',
        body: JSON.stringify({ ...reward, isActive: true })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loyalty/rewards"] });
      setNewReward({ name: "", description: "", pointsCost: 0, tier: "Bronze" });
      setIsAddingReward(false);
      toast({
        title: "✅ Odmena vytvorená",
        description: "Nová loyalty odmena bola pridaná",
      });
    }
  });

  const handleAwardPoints = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCustomer && pointsToAward > 0) {
      awardPointsMutation.mutate({
        customerId: selectedCustomer,
        points: pointsToAward,
        reason: "Manuálne pridanie bodov"
      });
    }
  };

  const handleCreateReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (newReward.name && newReward.pointsCost > 0) {
      createRewardMutation.mutate(newReward);
    }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'Bronze': return <Award className="h-4 w-4 text-amber-600" />;
      case 'Silver': return <Trophy className="h-4 w-4 text-gray-500" />;
      case 'Gold': return <Star className="h-4 w-4 text-yellow-500" />;
      case 'Platinum': return <Crown className="h-4 w-4 text-purple-600" />;
      default: return <Award className="h-4 w-4" />;
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'Bronze': return 'bg-amber-100 text-amber-800';
      case 'Silver': return 'bg-gray-100 text-gray-800';
      case 'Gold': return 'bg-yellow-100 text-yellow-800';
      case 'Platinum': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Star className="h-8 w-8 text-yellow-600" />
            Customer Loyalty Program
          </h1>
          <p className="text-muted-foreground">
            Bodový systém a odmeny pre verných zákazníkov
          </p>
        </div>
        <Badge variant="secondary" className="px-3 py-1">
          <Sparkles className="h-4 w-4 mr-1" />
          AI-Powered Rewards
        </Badge>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Celkom Zákazníkov</p>
                <p className="text-2xl font-bold">{stats?.totalCustomers || 0}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Rozdané Body</p>
                <p className="text-2xl font-bold">{stats?.totalPointsAwarded || 0}</p>
              </div>
              <Coins className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Dostupné Odmeny</p>
                <p className="text-2xl font-bold">{rewards.length}</p>
              </div>
              <Gift className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Platinum Tier</p>
                <p className="text-2xl font-bold text-purple-600">
                  {stats?.tierDistribution?.Platinum || 0}
                </p>
              </div>
              <Crown className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer Points Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-5 w-5" />
              Správa Bodov Zákazníkov
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAwardPoints} className="space-y-3">
              <div>
                <label className="text-sm font-medium">Zákazník</label>
                <select 
                  className="w-full mt-1 px-3 py-2 border rounded-md"
                  value={selectedCustomer}
                  onChange={(e) => setSelectedCustomer(e.target.value)}
                  required
                >
                  <option value="">Vyberte zákazníka...</option>
                  {customers.map((customer) => (
                    <option key={customer.customerId} value={customer.customerId}>
                      {customer.customerName} ({customer.points} bodov - {customer.tier})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Body na pridanie</label>
                <Input
                  type="number"
                  value={pointsToAward}
                  onChange={(e) => setPointsToAward(Number(e.target.value))}
                  min="1"
                  className="mt-1"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={awardPointsMutation.isPending}
              >
                <Plus className="h-4 w-4 mr-2" />
                Pridať Body
              </Button>
            </form>

            {/* Selected Customer Info */}
            {selectedCustomer && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                {(() => {
                  const customer = customers.find(c => c.customerId === selectedCustomer);
                  return customer ? (
                    <div>
                      <h4 className="font-medium flex items-center gap-2">
                        {customer.customerName}
                        <Badge className={getTierColor(customer.tier)}>
                          {getTierIcon(customer.tier)}
                          {customer.tier}
                        </Badge>
                      </h4>
                      <div className="text-sm text-muted-foreground space-y-1 mt-2">
                        <p>Aktuálne body: <span className="font-medium">{customer.points}</span></p>
                        <p>Celkovo minul: <span className="font-medium">{customer.totalSpent}€</span></p>
                        <p>Počet objednávek: <span className="font-medium">{customer.ordersCount}</span></p>
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tier Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Rozdelenie Tier-ov
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.tierDistribution && Object.entries(stats.tierDistribution).map(([tier, count]) => (
                <div key={tier} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getTierIcon(tier)}
                    <span className="font-medium">{tier}</span>
                  </div>
                  <Badge className={getTierColor(tier)}>
                    {count} zákazníkov
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rewards Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              Loyalty Odmeny ({rewards.length})
            </CardTitle>
            <Button 
              size="sm" 
              onClick={() => setIsAddingReward(true)}
              disabled={isAddingReward}
            >
              <Plus className="h-4 w-4 mr-1" />
              Pridať Odmenu
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add New Reward */}
          {isAddingReward && (
            <form onSubmit={handleCreateReward} className="space-y-3 p-3 border rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  placeholder="Názov odmeny"
                  value={newReward.name}
                  onChange={(e) => setNewReward({...newReward, name: e.target.value})}
                  required
                />
                <Input
                  type="number"
                  placeholder="Cena v bodoch"
                  value={newReward.pointsCost}
                  onChange={(e) => setNewReward({...newReward, pointsCost: Number(e.target.value)})}
                  min="1"
                  required
                />
              </div>
              <select 
                className="w-full px-3 py-2 border rounded-md"
                value={newReward.tier}
                onChange={(e) => setNewReward({...newReward, tier: e.target.value})}
              >
                <option value="Bronze">Bronze</option>
                <option value="Silver">Silver</option>
                <option value="Gold">Gold</option>
                <option value="Platinum">Platinum</option>
              </select>
              <Textarea
                placeholder="Popis odmeny..."
                value={newReward.description}
                onChange={(e) => setNewReward({...newReward, description: e.target.value})}
                required
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={createRewardMutation.isPending}>
                  <Gift className="h-4 w-4 mr-1" />
                  Vytvoriť Odmenu
                </Button>
                <Button 
                  type="button" 
                  size="sm" 
                  variant="outline"
                  onClick={() => {
                    setIsAddingReward(false);
                    setNewReward({ name: "", description: "", pointsCost: 0, tier: "Bronze" });
                  }}
                >
                  Zrušiť
                </Button>
              </div>
            </form>
          )}

          {/* Rewards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rewardsLoading ? (
              <div className="col-span-full text-center py-4">Načítavam odmeny...</div>
            ) : rewards.length === 0 ? (
              <div className="col-span-full text-center py-8 text-muted-foreground">
                <Gift className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Zatiaľ žiadne odmeny</p>
              </div>
            ) : (
              rewards.map((reward) => (
                <div key={reward.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{reward.name}</h4>
                    <Badge className={getTierColor(reward.tier)}>
                      {getTierIcon(reward.tier)}
                      {reward.tier}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {reward.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-sm font-medium text-orange-600">
                      <Coins className="h-4 w-4" />
                      {reward.pointsCost} bodov
                    </div>
                    <Badge variant={reward.isActive ? "default" : "secondary"}>
                      {reward.isActive ? "Aktívna" : "Neaktívna"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Top Customers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Top Verní Zákazníci
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {customersLoading ? (
              <div className="text-center py-4">Načítavam zákazníkov...</div>
            ) : customers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Zatiaľ žiadni zákazníci v loyalty programe</p>
              </div>
            ) : (
              customers
                .sort((a, b) => b.points - a.points)
                .slice(0, 10)
                .map((customer, index) => (
                  <div key={customer.customerId} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center text-sm font-bold">
                        #{index + 1}
                      </div>
                      <div>
                        <div className="font-medium">{customer.customerName}</div>
                        <div className="text-sm text-muted-foreground">
                          {customer.ordersCount} objednávok • {customer.totalSpent}€ celkom
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-sm font-medium">
                        <Coins className="h-4 w-4 text-yellow-600" />
                        {customer.points}
                      </div>
                      <Badge className={getTierColor(customer.tier)}>
                        {getTierIcon(customer.tier)}
                        {customer.tier}
                      </Badge>
                    </div>
                  </div>
                ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}