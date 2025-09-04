import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Zap, Target, DollarSign, Search, MessageSquare, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AIEcommerceAssistantProps {
  productData?: {
    name: string;
    description: string;
    price?: number;
  };
  onSuggestionApply?: (suggestion: any) => void;
  className?: string;
}

export function AIEcommerceAssistant({ productData, onSuggestionApply, className }: AIEcommerceAssistantProps) {
  const [activeService, setActiveService] = useState<'seo' | 'copywriting' | 'pricing' | 'category'>('seo');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<any>(null);
  const { toast } = useToast();

  const services = {
    seo: {
      icon: <Search className="w-5 h-5" />,
      title: "🚀 SEO Optimalizácia",
      description: "Optimalizuj pre slovenské vyhľadávanie",
      color: "from-blue-500 to-indigo-500"
    },
    copywriting: {
      icon: <MessageSquare className="w-5 h-5" />,
      title: "✍️ Copywriting Expert",
      description: "Vytvor predajný obsah pre slovenský trh",
      color: "from-purple-500 to-pink-500"
    },
    pricing: {
      icon: <DollarSign className="w-5 h-5" />,
      title: "💰 Cenová Optimalizácia",
      description: "Navrhni optimálnu cenu pre trh",
      color: "from-green-500 to-emerald-500"
    },
    category: {
      icon: <Target className="w-5 h-5" />,
      title: "🎯 Smart Kategorizácia",
      description: "Automatická kategorizácia produktu",
      color: "from-orange-500 to-red-500"
    }
  };

  const processSEO = async () => {
    if (!productData?.name) return;

    setIsProcessing(true);
    try {
      const response = await apiRequest("POST", "/api/ai/seo-optimize", {
        title: productData.name,
        description: productData.description || "",
        targetAudience: "slovenský zákazník",
        industry: "e-commerce",
        keywords: []
      });

      const data = await response.json();
      setResults(data);

      toast({
        title: "🚀 SEO Optimalizácia dokončená!",
        description: `Vytvorený optimalizovaný obsah s ${Math.round(data.confidence * 100)}% presnosťou`,
      });
    } catch (error) {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa optimalizovať SEO",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const processCopywriting = async () => {
    if (!productData?.description) return;

    setIsProcessing(true);
    try {
      const response = await apiRequest("POST", "/api/ai/copywriting", {
        type: 'product_review',
        content: productData.description,
        context: `Produkt: ${productData.name}`,
        tone: 'enthusiastic',
        targetKeywords: []
      });

      const data = await response.json();
      setResults(data);

      toast({
        title: "✍️ Copywriting dokončený!",
        description: `Vytvorený predajný obsah s ${Math.round(data.confidence * 100)}% kvalitou`,
      });
    } catch (error) {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa vytvoriť copywriting",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const processPricing = async () => {
    if (!productData?.name) return;

    setIsProcessing(true);
    try {
      const response = await apiRequest("POST", "/api/ai/price-optimize", {
        productName: productData.name,
        description: productData.description || "",
        currentPrice: productData.price
      });

      const data = await response.json();
      setResults(data);

      toast({
        title: "💰 Cenová analýza dokončená!",
        description: `Navrhnutá optimálna cena s ${Math.round(data.confidence * 100)}% presnosťou`,
      });
    } catch (error) {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa analyzovať cenu",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const processCategory = async () => {
    if (!productData?.name) return;

    setIsProcessing(true);
    try {
      const response = await apiRequest("POST", "/api/ai/categorize", {
        productName: productData.name,
        description: productData.description || ""
      });

      const data = await response.json();
      setResults(data);

      toast({
        title: "🎯 Kategorizácia dokončená!",
        description: `Navrhnutá kategória s ${Math.round(data.confidence * 100)}% presnosťou`,
      });
    } catch (error) {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa kategorizovať produkt",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProcess = () => {
    switch (activeService) {
      case 'seo': return processSEO();
      case 'copywriting': return processCopywriting();
      case 'pricing': return processPricing();
      case 'category': return processCategory();
    }
  };

  const applyResultsToProduct = () => {
    if (!results || !onSuggestionApply) return;

    // Zaisti že text sa aplikuje
    onSuggestionApply(results);
    
    // Dodatočný toast pre potvrdenie
    toast({
      title: "✅ Popis aplikovaný!",
      description: "AI vygenerovaný text bol automaticky skopírovaný do popisu produktu",
    });
  };

  return (
    <Card className={`border-2 border-gradient-to-r ${services[activeService].color} ${className}`}>
      <CardHeader className={`bg-gradient-to-r ${services[activeService].color} text-white`}>
        <CardTitle className="flex items-center gap-3">
          <Sparkles className="w-6 h-6" />
          🤖 AI Ecommerce Assistant
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        {/* Service Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(services).map(([key, service]) => (
            <Button
              key={key}
              variant={activeService === key ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveService(key as any)}
              className={`flex flex-col items-center gap-2 h-auto py-4 ${
                activeService === key ? `bg-gradient-to-r ${service.color} text-white` : ''
              }`}
            >
              {service.icon}
              <div className="text-center">
                <div className="font-semibold text-xs">{service.title}</div>
                <div className="text-xs opacity-80">{service.description}</div>
              </div>
            </Button>
          ))}
        </div>

        {/* Product Info */}
        {productData && (
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
            <Label className="text-sm font-medium">📦 Produkt na analýzu:</Label>
            <div className="mt-2">
              <div className="font-semibold">{productData.name}</div>
              {productData.description && (
                <div className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-3">
                  {productData.description}
                </div>
              )}
              {productData.price && (
                <Badge variant="secondary" className="mt-2">
                  💰 {productData.price}€
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Process Button */}
        <Button
          onClick={handleProcess}
          disabled={isProcessing || !productData?.name}
          className={`w-full bg-gradient-to-r ${services[activeService].color} hover:opacity-90 text-white py-3`}
          size="lg"
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ⏳ Spracovávam...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              🚀 Spustiť {services[activeService].title}
            </>
          )}
        </Button>

        {/* Results */}
        {results && (
          <div className="border rounded-lg p-4 bg-green-50 dark:bg-green-900/20">
            <div className="flex items-center justify-between mb-3">
              <Label className="font-semibold">✨ AI Výsledky:</Label>
              <Badge variant="secondary">
                📊 {Math.round(results.confidence * 100)}% presnosť
              </Badge>
            </div>

            {activeService === 'seo' && (
              <div className="space-y-3">
                <div>
                  <Label className="text-sm">🎯 Optimalizovaný titul:</Label>
                  <div className="text-sm mt-1 p-2 bg-white dark:bg-gray-800 rounded border">
                    {results.optimizedTitle}
                  </div>
                </div>
                <div>
                  <Label className="text-sm">📝 Optimalizovaný popis:</Label>
                  <div className="text-sm mt-1 p-2 bg-white dark:bg-gray-800 rounded border">
                    {results.optimizedDescription}
                  </div>
                </div>
                {results.suggestedKeywords?.length > 0 && (
                  <div>
                    <Label className="text-sm">🔑 Kľúčové slová:</Label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {results.suggestedKeywords.map((keyword: string, index: number) => (
                        <Badge key={index} variant="outline">{keyword}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeService === 'copywriting' && (
              <div className="space-y-3">
                <div>
                  <Label className="text-sm">✍️ Optimalizovaný obsah:</Label>
                  <Textarea
                    value={results.optimizedContent}
                    readOnly
                    rows={6}
                    className="mt-1"
                  />
                </div>
                {results.suggestions?.length > 0 && (
                  <div>
                    <Label className="text-sm">💡 Návrhy na zlepšenie:</Label>
                    <ul className="list-disc list-inside mt-1 text-sm space-y-1">
                      {results.suggestions.map((suggestion: string, index: number) => (
                        <li key={index}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeService === 'pricing' && (
              <div className="space-y-3">
                <div className="text-center">
                  <Label className="text-sm">💰 Odporúčaná cena:</Label>
                  <div className="text-2xl font-bold text-green-600 mt-1">
                    {results.suggestedPrice}€
                  </div>
                </div>
                <div>
                  <Label className="text-sm">📊 Zdôvodnenie:</Label>
                  <div className="text-sm mt-1 p-2 bg-white dark:bg-gray-800 rounded border">
                    {results.reasoning}
                  </div>
                </div>
              </div>
            )}

            {activeService === 'category' && (
              <div className="space-y-3">
                <div>
                  <Label className="text-sm">🎯 Navrhnutá kategória:</Label>
                  <Badge variant="default" className="ml-2 bg-blue-600">
                    {results.category}
                  </Badge>
                </div>
                {results.alternatives?.length > 0 && (
                  <div>
                    <Label className="text-sm">🔄 Alternatívne kategórie:</Label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {results.alternatives.map((alt: string, index: number) => (
                        <Badge key={index} variant="outline">{alt}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {onSuggestionApply && (
              <Button 
                onClick={applyResultsToProduct}
                className="w-full mt-4"
                variant="default"
              >
                ✅ Aplikovať na produkt
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}