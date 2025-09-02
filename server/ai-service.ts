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

export class AIProductService {
  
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

export const aiProductService = new AIProductService();