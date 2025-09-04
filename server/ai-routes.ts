import type { Express } from "express";
import { isAuthenticated } from "./replitAuth";
import { tenantContext } from "./tenant-middleware";
import { aiEcommerceService } from "./ai-service";

export function registerAIRoutes(app: Express) {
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
}