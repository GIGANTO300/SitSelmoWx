import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GamificationDashboard } from "@/components/GamificationDashboard";
import { ProductDiscoveryFeed } from "@/components/ProductDiscoveryFeed";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sparkles, Trophy, TrendingUp } from "lucide-react";

export default function DiscoveryPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold flex items-center gap-3 mb-2">
          <Sparkles className="w-10 h-10 text-purple-500" />
          Centrum objavovania
        </h1>
        <p className="text-lg text-muted-foreground">
          Objavuj nové produkty, získavaj body a odznaky, a staň sa najlepším objaviteľom!
        </p>
      </div>

      {/* Hlavné taby */}
      <Tabs defaultValue="discover" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
          <TabsTrigger value="discover" className="gap-2">
            <TrendingUp className="w-4 h-4" />
            Objavuj
          </TabsTrigger>
          <TabsTrigger value="achievements" className="gap-2">
            <Trophy className="w-4 h-4" />
            Môj profil
          </TabsTrigger>
        </TabsList>

        {/* Tab: Objavovanie produktov */}
        <TabsContent value="discover" className="space-y-6">
          <ProductDiscoveryFeed />
        </TabsContent>

        {/* Tab: Profil a úspechy */}
        <TabsContent value="achievements" className="space-y-6">
          <GamificationDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
}