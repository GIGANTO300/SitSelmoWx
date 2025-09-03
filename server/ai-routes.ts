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

  console.log("🤖 AI Ecommerce routes registered");
}