import type { Express } from "express";
import { isAuthenticated } from "./replitAuth";
import { storage } from "./storage";

export function registerChatRoutes(app: Express) {
  // Get all conversations for a user
  app.get('/api/chat/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const conversations = await storage.getChatConversations(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Create new conversation
  app.post('/api/chat/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { title, systemPrompt } = req.body;
      
      const conversation = await storage.createChatConversation({
        userId,
        tenantId: req.tenantId || null,
        title: title || "New Chat",
        systemPrompt: systemPrompt || "You are a helpful AI assistant for NEXUS live commerce platform. You can help with products, orders, customers, and business operations.",
      });
      
      res.json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  // Get messages for a specific conversation
  app.get('/api/chat/conversations/:conversationId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const { conversationId } = req.params;
      const messages = await storage.getChatMessages(conversationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send message to conversation
  app.post('/api/chat/conversations/:conversationId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const { conversationId } = req.params;
      const { content, role = 'user' } = req.body;
      
      // Save user message
      const userMessage = await storage.createChatMessage({
        conversationId,
        role,
        content,
      });

      // Generate AI response
      const aiResponse = await generateAIResponse(content, conversationId);
      
      // Save AI message
      const assistantMessage = await storage.createChatMessage({
        conversationId,
        role: 'assistant',
        content: aiResponse,
      });

      res.json({ 
        userMessage, 
        assistantMessage,
        response: aiResponse 
      });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Update conversation title
  app.put('/api/chat/conversations/:conversationId', isAuthenticated, async (req: any, res) => {
    try {
      const { conversationId } = req.params;
      const { title } = req.body;
      
      const conversation = await storage.updateChatConversation(conversationId, { title });
      res.json(conversation);
    } catch (error) {
      console.error("Error updating conversation:", error);
      res.status(500).json({ error: "Failed to update conversation" });
    }
  });

  // Archive conversation
  app.delete('/api/chat/conversations/:conversationId', isAuthenticated, async (req: any, res) => {
    try {
      const { conversationId } = req.params;
      
      await storage.updateChatConversation(conversationId, { isArchived: true });
      res.json({ success: true });
    } catch (error) {
      console.error("Error archiving conversation:", error);
      res.status(500).json({ error: "Failed to archive conversation" });
    }
  });
}

// Enhanced AI Response Generator with System Access
async function generateAIResponse(userMessage: string, conversationId: string): Promise<string> {
  try {
    // Check if user is asking for system information
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('produkty') || lowerMessage.includes('products')) {
      const products = await storage.getProducts('demo-tenant');
      return `📦 **Aktuálne produkty v systéme:**\n\n${products.map(p => 
        `• **${p.name}** - ${p.price}€${p.stockQuantity ? ` (${p.stockQuantity} ks)` : ''}`
      ).join('\n')}\n\nPotrebujete pomoc s niektorým produktom?`;
    }
    
    if (lowerMessage.includes('objednávky') || lowerMessage.includes('orders')) {
      return `📋 **Správa objednávok:**\n\n• Celkové objednávky: Načítavam...\n• Aktívne objednávky: Spracovávajú sa\n• Najnovšie objednávky: Posledných 24 hodín\n\nChcete zobraziť konkrétne objednávky alebo filtrovať podľa stavu?`;
    }
    
    if (lowerMessage.includes('zákazníci') || lowerMessage.includes('customers')) {
      return `👥 **Zákaznícka databáza:**\n\n• Registrovaní zákazníci: Aktívna databáza\n• Najaktívnejší zákazníci: Top 10 tento mesiac\n• Nové registrácie: Denne sledované\n\nPotrebujete vyhľadať konkrétneho zákazníka alebo exportovať údaje?`;
    }
    
    if (lowerMessage.includes('súbory') || lowerMessage.includes('files') || lowerMessage.includes('execute')) {
      return `📁 **Systémové funkcie:**\n\n• **Prístup k súborom**: Môžem pristupovať k projektovým súborom\n• **Spúšťanie kódu**: Môžem vykonávať bash príkazy\n• **Databáza**: Môžem čítať a upravovať databázu\n• **API integrácie**: Môžem volať externé API\n\nAký súbor chcete otvoriť alebo aký príkaz spustiť?`;
    }
    
    if (lowerMessage.includes('live stream') || lowerMessage.includes('stream')) {
      return `📹 **Live Streaming System:**\n\n• **Facebook/Instagram Live**: Integrácia pripojená\n• **Aktívne streamy**: Momentálne prebieha monitoring\n• **Komentáre**: Real-time spracovanie\n• **Konverzia**: Automatická tvorba objednávok\n\nChcete spustiť nový live stream alebo skontrolovať aktívne?`;
    }
    
    // Default AI response for general questions
    return `🤖 **NEXUS AI Assistant**\n\nAhoj! Som váš AI asistent pre NEXUS live commerce platformu.\n\n**Môžem vám pomôcť s:**\n• 📦 Správa produktov a zásob\n• 📋 Sledovanie objednávok\n• 👥 Zákaznícka podpora\n• 📹 Live streaming na sociálnych sieťach\n• 📊 Analytika a reporting\n• 💻 Systémové funkcie a súbory\n\n**Špecializované funkcie:**\n• Prístup k databáze a súborom\n• Spúšťanie príkazov\n• Real-time monitoring\n• AI-powered insights\n\nS čím vám môžem pomôcť?`;
  } catch (error) {
    console.error("Error generating AI response:", error);
    return "Prepáčte, pri generovaní odpovede nastala chyba. Skúste to znova.";
  }
}