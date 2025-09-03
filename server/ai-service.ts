import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is required");
}

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export interface ProductDescriptionRequest {
  originalText: string;
  productName: string;
  productPrice?: string;
  style: string;
  stylePrompt: string;
  language?: string;
}

export interface ProductDescriptionResponse {
  enhancedText: string;
  style: string;
  confidence: number;
}

export interface SEOOptimizationRequest {
  title: string;
  description: string;
  keywords?: string[];
  targetAudience: string;
  industry: string;
}

export interface SEOOptimizationResponse {
  optimizedTitle: string;
  optimizedDescription: string;
  suggestedKeywords: string[];
  metaTags: string;
  confidence: number;
}

export interface CopywritingRequest {
  type: 'email_campaign' | 'social_media' | 'product_review' | 'category_description' | 'meta_description' | 'alt_text';
  content: string;
  context: string;
  tone: 'professional' | 'casual' | 'enthusiastic' | 'luxury' | 'trendy';
  targetKeywords?: string[];
}

export interface CopywritingResponse {
  optimizedContent: string;
  suggestions: string[];
  tone: string;
  confidence: number;
}

export class AIEcommerceService {
  
  async enhanceProductDescription(request: ProductDescriptionRequest): Promise<ProductDescriptionResponse> {
    const { originalText, productName, productPrice, style, stylePrompt, language = "slovak" } = request;
    
    // Construct the AI prompt in Slovak
    const systemPrompt = `Si experemný copywriter a marketingový špecialista pre slovenský trh. 
Tvoja úloha je vylepšiť popisy produktov pre e-commerce platformu NEXUS, ktorá sa zameriava na live commerce.

DÔLEŽITÉ PRAVIDLÁ:
- Píš výlučne v slovenskom jazyku
- Používaj prirodzené slovenské výrazy a slovosled
- Zamerај sa na slovenský/český trh a kultúru
- Popis musí byť pútavý a predajný
- Musí obsahovať jasné výhody pre zákazníka
- Optimalizuj pre slovenské vyhľadávanie
- Dodržuj SEO princípy pre slovenčinu
- Maximálna dĺžka: 500 slov
- Minimálna dĺžka: 150 slov

ŠTÝL PÍSANIA: ${stylePrompt}

KONTEXT PRODUKTU:
- Názov produktu: ${productName}
- Pôvodný popis: ${originalText}
${productPrice ? `- Cena: ${productPrice}€` : ""}

ÚLOHA: Prepíš a vylepši pôvodný popis produktu podľa daného štýlu. Popis musí byť:
1. Prirodzene slovenský (bez prekladačských konštrukcií)
2. Pútavý a predajný 
3. Optimalizovaný pre live commerce
4. S jasnými výhodami pre zákazníka
5. SEO friendly pre slovenčinu`;

    const userPrompt = `Vylepši tento popis produktu:

PRODUKT: ${productName}
PÔVODNÝ POPIS: ${originalText}
CENA: ${productPrice || "neuvedená"}€

Vytvor nový, vylepšený popis v ${style} štýle, ktorý bude perfektný pre slovenských zákazníkov.`;

    try {
      const completion = await openai.chat.completions.create({
        // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: systemPrompt + "\n\nOdpovedaj vo formáte JSON: {\"description\": \"váš vylepšený popis\"}"
          },
          {
            role: "user", 
            content: userPrompt
          }
        ],
        max_tokens: 1000,
        temperature: 0.7,
        response_format: { type: "json_object" }
      });

      let enhancedText = completion.choices[0].message.content || "";
      
      // Try to parse JSON response
      try {
        const jsonResponse = JSON.parse(enhancedText);
        enhancedText = jsonResponse.description || jsonResponse.enhancedText || jsonResponse.text || enhancedText;
      } catch {
        // If not JSON, use as plain text
        enhancedText = enhancedText.trim();
      }

      // Calculate confidence based on content quality
      const confidence = this.calculateConfidence(enhancedText, originalText);

