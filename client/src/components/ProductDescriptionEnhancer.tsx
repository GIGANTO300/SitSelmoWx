import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles, Wand2, Target, TrendingUp, Users, Star } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ProductDescriptionEnhancerProps {
  originalText: string;
  productName: string;
  productPrice?: string;
  onEnhanced: (enhancedText: string) => void;
  className?: string;
}

interface EnhancementStyle {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  prompt: string;
}

const enhancementStyles: EnhancementStyle[] = [
  {
    id: "professional",
    name: "🎯 Profesionálny",
    description: "Formálny a dôveryhodný štýl pre B2B a prémiové produkty",
    icon: Target,
    prompt: "Vytvor profesionálny, formálny a dôveryhodný popis produktu. Zdôrazni kvalitu, spoľahlivosť a odborné aspekty. Použij technické termíny, ak sú relevantné."
  },
  {
    id: "emotional",
    name: "💖 Emocionálny",
    description: "Zapôsobí na emócie a vyvolá túžbu po kúpe",
    icon: Star,
    prompt: "Vytvor emocionálne pôsobivý popis, ktorý vyvoláva pocity radosti, spokojnosti a túžby. Zdôrazni, ako produkt zlepší život zákazníka a aké pocity prinesie."
  },
  {
    id: "trendy",
    name: "🔥 Trendy",
    description: "Mladistvý a moderný štýl pre mladú generáciu",
    icon: TrendingUp,
    prompt: "Vytvor moderný, trendy popis v štýle mladej generácie. Použij aktuálne výrazy, zdôrazni štýlovosť a modernosť. Popis musí byť cool a atraktívny."
  },
  {
    id: "social",
    name: "📱 Sociálne siete",
    description: "Optimalizované pre zdieľanie na sociálnych sieťach",
    icon: Users,
    prompt: "Vytvor popis optimalizovaný pre sociálne siete - krátky, výstižný, so silnými háčikmi. Zdôrazni, prečo sa to oplatí zdieľať a čo z toho majú ostatní."
  }
];

export function ProductDescriptionEnhancer({
  originalText,
  productName,
  productPrice,
  onEnhanced,
  className
}: ProductDescriptionEnhancerProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState("");
  const [selectedStyle, setSelectedStyle] = useState<string>("professional");
  const { toast } = useToast();

  const handleEnhance = async (style: EnhancementStyle) => {
    if (!originalText.trim()) {
      toast({
        title: "⚠️ Chyba",
        description: "Najprv napíšte základný popis produktu",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setSelectedStyle(style.id);

    try {
      const response = await apiRequest("POST", "/api/ai/enhance-description", {
        originalText,
        productName,
        productPrice,
        style: style.id,
        stylePrompt: style.prompt,
        language: "slovak"
      });

      const data = await response.json();
      
      if (data.enhancedText) {
        setGeneratedText(data.enhancedText);
        toast({
          title: "✨ Úspech!",
          description: `Popis vytvorený v ${style.name} štýle`,
        });
      }
    } catch (error) {
      console.error("Chyba pri generovaní popisu:", error);
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa vygenerovať popis. Skúste to znova.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAccept = () => {
    onEnhanced(generatedText);
    toast({
      title: "✅ Popis akceptovaný!",
      description: "AI-vylepšený popis bol použitý",
    });
  };

  return (
    <div className={className}>
      <Card className="border-2 border-gradient-to-r from-blue-200 to-purple-200 dark:from-blue-800 dark:to-purple-800">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="w-6 h-6 text-yellow-500" />
            🤖 AI Description Enhancer - BRUTÁLNA ÚROVEŇ!
          </CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Vyberte štýl a nechajte AI vytvoriť perfektný popis produktu
          </p>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Style Selection */}
          <div>
            <Label className="text-base font-semibold mb-3 block">
              🎨 Vyberte štýl popisu:
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {enhancementStyles.map((style) => {
                const Icon = style.icon;
                return (
                  <Button
                    key={style.id}
                    variant={selectedStyle === style.id ? "default" : "outline"}
                    className="h-auto p-3 flex flex-col items-start gap-2 transition-all hover:scale-105"
                    onClick={() => handleEnhance(style)}
                    disabled={isGenerating}
                    data-testid={`button-style-${style.id}`}
                  >
                    <div className="flex items-center gap-2 w-full">
                      <Icon className="w-4 h-4" />
                      <span className="font-semibold text-sm">{style.name}</span>
                    </div>
                    <span className="text-xs text-left opacity-80 leading-tight">
                      {style.description}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Generate Button */}
          <div className="flex justify-center">
            <Button
              onClick={() => {
                const style = enhancementStyles.find(s => s.id === selectedStyle);
                if (style) handleEnhance(style);
              }}
              disabled={isGenerating || !originalText.trim()}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8 py-3 text-lg"
              data-testid="button-generate-description"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generujem...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  🚀 Vygeneruj BRUTÁLNY popis!
                </>
              )}
            </Button>
          </div>

          {/* Generated Result */}
          {generatedText && (
            <Card className="bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 border-green-200 dark:border-green-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-green-800 dark:text-green-200 flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  ✨ AI-vylepšený popis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={generatedText}
                  onChange={(e) => setGeneratedText(e.target.value)}
                  rows={8}
                  className="bg-white/50 dark:bg-gray-800/50 border-green-300 dark:border-green-700"
                  placeholder="Tu sa zobrazí AI-vylepšený popis..."
                  data-testid="textarea-enhanced-description"
                />
                
                <div className="flex gap-3">
                  <Button
                    onClick={handleAccept}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    data-testid="button-accept-enhanced"
                  >
                    ✅ Použiť tento popis
                  </Button>
                  <Button
                    onClick={() => {
                      const style = enhancementStyles.find(s => s.id === selectedStyle);
                      if (style) handleEnhance(style);
                    }}
                    variant="outline"
                    disabled={isGenerating}
                    data-testid="button-regenerate"
                  >
                    <Wand2 className="w-4 h-4 mr-2" />
                    Regenerovať
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tips */}
          <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <CardContent className="pt-4">
              <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2 flex items-center gap-2">
                <Target className="w-4 h-4" />
                💡 Tipy pre najlepšie výsledky:
              </h4>
              <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                <li>• Napíšte aspoň základné informácie o produkte</li>
                <li>• Uveďte kľúčové vlastnosti a výhody</li>
                <li>• Spomeňte cieľovú skupinu zákazníkov</li>
                <li>• AI vygeneruje popis optimalizovaný pre slovenský trh</li>
              </ul>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}