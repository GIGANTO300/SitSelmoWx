import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Sparkles, 
  Wand2, 
  Loader2, 
  Search, 
  Tag, 
  Hash,
  TrendingUp,
  Target,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Zap,
  MessageCircle,
  Link2,
  ArrowRight,
  Brain,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface SEOData {
  title?: string;
  description?: string;
  keywords?: string;
  tags?: string[];
  redirectUrl?: string;
  slug?: string;
  content?: string;
  focusKeyword?: string;
}

interface SEOOptimizerEnhancedProps {
  data: SEOData;
  onChange: (data: SEOData) => void;
  productName?: string;
  productDescription?: string;
  className?: string;
}

interface SEOTemplate {
  id: string;
  name: string;
  prompt: string;
  example: string;
}

export function SEOOptimizerEnhanced({ 
  data, 
  onChange, 
  productName, 
  productDescription,
  className 
}: SEOOptimizerEnhancedProps) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<SEOTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [keywordAnalysis, setKeywordAnalysis] = useState<any>(null);
  const [seoScore, setSeoScore] = useState(0);
  const [tagInput, setTagInput] = useState("");
  const [activeTab, setActiveTab] = useState("basic");
  const { toast } = useToast();

  // Načítaj SEO šablóny
  useEffect(() => {
    loadTemplates();
  }, []);

  // Analyzuj kľúčové slová pri zmene textov
  useEffect(() => {
    const text = `${data.title || ""} ${data.description || ""} ${data.content || ""}`;
    if (text.length > 10) {
      analyzeKeywordsLocally(text);
    }
  }, [data.title, data.description, data.content]);

  const loadTemplates = () => {
    const defaultTemplates = [
      {
        id: "emotional",
        name: "🔥 Emočný predaj",
        prompt: "Prepíš text tak, aby vyvolával silné emócie a túžbu po produkte. Používaj power words a urgentné výzvy k akcii.",
        example: "LIMITOVANÁ EDÍCIA! Získajte teraz alebo prídete o túto jedinečnú príležitosť!"
      },
      {
        id: "benefits",
        name: "💎 Zameranie na výhody",
        prompt: "Zdôrazni konkrétne výhody pre zákazníka. Čo získa? Ako mu to zlepší život?",
        example: "Ušetríte čas, peniaze a získate pohodlie, ktoré si zaslúžite"
      },
      {
        id: "storytelling",
        name: "📖 Príbeh produktu",
        prompt: "Vytvor príbeh okolo produktu. Ako vznikol? Aká je jeho misia? Prečo je výnimočný?",
        example: "Náš príbeh začal pred 10 rokmi, keď sme hľadali riešenie..."
      },
      {
        id: "luxury",
        name: "✨ Luxus a exkluzivita",
        prompt: "Prezentuj produkt ako prémiový, luxusný a exkluzívny. Pre náročných zákazníkov.",
        example: "Exkluzívna kolekcia pre tých, ktorí vyžadujú to najlepšie"
      },
      {
        id: "social_proof",
        name: "⭐ Sociálny dôkaz",
        prompt: "Pridaj elementy sociálneho dôkazu - recenzie, počet spokojných zákazníkov, odporúčania.",
        example: "Viac ako 10 000 spokojných zákazníkov už vyskúšalo..."
      },
      {
        id: "scarcity",
        name: "⏰ Nedostatok a urgencia",
        prompt: "Vytvor pocit nedostatku a urgencie. Limitované množstvo, časovo obmedzená ponuka.",
        example: "Zostáva len 5 kusov! Ponuka platí do polnoci!"
      },
      {
        id: "comparison",
        name: "🆚 Porovnanie s konkurenciou",
        prompt: "Zdôrazni, prečo je tento produkt lepší ako konkurencia. Unikátne vlastnosti.",
        example: "Na rozdiel od bežných produktov, náš obsahuje..."
      },
      {
        id: "technical",
        name: "🔬 Technické detaily",
        prompt: "Pridaj technické špecifikácie a detaily pre náročných zákazníkov.",
        example: "Vyrobené z certifikovaných materiálov s 5-ročnou zárukou"
      }
    ];
    setTemplates(defaultTemplates);
  };

  const analyzeKeywordsLocally = (text: string) => {
    const words = text.toLowerCase().split(/\s+/);
    const wordFrequency: Record<string, number> = {};
    
    // Ignorované slová (stopwords) v slovenčine
    const stopwords = ['a', 'aj', 'ako', 'ale', 'alebo', 'ani', 'až', 'bez', 'by', 'či', 'do', 'je', 'k', 'ku', 'keď', 'lebo', 'má', 'mi', 'na', 'nad', 'nie', 'o', 'od', 'po', 'pod', 'pre', 'pri', 's', 'so', 'si', 'sme', 'som', 'ste', 'sú', 'tak', 'táto', 'ten', 'tí', 'tieto', 'to', 'tu', 'už', 'v', 'vo', 'však', 'všetko', 'z', 'za', 'zo', 'že'];
    
    words.forEach(word => {
      if (word.length > 3 && !stopwords.includes(word)) {
        wordFrequency[word] = (wordFrequency[word] || 0) + 1;
      }
    });

    // Top kľúčové slová
    const topKeywords = Object.entries(wordFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word, count]) => ({ word, count }));

    // Vypočítaj SEO skóre
    const totalWords = words.length;
    const uniqueWords = Object.keys(wordFrequency).length;
    const keywordDensity = uniqueWords / totalWords;
    
    // Hodnotenie jednotlivých aspektov
    const titleScore = data.title ? Math.min(100, (data.title.length / 60) * 100) : 0;
    const descScore = data.description ? Math.min(100, (data.description.length / 160) * 100) : 0;
    const keywordsScore = data.keywords ? Math.min(100, (data.keywords.split(",").length / 5) * 100) : 0;
    const contentScore = totalWords > 150 ? 100 : (totalWords / 150) * 100;
    
    const calculatedScore = Math.min(100, Math.round(
      (titleScore * 0.25) + 
      (descScore * 0.25) +
      (keywordsScore * 0.2) +
      (contentScore * 0.3)
    ));

    setSeoScore(calculatedScore);
    setKeywordAnalysis({
      keywords: topKeywords,
      totalWords,
      uniqueWords,
      keywordDensity: Math.round(keywordDensity * 100) / 100,
      seoScore: calculatedScore,
      recommendations: [
        calculatedScore < 50 ? "Pridajte viac relevantných kľúčových slov" : null,
        totalWords < 150 ? "Text je príliš krátky, odporúčame aspoň 150 slov" : null,
        keywordDensity < 0.02 ? "Nízka hustota kľúčových slov" : null,
        !data.title ? "Pridajte SEO titulok" : null,
        !data.description ? "Pridajte meta popis" : null
      ].filter(Boolean)
    });
  };

  // AI optimalizácia s vlastným promptom
  const optimizeWithCustomPrompt = async () => {
    if (!customPrompt && !selectedTemplate) {
      toast({
        title: "⚠️ Zadajte prompt alebo vyberte šablónu",
        variant: "destructive"
      });
      return;
    }

    setIsOptimizing(true);
    try {
      const prompt = selectedTemplate 
        ? templates.find(t => t.id === selectedTemplate)?.prompt || customPrompt
        : customPrompt;

      const response = await apiRequest("POST", "/api/ai/custom-prompt", {
        text: data.description || productDescription || "",
        prompt,
        productName: data.title || productName || ""
      });
      
      const result = await response.json();
      
      onChange({
        ...data,
        description: result.enhancedText
      });

      toast({
        title: "✨ Optimalizované!",
        description: "Text bol upravený podľa vášho zadania"
      });
    } catch (error) {
      toast({
        title: "❌ Chyba",
        description: "Nepodarilo sa optimalizovať text",
        variant: "destructive"
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  // Vygeneruj všetko naraz
  const generateAll = async () => {
    if (!productName && !data.title) {
      toast({
        title: "⚠️ Pridajte názov produktu",
        variant: "destructive"
      });
      return;
    }

    setIsOptimizing(true);
    try {
      // 1. Optimalizuj titulok
      const titleRes = await apiRequest("POST", "/api/ai/seo-optimize", {
        title: data.title || productName || "",
        description: data.description || productDescription || "",
        targetAudience: "slovenský zákazník",
        industry: "móda a oblečenie"
      });
      const titleData = await titleRes.json();

      // 2. Vygeneruj meta tagy
      const metaRes = await apiRequest("POST", "/api/ai/generate-meta-tags", {
        productName: titleData.optimizedTitle || data.title,
        description: titleData.optimizedDescription || data.description,
        keywords: titleData.suggestedKeywords || []
      });
      const metaData = await metaRes.json();

      // 3. Aktualizuj všetko
      onChange({
        ...data,
        title: titleData.optimizedTitle,
        description: titleData.optimizedDescription,
        keywords: titleData.suggestedKeywords?.join(", ") || "",
        tags: titleData.suggestedKeywords || []
      });

      toast({
        title: "🚀 Kompletne optimalizované!",
        description: "SEO je teraz na BRUTÁLNEJ úrovni!"
      });
    } catch (error) {
      toast({
        title: "❌ Chyba generovania",
        description: "Skúste to znova",
        variant: "destructive"
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  // Pridaj tag
  const addTag = () => {
    if (tagInput && !data.tags?.includes(tagInput)) {
      const newTags = [...(data.tags || []), tagInput];
      onChange({ ...data, tags: newTags });
      setTagInput("");
    }
  };

  // Odstráň tag
  const removeTag = (tag: string) => {
    const newTags = (data.tags || []).filter(t => t !== tag);
    onChange({ ...data, tags: newTags });
  };

  // SEO skóre farba
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className={`space-y-6 ${className || ""}`}>
      {/* Hlavná karta */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              🚀 SEO Optimalizátor - BRUTÁLNA ÚROVEŇ!
            </span>
            <div className="flex items-center gap-2">
              <Badge className={getScoreColor(seoScore)}>
                SEO skóre: {seoScore}%
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={generateAll}
                disabled={isOptimizing}
                data-testid="button-generate-all"
              >
                <Wand2 className="w-4 h-4 mr-2" />
                Vygeneruj všetko
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">📝 Základné</TabsTrigger>
              <TabsTrigger value="ai">🤖 AI Nástroje</TabsTrigger>
              <TabsTrigger value="keywords">🔍 Kľúčové slová</TabsTrigger>
              <TabsTrigger value="advanced">⚙️ Pokročilé</TabsTrigger>
            </TabsList>

            {/* Základné SEO */}
            <TabsContent value="basic" className="space-y-4">
              <div>
                <Label htmlFor="seo-title">SEO nadpis (max 60 znakov)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="seo-title"
                    value={data.title || ""}
                    onChange={(e) => onChange({ ...data, title: e.target.value })}
                    placeholder="Zadajte SEO optimalizovaný nadpis"
                    maxLength={60}
                    data-testid="input-seo-title"
                  />
                  <Badge variant="outline">
                    {(data.title || "").length}/60
                  </Badge>
                </div>
              </div>

              <div>
                <Label htmlFor="seo-description">Meta popis (max 160 znakov)</Label>
                <div className="space-y-2">
                  <Textarea
                    id="seo-description"
                    value={data.description || ""}
                    onChange={(e) => onChange({ ...data, description: e.target.value })}
                    placeholder="Pútavý popis pre vyhľadávače s výzvou k akcii"
                    rows={3}
                    maxLength={160}
                    data-testid="textarea-seo-description"
                  />
                  <div className="flex justify-between">
                    <Badge variant="outline">
                      {(data.description || "").length}/160
                    </Badge>
                    {data.description && data.description.length > 140 && (
                      <Badge className="bg-green-600">Optimálna dĺžka ✓</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="seo-keywords">Kľúčové slová (oddelené čiarkou)</Label>
                <Input
                  id="seo-keywords"
                  value={data.keywords || ""}
                  onChange={(e) => onChange({ ...data, keywords: e.target.value })}
                  placeholder="móda, oblečenie, šaty, elegantné, večerné"
                  data-testid="input-seo-keywords"
                />
                {data.keywords && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Počet slov: {data.keywords.split(",").filter(k => k.trim()).length}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="seo-slug">URL slug</Label>
                <Input
                  id="seo-slug"
                  value={data.slug || ""}
                  onChange={(e) => onChange({ 
                    ...data, 
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') 
                  })}
                  placeholder="url-friendly-nazov"
                  data-testid="input-seo-slug"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Krátke, popisné, bez diakritiky a špeciálnych znakov
                </p>
              </div>
            </TabsContent>

            {/* AI nástroje */}
            <TabsContent value="ai" className="space-y-4">
              <div>
                <Label>Vlastný AI prompt pre úpravu</Label>
                <Textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Napr: Prepíš text tak, aby vyvolával emócie a túžbu po produkte. Použi power words."
                  rows={3}
                  data-testid="textarea-custom-prompt"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Prednastavené SEO prompty</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowTemplates(!showTemplates)}
                    data-testid="button-toggle-templates"
                  >
                    {showTemplates ? <ChevronUp /> : <ChevronDown />}
                    {showTemplates ? "Skryť" : "Zobraziť"}
                  </Button>
                </div>

                {showTemplates && (
                  <div className="space-y-2 max-h-60 overflow-y-auto border rounded-lg p-2">
                    {templates.map((template) => (
                      <div
                        key={template.id}
                        className={`p-3 rounded-lg cursor-pointer transition-colors ${
                          selectedTemplate === template.id 
                            ? "bg-primary/10 border-primary" 
                            : "hover:bg-muted"
                        } border`}
                        onClick={() => {
                          setSelectedTemplate(template.id);
                          setCustomPrompt(template.prompt);
                        }}
                        data-testid={`template-${template.id}`}
                      >
                        <div className="font-medium">{template.name}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {template.example}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Button
                type="button"
                onClick={optimizeWithCustomPrompt}
                disabled={isOptimizing || (!customPrompt && !selectedTemplate)}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                data-testid="button-apply-ai"
              >
                {isOptimizing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Optimalizujem...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Aplikuj AI optimalizáciu
                  </>
                )}
              </Button>
            </TabsContent>

            {/* Analýza kľúčových slov */}
            <TabsContent value="keywords" className="space-y-4">
              {keywordAnalysis ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Analýza kľúčových slov</Label>
                    <Badge className={getScoreColor(keywordAnalysis.seoScore)}>
                      SEO skóre: {keywordAnalysis.seoScore}%
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold">{keywordAnalysis.totalWords}</div>
                        <div className="text-sm text-muted-foreground">Celkový počet slov</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold">{keywordAnalysis.uniqueWords}</div>
                        <div className="text-sm text-muted-foreground">Unikátnych slov</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold">{keywordAnalysis.keywordDensity}%</div>
                        <div className="text-sm text-muted-foreground">Hustota kľúčových slov</div>
                      </CardContent>
                    </Card>
                  </div>

                  {keywordAnalysis.keywords && keywordAnalysis.keywords.length > 0 && (
                    <div>
                      <Label className="mb-2">Top kľúčové slová</Label>
                      <div className="flex flex-wrap gap-2">
                        {keywordAnalysis.keywords.map((kw: any) => (
                          <Badge key={kw.word} variant="secondary">
                            {kw.word} ({kw.count}x)
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {keywordAnalysis.recommendations && keywordAnalysis.recommendations.length > 0 && (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <strong>Odporúčania:</strong>
                        <ul className="mt-2 space-y-1">
                          {keywordAnalysis.recommendations.map((rec: string, idx: number) => (
                            <li key={idx}>• {rec}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ) : (
                <Alert>
                  <AlertDescription>
                    Pridajte text pre analýzu kľúčových slov
                  </AlertDescription>
                </Alert>
              )}
            </TabsContent>

            {/* Pokročilé nastavenia */}
            <TabsContent value="advanced" className="space-y-4">
              {/* Tagy */}
              <div>
                <Label>Tagy produktu</Label>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Pridať tag"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    data-testid="input-add-tag"
                  />
                  <Button
                    type="button"
                    onClick={addTag}
                    size="sm"
                    data-testid="button-add-tag"
                  >
                    <Tag className="w-4 h-4 mr-1" />
                    Pridať
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {data.tags?.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => removeTag(tag)}
                      data-testid={`tag-${tag}`}
                    >
                      {tag} ×
                    </Badge>
                  ))}
                </div>
              </div>

              {/* URL Redirect */}
              <div>
                <Label htmlFor="redirect-url">
                  <Link2 className="w-4 h-4 inline mr-1" />
                  URL presmerovanie (301 redirect)
                </Label>
                <Input
                  id="redirect-url"
                  value={data.redirectUrl || ""}
                  onChange={(e) => onChange({ ...data, redirectUrl: e.target.value })}
                  placeholder="https://example.com/novy-produkt"
                  type="url"
                  data-testid="input-redirect-url"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Ak produkt presunujete, zadajte novú URL pre zachovanie SEO
                </p>
              </div>

              {/* SEO Progress */}
              <div>
                <Label>Celkový SEO progres</Label>
                <Progress value={seoScore} className="mt-2" />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Slabé</span>
                  <span>Dobré</span>
                  <span>Vynikajúce</span>
                </div>
              </div>

              {/* Náhľad vo vyhľadávačoch */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Náhľad vo vyhľadávačoch</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-3 bg-white dark:bg-gray-900">
                    <div className="text-blue-600 hover:underline text-lg cursor-pointer" data-testid="preview-title">
                      {data.title || productName || 'Názov produktu'}
                    </div>
                    <div className="text-green-700 text-sm mt-1" data-testid="preview-url">
                      https://nexus.live/{data.slug || 'produkt'}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 text-sm mt-2" data-testid="preview-description">
                      {data.description || productDescription || 'Popis produktu...'}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* SEO tipy */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            💡 SEO tipy pre lepšie umiestnenie
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <Zap className="w-4 h-4 text-yellow-500 mt-0.5" />
              <span>
                <strong>Power words:</strong> Používajte slová ako "exkluzívny", "limitovaný", "prémiový", "zľava"
              </span>
            </li>
            <li className="flex items-start gap-2">
              <MessageCircle className="w-4 h-4 text-blue-500 mt-0.5" />
              <span>
                <strong>Výzvy k akcii:</strong> "Kúpte teraz", "Objednajte ešte dnes", "Posledné kusy"
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Target className="w-4 h-4 text-green-500 mt-0.5" />
              <span>
                <strong>Lokálne SEO:</strong> Pridajte "Slovensko", "SK", názvy miest pre lokálne vyhľadávanie
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Hash className="w-4 h-4 text-purple-500 mt-0.5" />
              <span>
                <strong>LSI kľúčové slová:</strong> Používajte synonymá a súvisiace výrazy
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Brain className="w-4 h-4 text-indigo-500 mt-0.5" />
              <span>
                <strong>AI optimalizácia:</strong> Využite AI na generovanie pútavých popisov a titulov
              </span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}