      return {
        enhancedText: enhancedText,
        style: style,
        confidence: confidence
      };

    } catch (error) {
      console.error("OpenAI API error:", error);
      
      // Fallback enhancement using basic text processing
      const fallbackText = this.generateFallbackDescription(originalText, productName, style);
      
      return {
        enhancedText: fallbackText,
        style: style,
        confidence: 0.3 // Low confidence for fallback
      };
    }
  }

  // 🚀 SEO Optimization Agent
  async optimizeSEO(request: SEOOptimizationRequest): Promise<SEOOptimizationResponse> {
    const { title, description, targetAudience, industry, keywords = [] } = request;
    
    const systemPrompt = `Si expertný SEO špecialista pre slovenský trh a Google vyhľadávanie.
Tvoja úloha je optimalizovať SEO obsah pre maximálnu viditeľnosť na Slovensku.

DÔLEŽITÉ PRAVIDLÁ:
- Optimalizuj pre slovenské Google vyhľadávanie
- Používaj prirodzené slovenské kľúčové slová
- Dodržuj optimálne dĺžky (title 50-60 znakov, description 150-160 znakov)
- Zameraj sa na slovenský/český trh
- Používaj lokálne relevantné termíny
- Meta description musí byť pútavý a obsahovať call-to-action

CIEĽOVÁ SKUPINA: ${targetAudience}
ODVETVIE: ${industry}
KĽÚČOVÉ SLOVÁ: ${keywords.join(', ')}`;

    const userPrompt = `Optimalizuj SEO pre:
TITUL: ${title}
POPIS: ${description}

Vytvor optimalizovaný SEO obsah vo formáte JSON.`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          { role: "system", content: systemPrompt + "\n\nOdpovedaj vo formáte JSON: {\"title\": \"optimalizovaný titul\", \"description\": \"optimalizovaný popis\", \"keywords\": [\"kw1\", \"kw2\"], \"metaTags\": \"HTML meta tagy\"}" },
          { role: "user", content: userPrompt }
        ],
        max_tokens: 800,
        temperature: 0.3,
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(completion.choices[0].message.content || '{}');
      
      return {
        optimizedTitle: result.title || title,
        optimizedDescription: result.description || description,
        suggestedKeywords: result.keywords || keywords,
        metaTags: result.metaTags || '',
        confidence: 0.85
      };
    } catch (error) {
      console.error("SEO optimization error:", error);
      return {
        optimizedTitle: title,
        optimizedDescription: description,
        suggestedKeywords: keywords,
        metaTags: '',
        confidence: 0.3
      };
    }
  }

  // ✍️ Advanced Copywriting Agent
  async generateCopywriting(request: CopywritingRequest): Promise<CopywritingResponse> {
    const { type, content, context, tone, targetKeywords = [] } = request;
    
    const typePrompts = {
      email_campaign: 'e-mailové kampane s vysokou konverziou',
      social_media: 'social media posty pre Facebook, Instagram a TikTok',
      product_review: 'autentické produktové recenzie',
      category_description: 'pútavé popisy kategórií produktov',
      meta_description: 'optimalizované meta popisy pre SEO',
      alt_text: 'popisné alt texty pre obrázky'
    };

    const tonePrompts = {
      professional: 'profesionálny a dôveryhodný',
      casual: 'priateľský a uvoľnený',
      enthusiastic: 'nadšený a energický',
      luxury: 'luxusný a exkluzívny',
      trendy: 'trendy a mladistvý'
    };

    const systemPrompt = `Si experemný copywriter pre slovenský e-commerce trh.
Špecializuješ sa na ${typePrompts[type]} v ${tonePrompts[tone]} tóne.

TVOJA ÚLOHA:
- Vytvor perfektný ${type} obsah v slovenčine
- Používaj ${tonePrompts[tone]} štýl písania
- Zameraj sa na konverziu a predaj
- Optimalizuj pre kľúčové slová: ${targetKeywords.join(', ')}
- Obsah musí byť relevantný pre slovenský trh

KONTEXT: ${context}`;

    const userPrompt = `Prepracuj tento obsah:
${content}

Vytvor optimalizovanú verziu pre ${type} v ${tone} tóne.`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          { role: "system", content: systemPrompt + "\n\nOdpovedaj vo formáte JSON: {\"content\": \"optimalizovaný obsah\", \"suggestions\": [\"tip1\", \"tip2\"]}" },
          { role: "user", content: userPrompt }
        ],
        max_tokens: 1200,
        temperature: 0.7,
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(completion.choices[0].message.content || '{}');
      
      return {
        optimizedContent: result.content || content,
        suggestions: result.suggestions || [],
        tone: tone,
        confidence: 0.88
      };
    } catch (error) {
      console.error("Copywriting error:", error);
      return {
        optimizedContent: content,
        suggestions: ['Skús pridať viac emócií', 'Zdôrazni výhody pre zákazníka'],
        tone: tone,
        confidence: 0.3
      };
    }
  }

  // 🎯 Smart Product Categorization
  async suggestProductCategory(productName: string, description: string): Promise<{category: string, confidence: number, alternatives: string[]}> {
    const systemPrompt = `Si expert na kategorizáciu produktov pre slovenský e-commerce.
Na základe názvu a popisu produktu navrhni najvhodnejšiu kategóriu.

KATEGÓRIE:
- Dámska móda
- Pánska móda
- Detská móda
- Obuv
- Doplnky
- Kozmetika
- Elektronika
- Dom a záhrada
- Šport
- Zdravie
- Hračky
- Autá a motocykle`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          { role: "system", content: systemPrompt + "\n\nOdpovedaj vo formáte JSON: {\"category\": \"hlavná kategória\", \"alternatives\": [\"alt1\", \"alt2\"]}" },
          { role: "user", content: `PRODUKT: ${productName}\nPOPIS: ${description}` }
        ],
        max_tokens: 300,
        temperature: 0.2,
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(completion.choices[0].message.content || '{}');
      
      return {
        category: result.category || 'Ostatné',
        confidence: 0.82,
        alternatives: result.alternatives || []
      };
    } catch (error) {
      return {
        category: 'Ostatné',
        confidence: 0.3,
        alternatives: []
      };
    }
  }

  // 💰 Price Optimization Agent
  async suggestOptimalPrice(productName: string, description: string, currentPrice?: number): Promise<{suggestedPrice: number, reasoning: string, confidence: number}> {
    const systemPrompt = `Si expert na cenovú optimalizáciu pre slovenský e-commerce trh.
Na základe produktu a aktuálnej ceny navrhni optimálnu cenu.

ZOHĽADNI:
- Slovenský trh a kúpyschopnosť
- Konkurenčné ceny
- Hodnotu produktu
- Psychologické ceny (99, 95, 90)
- Seasonal trendy`;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          { role: "system", content: systemPrompt + "\n\nOdpovedaj vo formáte JSON: {\"price\": číslo, \"reasoning\": \"zdôvodnenie\"}" },
          { role: "user", content: `PRODUKT: ${productName}\nPOPIS: ${description}\nAKTUÁLNA CENA: ${currentPrice || 'neurčená'}€` }
        ],
        max_tokens: 400,
        temperature: 0.3,
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(completion.choices[0].message.content || '{}');
      
      return {
        suggestedPrice: result.price || currentPrice || 0,
        reasoning: result.reasoning || 'Optimalizácia na základe trhu',
        confidence: 0.75
      };
    } catch (error) {
      return {
        suggestedPrice: currentPrice || 0,
        reasoning: 'Chyba pri analýze',
        confidence: 0.3
      };
    }
  }

  private calculateConfidence(enhancedText: string, originalText: string): number {
    let score = 0.5; // Base confidence
    
    // Check text length (good descriptions are usually longer)
    if (enhancedText.length > originalText.length * 1.5) score += 0.2;
    if (enhancedText.length > 200) score += 0.1;
    
    // Check for marketing keywords in Slovak
    const marketingKeywords = [
      'výhoda', 'kvalita', 'exkluzívny', 'jedinečný', 'perfektný',
      'najlepší', 'zľava', 'akcia', 'limitovaný', 'prémiový',
      'stylový', 'moderný', 'trendy', 'praktický', 'pohodlný'
    ];
    
    const foundKeywords = marketingKeywords.filter(keyword => 
      enhancedText.toLowerCase().includes(keyword)
    ).length;
    
    score += Math.min(foundKeywords * 0.05, 0.3);
    
    return Math.min(score, 1.0);
  }

  private generateFallbackDescription(originalText: string, productName: string, style: string): string {
    // Simple fallback enhancement
    const fallbackPrefixes = {
      professional: `Profesionálny ${productName} predstavuje`,
      emotional: `Objavte kúzlo ${productName}, ktorý`,
      trendy: `Trendy ${productName} je`,
      social: `🔥 ${productName} - musíte to mať!`
    };
    
    const prefix = fallbackPrefixes[style as keyof typeof fallbackPrefixes] || `${productName}`;
    
    return `${prefix} ${originalText}

✨ Hlavné výhody:
• Vysoká kvalita a spoľahlivosť
• Moderný dizajn a praktické riešenie  
• Ideálne pre každodenné používanie
• Skvelý pomer cena/výkon

🚀 Objednajte si ho ešte dnes a presvedčte sa o jeho kvalitách!`;
  }
}

export const aiEcommerceService = new AIEcommerceService();

// Backward compatibility
export const aiProductService = aiEcommerceService;