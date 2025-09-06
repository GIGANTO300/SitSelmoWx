import type { Express } from "express";
import { isAuthenticated } from "./replitAuth";
import { tenantContext } from "./tenant-middleware";
import { aiEcommerceService } from "./ai-service";

export async function registerAIRoutes(app: Express) {
  // 🚀 AI SEO Optimization API
  app.post("/api/ai/seo-optimize", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { title, description, targetAudience, industry, keywords } = req.body;
      
      if (!title || !description) {
        return res.status(400).json({ message: "Title and description are required" });
      }

      console.log(`🚀 SEO optimization request: ${title}`);

      const result = await aiEcommerceService.optimizeSEO({
        title,
        description,
        targetAudience: targetAudience || "slovenský zákazník",
        industry: industry || "e-commerce",
        keywords: keywords || []
      });

      res.json(result);
    } catch (error) {
      console.error("SEO optimization error:", error);
      res.status(500).json({ message: "Failed to optimize SEO" });
    }
  });

  // ✍️ AI Copywriting API
  app.post("/api/ai/copywriting", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { type, content, context, tone, targetKeywords } = req.body;
      
      if (!type || !content) {
        return res.status(400).json({ message: "Type and content are required" });
      }

      console.log(`✍️ Copywriting request: ${type}, tone: ${tone}`);

      const result = await aiEcommerceService.generateCopywriting({
        type,
        content,
        context: context || "",
        tone: tone || "professional",
        targetKeywords: targetKeywords || []
      });

      res.json(result);
    } catch (error) {
      console.error("Copywriting error:", error);
      res.status(500).json({ message: "Failed to generate copywriting" });
    }
  });

  // 🎯 AI Product Categorization API
  app.post("/api/ai/categorize", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { productName, description } = req.body;
      
      if (!productName) {
        return res.status(400).json({ message: "Product name is required" });
      }

      console.log(`🎯 Categorization request: ${productName}`);

      const result = await aiEcommerceService.suggestProductCategory(
        productName,
        description || ""
      );

      res.json(result);
    } catch (error) {
      console.error("Categorization error:", error);
      res.status(500).json({ message: "Failed to categorize product" });
    }
  });

  // 💰 AI Price Optimization API
  app.post("/api/ai/price-optimize", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { productName, description, currentPrice } = req.body;
      
      if (!productName) {
        return res.status(400).json({ message: "Product name is required" });
      }

      console.log(`💰 Price optimization request: ${productName}, current: ${currentPrice}€`);

      const result = await aiEcommerceService.suggestOptimalPrice(
        productName,
        description || "",
        currentPrice
      );

      res.json(result);
    } catch (error) {
      console.error("Price optimization error:", error);
      res.status(500).json({ message: "Failed to optimize price" });
    }
  });

  // 🔤 Generovanie krátkeho popisu
  app.post("/api/ai/generate-description", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { productName, currentDescription, style, maxLength } = req.body;
      
      if (!productName) {
        return res.status(400).json({ message: "Product name is required" });
      }

      const result = await aiEcommerceService.generateCopywriting({
        type: 'meta_description',
        content: currentDescription || productName,
        context: `Produkt: ${productName}`,
        tone: style === 'emotional' ? 'enthusiastic' : 'professional',
        targetKeywords: []
      });

      res.json({
        description: result.optimizedContent.substring(0, maxLength || 160),
        confidence: result.confidence
      });
    } catch (error) {
      console.error("Description generation error:", error);
      res.status(500).json({ message: "Failed to generate description" });
    }
  });

  // 📝 Generovanie kompletného popisu
  app.post("/api/ai/generate-full-description", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { productName, price, style, includeFeatures, language } = req.body;
      
      if (!productName) {
        return res.status(400).json({ message: "Product name is required" });
      }

      // Vygeneruj krátky popis
      const shortDescResult = await aiEcommerceService.generateCopywriting({
        type: 'meta_description',
        content: productName,
        context: `Produkt: ${productName}, Cena: €${price || 'neuvedená'}`,
        tone: style === 'engaging' ? 'enthusiastic' : 'professional',
        targetKeywords: []
      });

      // Vygeneruj dlhý popis
      const fullDescResult = await aiEcommerceService.enhanceProductDescription({
        originalText: "",
        productName,
        productPrice: price?.toString(),
        style: style || "professional",
        stylePrompt: `Vytvor detailný predajný popis produktu ${includeFeatures ? 's výhodami a vlastnosťami' : ''}`,
        language: language || "slovak"
      });

      res.json({
        shortDescription: shortDescResult.optimizedContent.substring(0, 160),
        fullDescription: fullDescResult.enhancedText,
        confidence: Math.min(shortDescResult.confidence, fullDescResult.confidence)
      });
    } catch (error) {
      console.error("Full description generation error:", error);
      res.status(500).json({ message: "Failed to generate full description" });
    }
  });

  console.log("🤖 AI Ecommerce routes registered");

  // Import AI extensions - use dynamic imports
  const { storage } = await import("./database-storage").then(m => m);
  const { AiChatService } = await import("./ai-chat-service").then(m => m);
  
  // 🤖 AI CHAT SUPPORT ENDPOINTS
  const aiChatService = new AiChatService(storage, process.env.OPENAI_API_KEY);
  
  // Chat Templates
  app.get("/api/ai/chat/templates", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const templates = await storage.getAiChatTemplates(req.tenantId);
      res.json(templates);
    } catch (error) {
      console.error("Error fetching chat templates:", error);
      res.status(500).json({ message: "Failed to fetch chat templates" });
    }
  });

  app.post("/api/ai/chat/templates", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const template = await storage.createAiChatTemplate({
        ...req.body,
        tenantId: req.tenantId
      });
      res.json(template);
    } catch (error) {
      console.error("Error creating chat template:", error);
      res.status(500).json({ message: "Failed to create chat template" });
    }
  });

  // Generate AI Response
  app.post("/api/ai/chat/generate-response", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const { customerMessage, customerId } = req.body;
      
      if (!customerMessage || !customerId) {
        return res.status(400).json({ message: "Customer message and ID are required" });
      }

      const response = await aiChatService.generateResponse(
        customerMessage, 
        customerId, 
        req.tenantId
      );
      
      res.json(response);
    } catch (error) {
      console.error("Error generating AI response:", error);
      res.status(500).json({ message: "Failed to generate AI response" });
    }
  });

  // 📦 INVENTORY MANAGEMENT ENDPOINTS
  app.get("/api/inventory/alerts", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const alerts = await storage.getInventoryAlerts(req.tenantId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching inventory alerts:", error);
      res.status(500).json({ message: "Failed to fetch inventory alerts" });
    }
  });

  app.post("/api/inventory/check-low-stock", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const alerts = await storage.checkLowStockProducts(req.tenantId);
      res.json({ alerts, count: alerts.length });
    } catch (error) {
      console.error("Error checking low stock:", error);
      res.status(500).json({ message: "Failed to check low stock products" });
    }
  });

  // 🎯 LOYALTY PROGRAM ENDPOINTS
  app.get("/api/loyalty/program", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const program = await storage.getLoyaltyProgram(req.tenantId);
      res.json(program);
    } catch (error) {
      console.error("Error fetching loyalty program:", error);
      res.status(500).json({ message: "Failed to fetch loyalty program" });
    }
  });

  app.get("/api/loyalty/customers/:customerId/points", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const points = await storage.getCustomerLoyaltyPoints(req.params.customerId, req.tenantId);
      res.json(points || { currentPoints: 0, totalPointsEarned: 0, pointsRedeemed: 0, tierLevel: "bronze" });
    } catch (error) {
      console.error("Error fetching customer points:", error);
      res.status(500).json({ message: "Failed to fetch customer points" });
    }
  });

  app.post("/api/loyalty/customers/:customerId/award", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const { points, reason } = req.body;
      await storage.awardLoyaltyPoints(req.params.customerId, req.tenantId, points, reason);
      res.json({ success: true, message: `Udelených ${points} bodov` });
    } catch (error) {
      console.error("Error awarding points:", error);
      res.status(500).json({ message: "Failed to award points" });
    }
  });

  // 🔔 NOTIFICATION ENDPOINTS
  app.get("/api/notifications/unread", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const notifications = await storage.getUnreadNotifications(req.user?.claims?.sub, req.tenantId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
      res.status(500).json({ message: "Failed to fetch unread notifications" });
    }
  });

  // 📊 ANALYTICS ENDPOINTS
  app.get("/api/analytics/engagement", isAuthenticated, tenantContext, async (req: any, res) => {
    try {
      const engagement = await storage.getCustomerEngagementMetrics(req.tenantId);
      res.json(engagement);
    } catch (error) {
      console.error("Error fetching engagement metrics:", error);
      res.status(500).json({ message: "Failed to fetch engagement metrics" });
    }
  });

  console.log("🚀 AI Extensions routes registered successfully!");
}