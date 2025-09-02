import { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Search,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Eye,
  Hash,
  FileText,
  BarChart3,
  Lightbulb,
  Star,
  Globe,
  BookOpen
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SEOData {
  title: string;
  description: string;
  keywords: string[];
  slug: string;
  focusKeyword: string;
  content: string;
  altTexts: string[];
}

interface SEOScore {
  overall: number;
  titleScore: number;
  descriptionScore: number;
  keywordScore: number;
  contentScore: number;
  readabilityScore: number;
}

interface SEOOptimizerProps {
  data: Partial<SEOData>;
  onChange: (data: Partial<SEOData>) => void;
  className?: string;
}

export function SEOOptimizer({ data, onChange, className }: SEOOptimizerProps) {
  const [seoScore, setSeoScore] = useState<SEOScore>({
    overall: 0,
    titleScore: 0,
    descriptionScore: 0,
    keywordScore: 0,
    contentScore: 0,
    readabilityScore: 0
  });

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [keywordDensity, setKeywordDensity] = useState<{ keyword: string; density: number; count: number }[]>([]);

  // 🎯 Analýza SEO skóre
  const analyzeSEO = useCallback(() => {
    const title = data.title || '';
    const description = data.description || '';
    const content = data.content || '';
    const focusKeyword = data.focusKeyword || '';
    const keywords = data.keywords || [];

    // Analýza titulku (35-60 znakov je ideálne)
    const titleScore = (() => {
      if (!title) return 0;
      const length = title.length;
      if (length >= 35 && length <= 60) return 100;
      if (length >= 25 && length <= 70) return 80;
      if (length >= 15 && length <= 80) return 60;
      return 30;
    })();

    // Analýza popisu (140-160 znakov je ideálne)
    const descriptionScore = (() => {
      if (!description) return 0;
      const length = description.length;
      if (length >= 140 && length <= 160) return 100;
      if (length >= 120 && length <= 170) return 80;
      if (length >= 100 && length <= 180) return 60;
      return 30;
    })();

    // Analýza kľúčových slov
    const keywordScore = (() => {
      let score = 0;
      if (!focusKeyword) return 0;
      
      // Kľúčové slovo v titulku
      if (title.toLowerCase().includes(focusKeyword.toLowerCase())) score += 30;
      
      // Kľúčové slovo v popise
      if (description.toLowerCase().includes(focusKeyword.toLowerCase())) score += 25;
      
      // Kľúčové slovo v obsahu
      if (content.toLowerCase().includes(focusKeyword.toLowerCase())) score += 25;
      
      // Počet kľúčových slov (3-5 je ideálne)
      if (keywords.length >= 3 && keywords.length <= 5) score += 20;
      
      return score;
    })();

    // Analýza obsahu
    const contentScore = (() => {
      if (!content) return 0;
      const wordCount = content.split(/\s+/).length;
      if (wordCount >= 300) return 100;
      if (wordCount >= 150) return 80;
      if (wordCount >= 100) return 60;
      return 30;
    })();

    // Analýza čitateľnosti
    const readabilityScore = (() => {
      if (!content) return 0;
      const sentences = content.split(/[.!?]+/).length;
      const words = content.split(/\s+/).length;
      const avgWordsPerSentence = words / sentences;
      
      if (avgWordsPerSentence <= 15) return 100;
      if (avgWordsPerSentence <= 20) return 80;
      if (avgWordsPerSentence <= 25) return 60;
      return 40;
    })();

    const overall = Math.round((titleScore + descriptionScore + keywordScore + contentScore + readabilityScore) / 5);

    setSeoScore({
      overall,
      titleScore,
      descriptionScore,
      keywordScore,
      contentScore,
      readabilityScore
    });

    // Generovanie návrhov
    const newSuggestions: string[] = [];
    
    if (titleScore < 80) {
      if (!title) {
        newSuggestions.push('📝 Pridajte titulok (35-60 znakov je ideálne)');
      } else if (title.length < 35) {
        newSuggestions.push(`📏 Titulok je príliš krátky (${title.length}/35 znakov)`);
      } else if (title.length > 60) {
        newSuggestions.push(`📏 Titulok je príliš dlhý (${title.length}/60 znakov)`);
      }
    }

    if (descriptionScore < 80) {
      if (!description) {
        newSuggestions.push('📄 Pridajte popis (140-160 znakov je ideálne)');
      } else if (description.length < 140) {
        newSuggestions.push(`📏 Popis je príliš krátky (${description.length}/140 znakov)`);
      } else if (description.length > 160) {
        newSuggestions.push(`📏 Popis je príliš dlhý (${description.length}/160 znakov)`);
      }
    }

    if (keywordScore < 80) {
      if (!focusKeyword) {
        newSuggestions.push('🎯 Zadajte hlavné kľúčové slovo');
      } else {
        if (!title.toLowerCase().includes(focusKeyword.toLowerCase())) {
          newSuggestions.push('🎯 Pridajte hlavné kľúčové slovo do titulku');
        }
        if (!description.toLowerCase().includes(focusKeyword.toLowerCase())) {
          newSuggestions.push('🎯 Pridajte hlavné kľúčové slovo do popisu');
        }
      }
    }

    if (contentScore < 80) {
      const wordCount = content.split(/\s+/).length;
      newSuggestions.push(`📚 Rozšírte obsah (aktuálne ${wordCount} slov, odporúčané min. 300)`);
    }

    setSuggestions(newSuggestions);

    // Analýza hustoty kľúčových slov
    if (content && keywords.length > 0) {
      const wordCount = content.split(/\s+/).length;
      const densities = keywords.map(keyword => {
        const regex = new RegExp(keyword, 'gi');
        const matches = content.match(regex) || [];
        return {
          keyword,
          count: matches.length,
          density: (matches.length / wordCount) * 100
        };
      });
      setKeywordDensity(densities);
    }

  }, [data]);

  useEffect(() => {
    analyzeSEO();
  }, [analyzeSEO]);

  // 🔧 Helper funkcie
  const updateField = (field: keyof SEOData, value: any) => {
    onChange({ ...data, [field]: value });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { variant: 'default', label: 'Výborné' } as const;
    if (score >= 60) return { variant: 'secondary', label: 'Dobré' } as const;
    return { variant: 'destructive', label: 'Slabé' } as const;
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* SEO Score Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            SEO Skóre: {seoScore.overall}/100
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span>Celkové hodnotenie</span>
                <Badge {...getScoreBadge(seoScore.overall)}>
                  {seoScore.overall}/100
                </Badge>
              </div>
              <Progress value={seoScore.overall} className="h-3" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="flex justify-between">
                  <span>Titulok</span>
                  <span className={getScoreColor(seoScore.titleScore)}>
                    {seoScore.titleScore}/100
                  </span>
                </div>
                <Progress value={seoScore.titleScore} className="h-2 mt-1" />
              </div>
              
              <div>
                <div className="flex justify-between">
                  <span>Popis</span>
                  <span className={getScoreColor(seoScore.descriptionScore)}>
                    {seoScore.descriptionScore}/100
                  </span>
                </div>
                <Progress value={seoScore.descriptionScore} className="h-2 mt-1" />
              </div>
              
              <div>
                <div className="flex justify-between">
                  <span>Kľúčové slová</span>
                  <span className={getScoreColor(seoScore.keywordScore)}>
                    {seoScore.keywordScore}/100
                  </span>
                </div>
                <Progress value={seoScore.keywordScore} className="h-2 mt-1" />
              </div>
              
              <div>
                <div className="flex justify-between">
                  <span>Obsah</span>
                  <span className={getScoreColor(seoScore.contentScore)}>
                    {seoScore.contentScore}/100
                  </span>
                </div>
                <Progress value={seoScore.contentScore} className="h-2 mt-1" />
              </div>
              
              <div>
                <div className="flex justify-between">
                  <span>Čitateľnosť</span>
                  <span className={getScoreColor(seoScore.readabilityScore)}>
                    {seoScore.readabilityScore}/100
                  </span>
                </div>
                <Progress value={seoScore.readabilityScore} className="h-2 mt-1" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="basic">🎯 Základné</TabsTrigger>
          <TabsTrigger value="keywords">🔍 Kľúčové slová</TabsTrigger>
          <TabsTrigger value="suggestions">💡 Návrhy</TabsTrigger>
          <TabsTrigger value="preview">👁️ Náhľad</TabsTrigger>
        </TabsList>

        {/* Basic SEO Tab */}
        <TabsContent value="basic" className="space-y-4">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="seo-title">
                  Titulok stránky (Title Tag) 
                  <span className="text-sm text-gray-500 ml-2">
                    {(data.title || '').length}/60 znakov
                  </span>
                </Label>
                <Input
                  id="seo-title"
                  value={data.title || ''}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Napíšte pútavý titulok (35-60 znakov)"
                  maxLength={60}
                  data-testid="input-seo-title"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Ideálne: 35-60 znakov, obsahuje hlavné kľúčové slovo
                </p>
              </div>

              <div>
                <Label htmlFor="seo-description">
                  Meta popis 
                  <span className="text-sm text-gray-500 ml-2">
                    {(data.description || '').length}/160 znakov
                  </span>
                </Label>
                <Textarea
                  id="seo-description"
                  value={data.description || ''}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Napíšte presný popis obsahu (140-160 znakov)"
                  maxLength={160}
                  rows={3}
                  data-testid="textarea-seo-description"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Ideálne: 140-160 znakov, zhrnutie obsahu s hlavným kľúčovým slovom
                </p>
              </div>

              <div>
                <Label htmlFor="seo-slug">URL slug</Label>
                <Input
                  id="seo-slug"
                  value={data.slug || ''}
                  onChange={(e) => updateField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  placeholder="url-friendly-nazov"
                  data-testid="input-seo-slug"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Krátke, popisné, bez diakritiky a špeciálnych znakov
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Keywords Tab */}
        <TabsContent value="keywords" className="space-y-4">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="focus-keyword">Hlavné kľúčové slovo</Label>
                <Input
                  id="focus-keyword"
                  value={data.focusKeyword || ''}
                  onChange={(e) => updateField('focusKeyword', e.target.value)}
                  placeholder="hlavné kľúčové slovo"
                  data-testid="input-focus-keyword"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Jedno hlavné kľúčové slovo, na ktoré optimalizujete obsah
                </p>
              </div>

              <div>
                <Label htmlFor="keywords">Kľúčové slová (oddelené čiarkou)</Label>
                <Input
                  id="keywords"
                  value={(data.keywords || []).join(', ')}
                  onChange={(e) => updateField('keywords', e.target.value.split(',').map(k => k.trim()))}
                  placeholder="kľúčové slovo 1, kľúčové slovo 2, kľúčové slovo 3"
                  data-testid="input-keywords"
                />
                <p className="text-xs text-gray-600 mt-1">
                  3-5 súvisiacich kľúčových slov
                </p>
              </div>

              {/* Keyword Density */}
              {keywordDensity.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Hustota kľúčových slov</h4>
                  <div className="space-y-2">
                    {keywordDensity.map((item, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                        <span className="font-medium">{item.keyword}</span>
                        <div className="text-sm text-gray-600">
                          {item.count}× ({item.density.toFixed(1)}%)
                          <Badge variant={
                            item.density >= 0.5 && item.density <= 2.5 ? 'default' :
                            item.density > 2.5 ? 'destructive' : 'secondary'
                          } className="ml-2">
                            {item.density >= 0.5 && item.density <= 2.5 ? 'Ideálne' :
                             item.density > 2.5 ? 'Príliš veľa' : 'Málo'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Suggestions Tab */}
        <TabsContent value="suggestions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5" />
                SEO Odporúčania
              </CardTitle>
            </CardHeader>
            <CardContent>
              {suggestions.length === 0 ? (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    🎉 Výborná práca! Váš obsah je SEO optimalizovaný.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-3">
                  {suggestions.map((suggestion, index) => (
                    <Alert key={index}>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>{suggestion}</AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preview Tab */}
        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Náhľad vo vyhľadávačoch
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-900">
                <div className="text-blue-600 hover:underline text-lg cursor-pointer" data-testid="preview-title">
                  {data.title || 'Názov produktu - NEXUS Live Commerce'}
                </div>
                <div className="text-green-600 text-sm mt-1" data-testid="preview-url">
                  https://nexus.live/products/{data.slug || 'nazov-produktu'}
                </div>
                <div className="text-gray-600 dark:text-gray-400 text-sm mt-2 leading-relaxed" data-testid="preview-description">
                  {data.description || 'Popis produktu sa zobrazí tu. Napíšte pútavý popis, ktorý priláka zákazníkov a obsahuje kľúčové slová.'}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}