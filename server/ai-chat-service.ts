import { DatabaseStorage } from "./database-storage";
import type { 
  AiChatTemplate, 
  InsertAiChatTemplate, 
  AiChatSession, 
  InsertAiChatSession,
  Customer 
} from "@shared/ai-extensions";

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export class AiChatService {
  constructor(
    private storage: DatabaseStorage,
    private openaiApiKey?: string
  ) {}

  // 🤖 AUTOMATIC RESPONSE GENERATION
  async generateResponse(
    customerMessage: string, 
    customerId: string, 
    tenantId: string
  ): Promise<{ response: string; confidence: number; templateUsed?: string }> {
    
    // 1. Find matching templates by keywords
    const templates = await this.storage.getAiChatTemplates(tenantId);
    const matchedTemplate = this.findBestTemplate(customerMessage, templates);
    
    if (matchedTemplate && this.shouldUseTemplate(customerMessage, matchedTemplate)) {
      // Use template response
      await this.incrementTemplateUsage(matchedTemplate.id);
      return {
        response: this.personalizeResponse(matchedTemplate.response, customerId),
        confidence: 0.9,
        templateUsed: matchedTemplate.name
      };
    }

    // 2. Generate AI response if no template matches
    if (this.openaiApiKey) {
      const aiResponse = await this.generateAiResponse(customerMessage, tenantId);
      return {
        response: aiResponse.response,
        confidence: aiResponse.confidence
      };
    }

    // 3. Fallback response
    return {
      response: "Ďakujeme za vašu správu! Náš tím vám čoskoro odpovie. 📞",
      confidence: 0.3
    };
  }

  // 🎯 SMART TEMPLATE MATCHING
  private findBestTemplate(message: string, templates: AiChatTemplate[]): AiChatTemplate | null {
    let bestMatch: AiChatTemplate | null = null;
    let bestScore = 0;

    const messageLower = message.toLowerCase();

    for (const template of templates.filter(t => t.isActive)) {
      let score = 0;
      const keywords = template.keywords || [];

      for (const keyword of keywords) {
        if (messageLower.includes(keyword.toLowerCase())) {
          score += 1;
        }
      }

      // Normalize by keyword count
      const normalizedScore = keywords.length > 0 ? score / keywords.length : 0;

      if (normalizedScore > bestScore && normalizedScore > 0.3) {
        bestScore = normalizedScore;
        bestMatch = template;
      }
    }

    return bestMatch;
  }

  private shouldUseTemplate(message: string, template: AiChatTemplate): boolean {
    // Use template if at least 30% of keywords match
    const keywords = template.keywords || [];
    const messageLower = message.toLowerCase();
    let matches = 0;

    for (const keyword of keywords) {
      if (messageLower.includes(keyword.toLowerCase())) {
        matches++;
      }
    }

    return keywords.length > 0 && (matches / keywords.length) >= 0.3;
  }

  // 🚀 AI RESPONSE GENERATION
  private async generateAiResponse(
    message: string, 
    tenantId: string
  ): Promise<{ response: string; confidence: number }> {
    try {
      const prompt = this.buildPrompt(message, tenantId);
      
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.openaiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: "Si zákaznícky asistent pre slovenský e-commerce. Odpovedaj vždy v slovenčine, buď priateľský a profesionálny."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 150,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json() as OpenAIResponse;
      const aiResponse = data.choices[0]?.message?.content || "";

      return {
        response: aiResponse,
        confidence: 0.8
      };
    } catch (error) {
      console.error("AI Response generation failed:", error);
      return {
        response: "Prepáčte, momentálne nemôžem spracovať vašu požiadavku. Skúste to prosím znova. 🤖",
        confidence: 0.2
      };
    }
  }

  private buildPrompt(customerMessage: string, tenantId: string): string {
    return `
Zákazník píše: "${customerMessage}"

Odpoveď ako profesionálny zákaznícky asistent slovenského e-shopu:
- Buď priateľský ale stručný
- Poskytni konkrétnu pomoc
- Ak nevieš odpoveď, ponúkni kontakt na človeka
- Používaj slovenčinu a emojis
- Max 2-3 vety
`;
  }

  // 💫 RESPONSE PERSONALIZATION
  private personalizeResponse(template: string, customerId: string): string {
    // Add personalization logic here
    // Could fetch customer name, order history, etc.
    return template.replace("{customerName}", "zákazník");
  }

  // 📊 ANALYTICS & TRACKING
  private async incrementTemplateUsage(templateId: string): Promise<void> {
    // This would update the template usage count
    console.log(`Template ${templateId} used`);
  }

  // 🎯 SESSION MANAGEMENT
  async startChatSession(customerId: string, tenantId: string): Promise<string> {
    const session: InsertAiChatSession = {
      customerId,
      tenantId,
      status: "active",
      language: "sk",
      messageCount: 0,
    };

    const createdSession = await this.storage.createAiChatSession(session);
    return createdSession.id;
  }

  async updateSessionConfidence(sessionId: string, confidence: number): Promise<void> {
    await this.storage.updateAiChatSession(sessionId, { confidence });
  }

  async closeSession(sessionId: string, rating?: number): Promise<void> {
    await this.storage.updateAiChatSession(sessionId, {
      status: "resolved",
      satisfactionRating: rating,
      resolvedAt: new Date()
    });
  }

  // 📈 ANALYTICS
  async getChatAnalytics(tenantId: string) {
    return {
      totalSessions: await this.storage.countChatSessions(tenantId),
      avgConfidence: await this.storage.getAvgChatConfidence(tenantId),
      topTemplates: await this.storage.getTopUsedTemplates(tenantId),
      satisfactionRate: await this.storage.getChatSatisfactionRate(tenantId)
    };
  }
}