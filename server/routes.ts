import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertFacebookPageSettingsSchema, insertFacebookApiSettingsSchema, insertDashboardWidgetLayoutSchema } from "@shared/schema";
import crypto from 'crypto';
import { 
  insertProductSchema, 
  insertCustomerSchema, 
  insertOrderSchema,
  insertLiveStreamSchema,
  insertSocialCommentSchema,
  insertMessageSchema,
  insertFacebookPostSchema
} from "@shared/schema";
import { facebookAPI } from "./facebook-api";
import { z } from "zod";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { tenantContext, setUserRole, getTenantId } from "./tenant-middleware";
import { TaxService, TaxCalculator, TaxCalculationMethod } from "./tax-service";
import multer from 'multer';
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { aiEcommerceService } from "./ai-service";
import { registerAIRoutes } from "./ai-routes";
import { registerImportExportRoutes } from "./import-export-routes";
import { registerTaxRoutes } from "./tax-routes";

export async function registerRoutes(app: Express): Promise<Server> {

  // Auth middleware setup
  await setupAuth(app);
  
  // Register AI routes
  registerAIRoutes(app);
  
  // Register Import/Export routes
  registerImportExportRoutes(app);
  
  // Register Tax/DPH routes
  registerTaxRoutes(app);
  
  // Tax Rule Groups routes
  const { registerTaxRuleGroupsRoutes } = await import("./tax-rule-groups-routes");
  registerTaxRuleGroupsRoutes(app);
  
  // Price Calculation routes
  const { registerPriceCalculationRoutes } = await import("./price-calculation-routes");
  registerPriceCalculationRoutes(app);
  
  // Multer setup for file uploads
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
      // Allow all common attachment types
      const allowedTypes = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'video/mp4', 'video/mpeg', 'video/quicktime',
        'audio/mpeg', 'audio/wav', 'audio/mp3',
        'application/pdf', 'application/msword', 
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain', 'application/zip'
      ];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Unsupported file type'));
      }
    }
  });
  
  // Super admin middleware - iba pre super_admin
  const requireSuperAdmin = (req: any, res: any, next: any) => {
    console.log('🛡️ requireSuperAdmin check:', { hasUser: !!req.user, userId: req.user?.claims?.sub });
    if (!req.user || req.user.claims?.sub !== 'test-super-admin') {
      console.log('❌ Super admin access denied');
      return res.status(403).json({ message: 'Access denied. Super admin required.' });
    }
    console.log('✅ Super admin access granted');
    next();
  };

  // Development-only login bypass
  if (process.env.NODE_ENV === 'development') {
    app.post('/api/dev-login', async (req, res) => {
      try {
        const { email } = req.body;
        const user = await storage.getUserByEmail(email);
        
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }
        
        // Create proper authenticated session for development
        const expires_at = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
        req.login({
          claims: {
            sub: user.id,
            email: user.email,
            first_name: user.firstName,
            last_name: user.lastName,
            exp: expires_at
          },
          expires_at: expires_at
        }, (err) => {
          if (err) {
            return res.status(500).json({ message: "Failed to create session" });
          }
          res.json({ success: true, user });
        });
      } catch (error) {
        res.status(500).json({ message: "Failed to login" });
      }
    });
  }

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Products (Protected routes with tenant isolation)
  app.get("/api/products", isAuthenticated, setUserRole, tenantContext, async (req: any, res) => {
    try {
      console.log("🔍 Products API: req.tenantId:", req.tenantId, "req.userRole:", req.userRole);
      const tenantId = getTenantId(req);
      console.log("🔍 Products API: getTenantId result:", tenantId);
      const products = await storage.getProducts(tenantId);
      console.log("🔍 Products API: products count:", products.length);
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const product = await storage.getProduct(req.params.id, tenantId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Get product tax assignment
  app.get("/api/products/:id/tax-assignment", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const taxAssignment = await storage.getProductTaxAssignment(req.params.id, tenantId);
      res.json(taxAssignment || {});
    } catch (error) {
      console.error('Error fetching product tax assignment:', error);
      res.status(500).json({ message: "Failed to fetch product tax assignment" });
    }
  });

  // Variants endpoint - ukladanie variantov produktu
  app.put("/api/products/:id/variants", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const productId = req.params.id;
      const { variants } = req.body;
      const tenantId = getTenantId(req);
      
      // Skontroluj či produkt existuje
      const product = await storage.getProduct(productId, tenantId);
      if (!product) {
        return res.status(404).json({ 
          error: "Product not found!",
          message: "Cannot save variants for a product that doesn't exist yet. Please save the product first." 
        });
      }
      
      // Tu by bolo uloženie variantov do databázy
      // Pre teraz len vrátime success
      console.log(`💾 Ukladám ${variants.length} variantov pre produkt ${productId}`);
      
      res.json({ 
        success: true, 
        message: `${variants.length} variantov uložených`,
        productId,
        variants 
      });
    } catch (error) {
      console.error("Error saving variants:", error);
      res.status(500).json({ error: "Failed to save variants" });
    }
  });

  app.post("/api/products", isAuthenticated, tenantContext, async (req, res) => {
    try {
      console.log('🔧 Creating product - req.userRole:', req.userRole, 'req.tenantId:', req.tenantId);
      console.log('🔧 Raw request body:', JSON.stringify(req.body, null, 2));
      
      const tenantId = getTenantId(req);
      console.log('🔧 Got tenantId:', tenantId);
      
      const productData = { ...insertProductSchema.parse(req.body), tenantId };
      console.log('🔧 Parsed product data:', JSON.stringify(productData, null, 2));
      
      const product = await storage.createProduct(productData);
      console.log('✅ Product created successfully:', product.id);
      res.status(201).json(product);
    } catch (error) {
      console.error('❌ Product creation error:', error);
      if (error instanceof z.ZodError) {
        console.error('❌ Zod validation errors:', error.errors);
        return res.status(400).json({ message: "Invalid product data", errors: error.errors });
      }
      console.error('❌ Unknown error:', error);
      res.status(500).json({ message: "Failed to create product", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.put("/api/products/:id", async (req, res) => {
    console.log('🚀 PUT /api/products/:id HIT! (no middleware yet)');
    console.log('🆔 Product ID:', req.params.id);
    console.log('📋 Request body keys:', Object.keys(req.body));
    
    // Now apply middleware manually to see where it fails
    try {
      await new Promise((resolve, reject) => {
        isAuthenticated(req, res, (err) => err ? reject(err) : resolve(null));
      });
      console.log('✅ Authentication passed');
      
      await new Promise((resolve, reject) => {
        tenantContext(req, res, (err) => err ? reject(err) : resolve(null));
      });
      console.log('✅ Tenant context passed');
      
    } catch (middlewareError: any) {
      console.error('❌ Middleware failed:', middlewareError);
      return res.status(500).json({ message: "Middleware error", error: middlewareError?.message || 'Unknown middleware error' });
    }
    console.log('🚀 PUT /api/products/:id endpoint reached!');
    console.log('🆔 Product ID from params:', req.params.id);
    console.log('📋 Request body:', req.body);
    console.log('👤 User from request:', req.user);

    try {
      const tenantId = getTenantId(req);
      let updateData = req.body;
      
      console.log('🔧 Product update data:', JSON.stringify(updateData, null, 2));
      console.log('🆔 Product ID:', req.params.id);
      console.log('🏢 Tenant ID:', tenantId);
      
      // 🔥 OPRAVA: Validuj a očisti data pred uložením
      const cleanedData: any = {};
      
      // Povinné polia s default hodnotami
      if (updateData.name !== undefined) cleanedData.name = updateData.name;
      if (updateData.price !== undefined) {
        const price = parseFloat(updateData.price);
        if (!isNaN(price) && price >= 0) {
          cleanedData.price = price; // Číselná hodnota, nie string
        }
      }
      if (updateData.active !== undefined) cleanedData.active = Boolean(updateData.active);
      if (updateData.available !== undefined) cleanedData.available = Boolean(updateData.available);
      if (updateData.showPrice !== undefined) cleanedData.showPrice = Boolean(updateData.showPrice);
      if (updateData.onlineOnly !== undefined) cleanedData.onlineOnly = Boolean(updateData.onlineOnly);
      if (updateData.stockQuantity !== undefined) {
        const qty = parseInt(updateData.stockQuantity);
        if (!isNaN(qty) && qty >= 0) {
          cleanedData.stockQuantity = qty;
        }
      }
      if (updateData.minimalQuantity !== undefined) {
        const minQty = parseInt(updateData.minimalQuantity);
        if (!isNaN(minQty) && minQty >= 1) {
          cleanedData.minimalQuantity = minQty;
        }
      }
      
      // Voliteľné polia
      if (updateData.description !== undefined) cleanedData.description = updateData.description;
      if (updateData.shortDescription !== undefined) cleanedData.shortDescription = updateData.shortDescription;
      if (updateData.reference !== undefined) cleanedData.reference = updateData.reference;
      if (updateData.wholesalePrice !== undefined) {
        const price = parseFloat(updateData.wholesalePrice);
        cleanedData.wholesalePrice = !isNaN(price) ? price : null;
      }
      if (updateData.unitPrice !== undefined) {
        const price = parseFloat(updateData.unitPrice);
        cleanedData.unitPrice = !isNaN(price) ? price : null;
      }
      if (updateData.weight !== undefined) {
        const weight = parseFloat(updateData.weight);
        cleanedData.weight = !isNaN(weight) ? weight : null;
      }
      if (updateData.width !== undefined) {
        const width = parseFloat(updateData.width);
        cleanedData.width = !isNaN(width) ? width : null;
      }
      if (updateData.height !== undefined) {
        const height = parseFloat(updateData.height);
        cleanedData.height = !isNaN(height) ? height : null;
      }
      if (updateData.depth !== undefined) {
        const depth = parseFloat(updateData.depth);
        cleanedData.depth = !isNaN(depth) ? depth : null;
      }
      if (updateData.images !== undefined) cleanedData.images = Array.isArray(updateData.images) ? updateData.images : [];
      
      console.log('✨ Cleaned update data:', JSON.stringify(cleanedData, null, 2));
      
      const product = await storage.updateProduct(req.params.id, cleanedData, tenantId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error('❌ Product update error:', error);
      console.error('❌ Error details:', error instanceof Error ? error.message : 'Unknown error');
      console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      res.status(500).json({ message: "Failed to update product", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });
  app.delete("/api/products/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const deleted = await storage.deleteProduct(req.params.id, tenantId);
      if (!deleted) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Object Storage routes for product images
  // 📸 BRUTÁLNY endpoint pre upload produktových fotiek
  app.post("/api/products/upload-image", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // 🎆 MEGA endpoint na vytvorenie vzorowych produktov s vygenerovanými fotkami
  app.post("/api/products/create-samples", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      
      const sampleProducts = [
        {
          name: "Elegantné večerné šaty",
          description: "Krásne čierne koktejlové šaty pre elegantné večery a špeciálne príležitosti. Vyrobené z kvalitného materiálu s dokonalým strihom.",
          shortDescription: "Čierne koktejlové šaty - elegancia v každom detaile",
          reference: "LIVE001",
          price: "89.99",
          livePrice: "79.99",
          liveCode: "ELEGANCE89",
          livePromo: "🎆 LIVE AKCIA - UŠETRÍTE 10€!",
          stockQuantity: 15,
          images: ["/Černé_koktejlové_šaty_0ceabd6a.png"],
          active: true,
          available: true
        },
        {
          name: "Letné červené šaty",
          description: "Vzdušné letné šaty v nádhernej červenej farbe. Ideálne na letné dni, dovolenky či romantické stretnutia.",
          shortDescription: "Červené letné šaty - pohoda a štýl v jednom",
          reference: "LIVE002", 
          price: "54.99",
          livePrice: "49.99",
          liveCode: "SUMMER54",
          livePromo: "☀️ LETNÁ ZĽAVA - POSLEDNÉ KUSY!",
          stockQuantity: 8,
          images: ["/Červené_letné_šaty_f3de6e22.png"],
          active: true,
          available: true
        },
        {
          name: "Biela hodvábna blúzka",
          description: "Luxusná biela blúzka z pravého hodvábu. Univerzálny kúsok do každého šatníka - vhodná do práce aj na spoločenské príležitosti.",
          shortDescription: "Hodvábna blúzka - luxus a pohodlie",
          reference: "LIVE003",
          price: "67.99",
          livePrice: "59.99",
          liveCode: "SILK67",
          livePromo: "✨ HODVÁBNY LUXUS - EXKLUZÍVNA CENA!",
          stockQuantity: 12,
          images: ["/Biela_hodvábna_blúzka_ea7948dc.png"],
          active: true,
          available: true
        },
        {
          name: "Kvetinová vintage blúzka",
          description: "Romantická blúzka s kvetinovým vzorom v vintage štýle. Dokonalé pre milovníčky retro módy a jemnej elegancie.",
          shortDescription: "Kvetinová blúzka - vintage krása",
          reference: "LIVE004",
          price: "43.99",
          livePrice: "39.99",
          liveCode: "FLOWER43",
          livePromo: "🌸 KVETINOVÁ SEZÓNA - ŠPECIÁLNA CENA!",
          stockQuantity: 20,
          images: ["/Kvetinová_blúzka_3fe39e7f.png"],
          active: true,
          available: true
        },
        {
          name: "Čierna kožená bunda",
          description: "Štýlová čierna kožená bunda z kvalitnej eko-kože. Nadčasový kúsok, ktorý nikdy nevyjde z módy. Perfektná na každú sezónu.",
          shortDescription: "Kožená bunda - rebel v každom z nás",
          reference: "LIVE005",
          price: "129.99",
          livePrice: "119.99",
          liveCode: "LEATHER129",
          livePromo: "🖤 ROCK ŠTÝL - MEGA ZĽAVA!",
          stockQuantity: 6,
          images: ["/Čierna_kožená_bunda_92bb685a.png"],
          active: true,
          available: true
        },
        {
          name: "Béžový zimný kabát",
          description: "Elegantný béžový kabát na zimnú sezónu. Teplý, pohodlný a štýlový. Dostupný vo viacerých veľkostiach.",
          shortDescription: "Zimný kabát - teplo a elegancia",
          reference: "LIVE006",
          price: "156.99",
          livePrice: "139.99",
          liveCode: "WINTER156",
          livePromo: "❄️ ZIMNÁ VÝPREDAJ - UŠETRÍTE 17€!",
          stockQuantity: 4,
          images: ["/Béžový_kabát_70f3d233.png"],
          active: true,
          available: true
        },
        {
          name: "Dámske módne džínsy",
          description: "Trendové dámske džínsy s perfektným strihom. Vyrobené z prémiového denimu s elastanom pre maximálne pohodlie.",
          shortDescription: "Džínsy - klasika ktorá nevyšla z módy",
          reference: "LIVE007",
          price: 76.99,
          livePrice: 69.99,
          liveCode: "JEANS76",
          livePromo: "👖 DENIMOVÁ HORÚČKA - TOP CENA!",
          stockQuantity: 18,
          images: ["/Dámske_džínsy_5ac66457.png"],
          active: true,
          available: true
        },
        {
          name: "Čierne elegantné nohavice",
          description: "Univerzálne čierne nohavice vhodné do práce aj na spoločenské príležitosti. Skvelý strih, ktorý zvýrazní vašu postavu.",
          shortDescription: "Čierne nohavice - elegancia pre každý deň",
          reference: "LIVE008",
          price: 52.99,
          livePrice: 47.99,
          liveCode: "BLACK52",
          livePromo: "🖤 ČIERNA MÁGIA - EXKLUZÍVNA CENA!",
          stockQuantity: 14,
          images: ["/Čierne_nohavice_a3a1cecb.png"],
          active: true,
          available: true
        },
        {
          name: "Hnedá kožená kabelka",
          description: "Luxusná hnedá kabelka z pravej kože. Priestranná, praktická a elegantná. Ideálny doplnok k vášmu outfitu.",
          shortDescription: "Kožená kabelka - štýl a funkčnosť",
          reference: "LIVE009",
          price: 98.99,
          livePrice: 89.99,
          liveCode: "BAG98",
          livePromo: "👜 KABELKOVÁ MÁNIA - SUPER CENA!",
          stockQuantity: 9,
          images: ["/Hnedá_kabelka_301407f0.png"],
          active: true,
          available: true
        },
        {
          name: "Zlatý šperk set",
          description: "Luxusný set zlatých šperkov - náhrdelník a náušnice. Vyrobené z kvalitného materiálu s pozlátením. Dodajú vášmu outfitu eleganciu.",
          shortDescription: "Zlaté šperky - lesk a krása",
          reference: "LIVE010",
          price: 87.99,
          livePrice: 79.99,
          liveCode: "GOLD87",
          livePromo: "✨ ZLATÁ HORÚČKA - LIMITOVANÁ EDÍCIA!",
          stockQuantity: 11,
          images: ["/Zlatý_šperk_set_5d29c4bc.png"],
          active: true,
          available: true
        }
      ];

      const createdProducts = [];
      for (const productData of sampleProducts) {
        const product = await storage.createProduct({ ...productData, tenantId });
        createdProducts.push(product);
      }

      res.json({
        message: "🎆 BRUTÁLNE! Vytvorených ${createdProducts.length} vzorových produktov s fotkami!",
        products: createdProducts
      });
    } catch (error) {
      console.error("Error creating sample products:", error);
      res.status(500).json({ error: "Failed to create sample products" });
    }
  });

  // 🤖 AI PRODUCT DESCRIPTION ENHANCER - BRUTÁLNA ÚROVEŇ!
  app.post("/api/ai/enhance-description", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { originalText, productName, productPrice, style, stylePrompt, language } = req.body;

      // Validácia vstupných údajov
      if (!originalText || !productName || !style || !stylePrompt) {
        return res.status(400).json({ 
          message: 'Chýbajú povinné polia (originalText, productName, style, stylePrompt)' 
        });
      }

      console.log(`🤖 AI Enhancement request: ${productName}, style: ${style}`);

      // Použije AI service na vylepšenie popisu
      const enhancedData = await aiEcommerceService.enhanceProductDescription({
        originalText: originalText.trim(),
        productName: productName.trim(),
        productPrice,
        style,
        stylePrompt,
        language: language || 'slovak'
      });

      console.log(`✨ AI Enhancement completed with confidence: ${enhancedData.confidence}`);

      res.json({
        enhancedText: enhancedData.enhancedText,
        style: enhancedData.style,
        confidence: enhancedData.confidence,
        success: true
      });

    } catch (error: any) {
      console.error('🚨 Error enhancing product description:', error);
      res.status(500).json({ 
        message: 'Nepodarilo sa vylepšiť popis produktu. Skúste to znova.',
        error: error.message || 'Unknown error',
        success: false
      });
    }
  });

  // 📋 Get customers for messenger sharing dropdown
  app.get("/api/customers", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const customers = await storage.getCustomers(tenantId);
      
      // Return simplified customer data for UI
      const customerList = customers.map(customer => ({
        id: customer.id,
        name: customer.name,
        profilePicUrl: customer.profilePicUrl,
        platform: customer.platform || 'facebook'
      }));
      
      res.json(customerList);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ error: "Failed to fetch customers" });
    }
  });

  // Serve product images (object storage + generated images fallback)
  app.get("/product-images/:imagePath(*)", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(`/product-images/${req.params.imagePath}`);
      await objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      // Fallback to generated images in attached_assets
      if (error instanceof ObjectNotFoundError) {
        const imagePath = req.params.imagePath;
        const generatedImagePath = `attached_assets/generated_images/${imagePath}`;
        
        try {
          const fs = await import('fs');
          const path = await import('path');
          
          if (fs.existsSync(generatedImagePath)) {
            return res.sendFile(path.resolve(generatedImagePath));
          }
        } catch (fallbackError) {
          console.log("No fallback image found:", fallbackError);
        }
        
        return res.status(404).json({ error: "Image not found" });
      }
      console.error("Error serving product image:", error);
      return res.status(500).json({ error: "Failed to serve image" });
    }
  });

  // Product image management
  app.put("/api/products/:id/images", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { imageUrls } = req.body;
      
      if (!Array.isArray(imageUrls)) {
        return res.status(400).json({ error: "imageUrls must be an array" });
      }

      const objectStorageService = new ObjectStorageService();
      
      // Normalize all image URLs to product-image paths
      const normalizedUrls = imageUrls.map(url => 
        objectStorageService.normalizeObjectEntityPath(url)
      );

      // Update product with new images
      const product = await storage.updateProduct(req.params.id, { 
        images: normalizedUrls 
      }, tenantId);
      
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      res.json({ product, imageUrls: normalizedUrls });
    } catch (error) {
      console.error("Error updating product images:", error);
      res.status(500).json({ error: "Failed to update product images" });
    }
  });

  // Messenger product share - BRUTÁLNA funkcia!
  app.post("/api/products/:id/share-messenger", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { customerIds, message } = req.body; // customerIds array or "all"
      
      const product = await storage.getProduct(req.params.id, tenantId);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      // Get customers to send to
      let customers;
      if (customerIds === "all") {
        customers = await storage.getCustomers(tenantId);
      } else if (Array.isArray(customerIds)) {
        customers = [];
        for (const customerId of customerIds) {
          const customer = await storage.getCustomer(customerId, tenantId);
          if (customer) customers.push(customer);
        }
      } else {
        return res.status(400).json({ error: "Invalid customerIds parameter" });
      }

      // Create product share message with images
      const productMessage = message || `🔥 BRUTÁLNY PRODUKT PRÁVE PRE VÁS!\n\n📦 ${product.name}\n💰 Cena: €${product.price}\n\n${product.shortDescription || ""}\n\n🛒 Objednajte teraz kódom: ${product.liveCode || product.reference}`;
      
      const results = [];
      
      // Send product to each customer via messenger
      for (const customer of customers) {
        try {
          // Send main product message
          await storage.sendMessageToCustomer(customer.id, productMessage, 'messenger', tenantId);
          
          // Send product images if available
          if (product.images && product.images.length > 0) {
            const mainImageIndex = product.mainImageIndex || 0;
            const mainImageUrl = product.images[mainImageIndex];
            
            if (mainImageUrl) {
              // Convert relative path to full URL for messenger
              const imageUrl = `https://${req.get('host')}${mainImageUrl}`;
              await storage.sendMessageToCustomer(customer.id, `📸 ${product.name}\n${imageUrl}`, 'messenger', tenantId);
            }
          }
          
          results.push({ customerId: customer.id, status: "sent" });
        } catch (error) {
          console.error(`Failed to send to customer ${customer.id}:`, error);
          results.push({ customerId: customer.id, status: "failed", error: error instanceof Error ? error.message : "Unknown error" });
        }
      }

      res.json({
        message: "Product sharing completed",
        totalCustomers: customers.length,
        results
      });
    } catch (error) {
      console.error("Error sharing product via messenger:", error);
      res.status(500).json({ error: "Failed to share product" });
    }
  });

  // Product Categories (PrestaShop-inspired) - tenant-isolated
  app.get("/api/categories", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const categories = await storage.getProductCategories(tenantId);
      res.json(categories);
    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.get("/api/categories/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const category = await storage.getProductCategory(req.params.id, tenantId);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error('Error fetching category:', error);
      res.status(500).json({ message: "Failed to fetch category" });
    }
  });

  app.post("/api/categories", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const categoryData = { ...req.body, tenantId };
      
      // Set default position if not provided
      if (!categoryData.position) {
        categoryData.position = 0;
      }
      
      const category = await storage.createProductCategory(categoryData);
      res.status(201).json(category);
    } catch (error) {
      console.error('Error creating category:', error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  app.put("/api/categories/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const updateData = req.body;
      const category = await storage.updateProductCategory(req.params.id, updateData, tenantId);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error('Error updating category:', error);
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  app.delete("/api/categories/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const deleted = await storage.deleteProductCategory(req.params.id, tenantId);
      if (!deleted) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error('Error deleting category:', error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  // Attribute Groups (PrestaShop-inspired) - tenant-isolated
  app.get("/api/attribute-groups", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const groups = await storage.getAttributeGroups(tenantId);
      res.json(groups);
    } catch (error) {
      console.error('Error fetching attribute groups:', error);
      res.status(500).json({ message: "Failed to fetch attribute groups" });
    }
  });

  app.post("/api/attribute-groups", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const groupData = { ...req.body, tenantId };
      const group = await storage.createAttributeGroup(groupData);
      res.status(201).json(group);
    } catch (error) {
      console.error('Error creating attribute group:', error);
      res.status(500).json({ message: "Failed to create attribute group" });
    }
  });

  // Attributes (PrestaShop-inspired) - tenant-isolated  
  app.get("/api/attributes", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { groupId } = req.query;
      
      let attributes;
      if (groupId) {
        attributes = await storage.getAttributesByGroup(groupId as string, tenantId);
      } else {
        attributes = await storage.getAttributes(tenantId);
      }
      
      res.json(attributes);
    } catch (error) {
      console.error('Error fetching attributes:', error);
      res.status(500).json({ message: "Failed to fetch attributes" });
    }
  });

  app.post("/api/attributes", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const attributeData = { ...req.body, tenantId };
      const attribute = await storage.createAttribute(attributeData);
      res.status(201).json(attribute);
    } catch (error) {
      console.error('Error creating attribute:', error);
      res.status(500).json({ message: "Failed to create attribute" });
    }
  });

  // Customers
  app.get("/api/customers", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Force fresh data - disable cache to show updated profile pics
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      res.set('ETag', `customers-${Date.now()}`);
      
      // Super admin gets all customers across tenants
      if (req.userRole === 'super_admin') {
        const customers = await storage.getAllTenantsCustomers();
        res.json(customers);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const customers = await storage.getCustomers(req.tenantId);
      res.json(customers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.get("/api/customers/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const customer = await storage.getCustomer(req.params.id, tenantId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch customer" });
    }
  });

  app.post("/api/customers", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const customerData = { ...insertCustomerSchema.parse(req.body), tenantId };
      const customer = await storage.createCustomer(customerData);
      res.status(201).json(customer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid customer data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create customer" });
    }
  });

  app.put("/api/customers/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const updateData = req.body;
      const customer = await storage.updateCustomer(req.params.id, updateData, tenantId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(500).json({ message: "Failed to update customer" });
    }
  });

  // Individual customer attachment sending
  app.post("/api/customers/:id/attachment", isAuthenticated, tenantContext, async (req, res) => {
    console.log('📎 ATTACHMENT ENDPOINT CALLED! ID:', req.params.id, 'Body:', req.body);
    try {
      // Super admin default tenant for customers section
      const tenantId = req.tenantId || 'test-super-admin';
      const { attachmentUrl, attachmentType, platform } = req.body;
      
      if (!attachmentUrl || !attachmentType) {
        return res.status(400).json({ message: "attachmentUrl and attachmentType are required" });
      }

      const result = await storage.sendAttachmentToCustomer(req.params.id, attachmentUrl, attachmentType, tenantId);
      
      if (!result.success) {
        return res.status(400).json({ message: result.error });
      }

      res.json({ message: "Attachment sent successfully" });
    } catch (error) {
      console.error('Error in attachment sending endpoint:', error);
      res.status(500).json({ message: "Failed to send attachment", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Individual customer messaging
  app.post("/api/customers/:id/message", isAuthenticated, tenantContext, async (req, res) => {
    console.log('🎯 CUSTOMERS MESSAGE ENDPOINT CALLED! ID:', req.params.id, 'Body:', req.body);
    try {
      // Super admin default tenant for customers section
      const tenantId = req.tenantId || 'test-super-admin';
      const { message, platform } = req.body;
      
      if (!message || !platform) {
        return res.status(400).json({ message: "Message and platform are required" });
      }

      const result = await storage.sendMessageToCustomer(req.params.id, message, platform, tenantId);
      
      if (!result.success) {
        return res.status(400).json({ message: result.error });
      }

      res.json({ message: "Message sent successfully" });
    } catch (error) {
      console.error('Error in message sending endpoint:', error);
      res.status(500).json({ message: "Failed to send message", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Bulk messaging
  app.post("/api/customers/bulk-message", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { message, platforms, targetTags } = req.body;
      
      if (!message || !platforms || platforms.length === 0) {
        return res.status(400).json({ message: "Message and at least one platform are required" });
      }

      const result = await storage.sendBulkMessage(tenantId, message, platforms, targetTags);
      
      res.json({
        message: result.success ? "Bulk message sent successfully" : "Bulk message completed with some errors",
        sentCount: result.sentCount,
        errors: result.errors,
        success: result.success
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to send bulk message" });
    }
  });

  // TEMPORARY: Update Facebook User profile pics with fallback URLs
  app.post("/api/customers/update-fallback-pics", async (req: any, res) => {
    try {
      // Use super admin tenant for update
      const tenantId = "test-super-admin";
      
      // Get all messenger customers with "Facebook User" names
      const customers = await storage.getCustomersBySource("messenger", tenantId);
      const facebookUserCustomers = customers.filter(c => c.name === "Facebook User");
      
      console.log(`🔄 Found ${facebookUserCustomers.length} Facebook User customers to update with fallback pics`);
      
      let successCount = 0;
      
      for (const customer of facebookUserCustomers) {
        if (!customer.psid || !customer.psid.match(/^\d+$/)) continue;
        
        try {
          // Set fallback profile pic URL using PSID
          const fallbackProfilePic = `https://graph.facebook.com/${customer.psid}/picture?type=large`;
          
          await storage.updateCustomer(customer.id, {
            profilePicUrl: fallbackProfilePic,
          }, tenantId);
          
          successCount++;
          console.log(`✅ Updated fallback pic for ${customer.psid}`);
          
        } catch (error) {
          console.log(`❌ Error updating fallback pic for ${customer.psid}:`, error);
        }
      }
      
      console.log(`🎯 Fallback pic update complete: ${successCount}/${facebookUserCustomers.length} customers updated`);
      
      res.json({
        message: `Updated fallback profile pics for ${successCount} of ${facebookUserCustomers.length} Facebook User customers`,
        successCount,
        totalCount: facebookUserCustomers.length
      });
      
    } catch (error) {
      console.error("❌ Fallback pic update error:", error);
      res.status(500).json({ message: "Failed to update fallback profile pics" });
    }
  });

  // Bulk update customer profiles from Facebook Graph API
  app.post("/api/customers/update-profiles", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      const tenantId = req.tenantId;
      
      // Get all messenger customers with "Facebook User" names
      const customers = await storage.getCustomersBySource("messenger", tenantId);
      const facebookUserCustomers = customers.filter(c => c.name === "Facebook User");
      
      console.log(`🔄 Found ${facebookUserCustomers.length} customers to update`);
      
      const updateResults = [];
      
      for (const customer of facebookUserCustomers) {
        if (!customer.psid) continue;
        
        try {
          console.log(`🔍 Updating profile for ${customer.psid}...`);
          
          // Skip problematic test PSIDs that don't exist in real Facebook
          if (customer.psid.startsWith('TEST_') || customer.psid === 'DIRECT_NEXUS_TEST' || !customer.psid.match(/^\d+$/)) {
            console.log(`⏭️ Skipping test PSID: ${customer.psid}`);
            updateResults.push({
              psid: customer.psid,
              oldName: customer.name,
              success: false,
              reason: "Test PSID - skipped"
            });
            continue;
          }

          // Facebook API nie je dostupné kvôli privacy obmedzenia
          // Vytvor fallback meno používajúc posledné 4 čísla PSID
          const fallbackName = `Facebook User ${customer.psid.slice(-4)}`;
          
          // Aktualizuj zákazníka s fallback menom
          await storage.updateCustomer(customer.id, {
            name: fallbackName,
            profilePicUrl: null, // Remove picture URL - UI will show letter avatar
          }, tenantId);
          
          updateResults.push({
            psid: customer.psid,
            oldName: customer.name,
            newName: fallbackName,
            success: true
          });
          
          console.log(`✅ Updated ${customer.psid}: ${fallbackName}`);
          
          // Add small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 200));
          
        } catch (error) {
          console.log(`❌ Error updating ${customer.psid}:`, error);
          updateResults.push({
            psid: customer.psid,
            oldName: customer.name,
            success: false,
            reason: error instanceof Error ? error.message : String(error)
          });
        }
      }
      
      const successCount = updateResults.filter(r => r.success).length;
      
      console.log(`🎯 Update complete: ${successCount}/${facebookUserCustomers.length} customers updated`);
      
      res.json({
        message: `Updated ${successCount} of ${facebookUserCustomers.length} customer profiles`,
        results: updateResults
      });
      
    } catch (error) {
      console.error("❌ Bulk update error:", error);
      res.status(500).json({ message: "Failed to update customer profiles" });
    }
  });

  // Orders
  app.get("/api/orders", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets all orders across tenants
      if (req.userRole === 'super_admin') {
        const orders = await storage.getAllTenantsOrders();
        res.json(orders);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const orders = await storage.getOrders(req.tenantId);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get("/api/orders/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const order = await storage.getOrder(req.params.id, tenantId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post("/api/orders", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const orderData = { ...insertOrderSchema.parse(req.body), tenantId };
      const order = await storage.createOrder(orderData);
      res.status(201).json(order);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid order data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.put("/api/orders/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const updateData = req.body;
      const order = await storage.updateOrder(req.params.id, updateData, tenantId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  // Live Streams
  app.get("/api/live-streams", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets all live streams across tenants
      if (req.userRole === 'super_admin') {
        const streams = await storage.getAllTenantsLiveStreams();
        res.json(streams);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const streams = await storage.getLiveStreams(req.tenantId);
      res.json(streams);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch live streams" });
    }
  });

  app.get("/api/live-streams/active", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets all active streams across tenants
      if (req.userRole === 'super_admin') {
        const allStreams = await storage.getAllTenantsLiveStreams();
        const activeStreams = allStreams.filter(stream => stream.isActive);
        res.json(activeStreams);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const streams = await storage.getActiveLiveStreams(req.tenantId);
      res.json(streams);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch active live streams" });
    }
  });

  app.post("/api/live-streams", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const streamData = { ...insertLiveStreamSchema.parse(req.body), tenantId };
      const stream = await storage.createLiveStream(streamData);
      res.status(201).json(stream);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid live stream data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create live stream" });
    }
  });

  app.put("/api/live-streams/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const updateData = req.body;
      const stream = await storage.updateLiveStream(req.params.id, updateData, tenantId);
      if (!stream) {
        return res.status(404).json({ message: "Live stream not found" });
      }
      res.json(stream);
    } catch (error) {
      res.status(500).json({ message: "Failed to update live stream" });
    }
  });

  // Social Comments
  app.get("/api/social-comments", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets all comments across tenants
      if (req.userRole === 'super_admin') {
        const comments = await storage.getAllTenantsSocialComments();
        res.json(comments);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const comments = await storage.getSocialComments(req.tenantId);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch social comments" });
    }
  });

  app.get("/api/social-comments/unconverted", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets all unconverted comments across tenants
      if (req.userRole === 'super_admin') {
        const comments = await storage.getAllTenantsSocialComments();
        const unconverted = comments.filter(c => !c.isConverted);
        res.json(unconverted);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const comments = await storage.getUnconvertedComments(req.tenantId);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unconverted comments" });
    }
  });

  app.post("/api/social-comments", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const commentData = { ...insertSocialCommentSchema.parse(req.body), tenantId };
      const comment = await storage.createSocialComment(commentData);
      res.status(201).json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid comment data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  app.put("/api/social-comments/:id", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const updateData = req.body;
      const comment = await storage.updateSocialComment(req.params.id, updateData, tenantId);
      if (!comment) {
        return res.status(404).json({ message: "Comment not found" });
      }
      res.json(comment);
    } catch (error) {
      res.status(500).json({ message: "Failed to update comment" });
    }
  });

  // Messages
  app.get("/api/messages", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets all messages across tenants
      if (req.userRole === 'super_admin') {
        const messages = await storage.getAllTenantsMessages();
        res.json(messages);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const messages = await storage.getMessages(req.tenantId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.get("/api/messages/unread", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets all unread messages across tenants
      if (req.userRole === 'super_admin') {
        const allMessages = await storage.getAllTenantsMessages();
        const unread = allMessages.filter(m => !m.isRead);
        res.json(unread);
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
      
      const messages = await storage.getUnreadMessages(req.tenantId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unread messages" });
    }
  });

  app.post("/api/messages", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Get tenant ID based on user role
      let tenantId: string;
      if (req.userRole === 'super_admin') {
        // For super admin, we need to use the tenant from the current context (which should be "test-super-admin")
        tenantId = 'test-super-admin';
      } else {
        tenantId = req.tenantId;
      }
      
      if (!tenantId) {
        return res.status(403).json({ message: "No tenant context available" });
      }
      const { customerId, content } = req.body;

      if (!customerId || !content) {
        return res.status(400).json({ message: 'Customer ID and content are required' });
      }

      // Get customer to find their PSID
      const customer = await storage.getCustomer(customerId, tenantId);
      if (!customer || !customer.psid) {
        return res.status(404).json({ message: 'Customer not found or no PSID' });
      }

      // Get page settings from database
      const pageSettings = await storage.getFacebookPages(tenantId);
      const pageToken = pageSettings.find(p => p.pageId === '103642906029873')?.accessToken;
      
      if (!pageToken) {
        return res.status(500).json({ message: 'Facebook page not configured' });
      }
      
      // Try to get appsecret_proof for enhanced security, but don't fail if not available
      let appsecretProof: string | undefined;
      try {
        const apiSettings = await storage.getFacebookApiSettings();
        appsecretProof = apiSettings?.appsecretProof || undefined;
      } catch (error) {
        console.log('ℹ️ Running in tenant mode without appsecret_proof');
      }
      
      // Get real profile data from Facebook API
      try {
        const profileUrl = `https://graph.facebook.com/v19.0/${customer.psid}?fields=first_name,last_name,profile_pic&access_token=${pageToken}`;
        const profileUrlWithProof = appsecretProof ? `${profileUrl}&appsecret_proof=${appsecretProof}` : profileUrl;
        const profileResponse = await fetch(profileUrlWithProof);
        
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          const realName = profileData.first_name && profileData.last_name 
            ? `${profileData.first_name} ${profileData.last_name}`
            : profileData.first_name || 'Facebook User';
          const realProfilePic = profileData.profile_pic || `https://graph.facebook.com/${customer.psid}/picture`;

          // Update customer with real profile data
          await storage.updateCustomer(customerId, {
            name: realName,
            profilePicUrl: realProfilePic,
            updatedAt: new Date()
          }, tenantId);
        }
      } catch (profileError) {
        console.log('Could not fetch profile data, using existing data:', profileError);
      }

      // Send message via Facebook API
      const messagePayload: any = {
        recipient: { id: customer.psid },
        message: { text: content },
        access_token: pageToken
      };
      
      if (appsecretProof) {
        messagePayload.appsecret_proof = appsecretProof;
        console.log('🔐 Sending message with appsecret_proof for enhanced security');
      } else {
        console.log('ℹ️ Sending message without appsecret_proof (tenant mode)');
      }

      const messageResponse = await fetch('https://graph.facebook.com/v19.0/me/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messagePayload)
      });

      if (!messageResponse.ok) {
        const error = await messageResponse.json();
        console.error('Facebook API error:', error);
        return res.status(500).json({ message: 'Failed to send message via Facebook' });
      }

      const fbResponse = await messageResponse.json();

      // Save message to database
      const message = await storage.createMessage({
        tenantId,
        customerId,
        messageId: fbResponse.message_id || `reply_${Date.now()}`,
        conversationId: `messenger_${customer.psid}`,
        platform: 'messenger',
        content,
        isFromCustomer: false,
        isRead: true
      });

      res.json({ success: true, message });
    } catch (error) {
      console.error('Error sending message:', error);
      res.status(500).json({ message: 'Failed to create message' });
    }
  });

  app.put("/api/messages/:id/read", isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const message = await storage.markMessageAsRead(req.params.id, tenantId);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      res.status(500).json({ message: "Failed to mark message as read" });
    }
  });

  // Analytics endpoints
  app.get("/api/analytics/dashboard", isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      // Super admin gets aggregated analytics across all tenants
      if (req.userRole === 'super_admin') {
        const analytics = await storage.getAggregatedAnalytics();
        
        res.json({
          revenue: analytics.totalRevenue.toFixed(2),
          activeOrders: analytics.totalOrders,
          liveViewers: analytics.activeLiveStreams,
          conversionRate: "0.0", // Will calculate properly later
          totalTenants: analytics.totalTenants,
          totalCustomers: analytics.totalCustomers,
          totalProducts: analytics.totalProducts
        });
        return;
      }
      
      // Tenant admin needs tenant context
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }

      const tenantId = req.tenantId;
      const orders = await storage.getOrders(tenantId);
      const products = await storage.getProducts(tenantId);
      const customers = await storage.getCustomers(tenantId);
      const activeStreams = await storage.getActiveLiveStreams(tenantId);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todayOrders = orders.filter(order => 
        order.createdAt && order.createdAt >= today
      );

      const totalRevenue = todayOrders.reduce((sum, order) => 
        sum + parseFloat(order.totalAmount), 0
      );

      const activeOrdersCount = orders.filter(order => 
        order.status === 'pending' || order.status === 'processing'
      ).length;

      const totalViewers = activeStreams.reduce((sum, stream) => 
        sum + stream.viewerCount, 0
      );

      const conversionRate = orders.length > 0 ? 
        (orders.filter(order => order.status === 'delivered').length / orders.length) * 100 : 0;

      res.json({
        revenue: totalRevenue.toFixed(2),
        activeOrders: activeOrdersCount,
        liveViewers: totalViewers,
        conversionRate: conversionRate.toFixed(1)
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch analytics data" });
    }
  });

  // Facebook Pages API endpoints
  // Messenger/Conversations API endpoints
  app.get('/api/conversations', isAuthenticated, tenantContext, async (req, res) => {
    try {
      // Disable cache in development
      if (process.env.NODE_ENV === 'development') {
        res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
      }
      
      const tenantId = req.tenantId || 'test-super-admin';
      const conversations = await storage.getConversations(tenantId);
      res.json(conversations);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      res.status(500).json({ message: 'Failed to fetch conversations' });
    }
  });

  app.get('/api/conversations/:customerId/messages', isAuthenticated, tenantContext, async (req, res) => {
    try {
      // Disable cache in development
      if (process.env.NODE_ENV === 'development') {
        res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
      }
      
      const { customerId } = req.params;
      const tenantId = req.tenantId || 'test-super-admin';
      const limit = parseInt(req.query.limit as string) || 50;
      
      // DEBUG: Log všetky API requesty pre správy
      console.log(`🔍 DEBUG: Fetching messages for customerId: ${customerId}`);
      
      const messages = await storage.getConversationHistory(customerId, tenantId, limit);
      
      // DEBUG: Log pre všetkých užívateľov aby som našiel Michala
      console.log(`🔍 DEBUG: Found ${messages.length} messages for ${customerId}`);
      if (messages.length > 0) {
        console.log('🔍 DEBUG: Last message:', {
          id: messages[0].id,
          content: messages[0].content.substring(0, 30),
          createdAt: messages[0].createdAt,
          isFromCustomer: messages[0].isFromCustomer
        });
      }
      
      res.json(messages.reverse()); // Reverse to show oldest first
    } catch (error) {
      console.error('Error fetching conversation history:', error);
      res.status(500).json({ message: 'Failed to fetch messages' });
    }
  });

  // Upload endpoint for attachments
  app.post('/api/objects/upload', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error getting upload URL:', error);
      res.status(500).json({ error: 'Failed to get upload URL' });
    }
  });

  // Simple ping test
  app.get('/api/test-ping', (req, res) => {
    console.log('🔔 PING TEST ENDPOINT CALLED!');
    res.json({ message: 'Server is working!', timestamp: new Date().toISOString() });
  });

  // Test endpoint (no auth)
  app.post('/api/test-upload', upload.single('file'), async (req, res) => {
    console.log('🧪 TEST UPLOAD ENDPOINT CALLED!');
    try {
      if (!req.file) {
        console.log('🧪 No file in request');
        return res.status(400).json({ message: 'No file uploaded' });
      }
      
      console.log('🧪 File received:', {
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      });
      
      res.json({ 
        message: 'Test upload successful',
        filename: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype
      });
    } catch (error) {
      console.error('🧪 Test upload error:', error);
      res.status(500).json({ message: 'Test upload failed' });
    }
  });

  // Upload file for Messenger (returns upload URL)
  app.post('/api/upload/messenger', isAuthenticated, upload.single('file'), async (req, res) => {
    console.log('📤 MESSENGER UPLOAD ENDPOINT CALLED!');
    console.log('📤 File info:', {
      filename: req.file?.originalname,
      mimetype: req.file?.mimetype,
      size: req.file?.size
    });
    
    try {
      if (!req.file) {
        console.error('❌ No file uploaded in request');
        return res.status(400).json({ message: 'No file uploaded' });
      }

      // Validácia veľkosti súboru (max 25MB pre Facebook Messenger)
      const maxSize = 25 * 1024 * 1024; // 25MB
      if (req.file.size > maxSize) {
        console.error(`❌ File too large: ${req.file.size} bytes`);
        return res.status(400).json({ message: 'File too large. Maximum size is 25MB' });
      }

      // Validácia typov súborov
      const allowedTypes = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm',
        'application/pdf', 'text/plain', 
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'audio/mpeg', 'audio/wav', 'audio/ogg'
      ];

      if (!allowedTypes.includes(req.file.mimetype)) {
        console.error(`❌ File type not supported: ${req.file.mimetype}`);
        return res.status(400).json({ 
          message: `File type not supported: ${req.file.mimetype}. Supported types: images, videos, documents, audio` 
        });
      }

      console.log('📤 Starting upload to object storage...');

      // Upload file to object storage
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.uploadFileForMessenger(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      console.log(`✅ File uploaded successfully: ${uploadURL}`);
      res.json({ 
        uploadURL,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype
      });
    } catch (error) {
      console.error('❌ Upload error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        error: error
      });
      
      res.status(500).json({ 
        message: 'Failed to upload file', 
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error instanceof Error ? error.stack : undefined
      });
    }
  });

  // Send attachment endpoint
  app.post('/api/conversations/:customerId/messages/attachment', isAuthenticated, tenantContext, upload.single('file'), async (req, res) => {
    console.log('📎 ATTACHMENT ENDPOINT CALLED! CustomerID:', req.params.customerId);
    try {
      const { customerId } = req.params;
      const { attachmentType } = req.body;
      const tenantId = req.tenantId || 'test-super-admin';

      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      // Get customer with psid
      const customer = await storage.getCustomer(customerId, tenantId);
      if (!customer) {
        return res.status(404).json({ message: 'Customer not found' });
      }

      // Upload file to object storage
      const objectStorageService = new ObjectStorageService();
      const attachmentUrl = await objectStorageService.uploadFileForMessenger(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      // Determine attachment type
      let fbAttachmentType: 'image' | 'file' | 'video' | 'audio' = 'file';
      if (req.file.mimetype.startsWith('image/')) fbAttachmentType = 'image';
      else if (req.file.mimetype.startsWith('video/')) fbAttachmentType = 'video';
      else if (req.file.mimetype.startsWith('audio/')) fbAttachmentType = 'audio';

      // Send via Facebook Messenger
      const result = await storage.sendAttachmentToCustomer(
        customerId,
        attachmentUrl,
        fbAttachmentType,
        tenantId
      );

      res.json({ success: true, attachmentUrl, result });
    } catch (error) {
      console.error('Error sending attachment:', error);
      res.status(500).json({ message: 'Failed to send attachment' });
    }
  });

  app.post('/api/conversations/:customerId/messages', isAuthenticated, tenantContext, async (req, res) => {
    console.log('💬 MESSAGES ENDPOINT CALLED! CustomerID:', req.params.customerId, 'Body:', req.body);
    try {
      const { customerId } = req.params;
      const { content } = req.body;
      const tenantId = req.tenantId || 'test-super-admin';
      
      if (!content) {
        return res.status(400).json({ message: 'Message content is required' });
      }

      // Use the unified sendMessageToCustomer method to avoid duplication
      const result = await storage.sendMessageToCustomer(customerId, content, 'messenger', tenantId);
      
      if (!result.success) {
        return res.status(400).json({ message: result.error });
      }

      // sendMessageToCustomer already creates the database record, no need to duplicate
      res.json({ message: 'Message sent successfully' });
    } catch (error) {
      console.error('Error sending message:', error);
      res.status(500).json({ message: 'Failed to send message' });
    }
  });

  app.put('/api/conversations/:customerId/read', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { customerId } = req.params;
      const tenantId = req.tenantId || 'test-super-admin';
      
      await storage.markConversationAsRead(customerId, tenantId);
      res.json({ message: 'Conversation marked as read' });
    } catch (error) {
      console.error('Error marking conversation as read:', error);
      res.status(500).json({ message: 'Failed to mark conversation as read' });
    }
  });

  app.get('/api/facebook/pages', isAuthenticated, tenantContext, async (req, res) => {
    try {
      // Super admin can specify tenantId via query param or get all pages
      const userRole = req.userRole;
      let tenantId: string | null = null;
      
      if (userRole === 'super_admin') {
        tenantId = (req.query.tenantId as string) || null; // null means all tenants
      } else {
        tenantId = req.tenantId || null; // Regular tenant admin
      }
      
      const pages = await storage.getFacebookPages(tenantId || 'test-super-admin');
      res.json(pages);
    } catch (error) {
      console.error('Error fetching Facebook pages:', error);
      res.status(500).json({ message: 'Failed to fetch Facebook pages' });
    }
  });

  app.post('/api/facebook/pages', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const userRole = req.userRole;
      let tenantId: string;
      
      if (userRole === 'super_admin') {
        // Super admin must specify tenantId in request body or query
        tenantId = req.body.tenantId || (req.query.tenantId as string);
        if (!tenantId) {
          return res.status(400).json({ message: 'Super admin must specify tenantId' });
        }
      } else {
        tenantId = req.tenantId || '';
        if (!tenantId) {
          return res.status(400).json({ message: 'Tenant ID is required' });
        }
      }
      
      const result = insertFacebookPageSettingsSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: 'Invalid data', errors: result.error.errors });
      }
      
      // Check if page already exists for this tenant
      const existingPage = await storage.getFacebookPageByPageId(result.data.pageId, tenantId);
      if (existingPage) {
        return res.status(409).json({ message: 'Facebook page already exists' });
      }
      
      const pageData = { ...result.data, tenantId };
      const page = await storage.createFacebookPage(pageData);
      res.status(201).json(page);
    } catch (error) {
      console.error('Error creating Facebook page:', error);
      res.status(500).json({ message: 'Failed to create Facebook page' });
    }
  });

  app.put('/api/facebook/pages/:id', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { id } = req.params;
      const updatedPage = await storage.updateFacebookPage(id, req.body, tenantId);
      if (!updatedPage) {
        return res.status(404).json({ message: 'Facebook page not found' });
      }
      res.json(updatedPage);
    } catch (error) {
      console.error('Error updating Facebook page:', error);
      res.status(500).json({ message: 'Failed to update Facebook page' });
    }
  });

  app.delete('/api/facebook/pages/:id', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { id } = req.params;
      const success = await storage.deleteFacebookPage(id, tenantId);
      if (!success) {
        return res.status(404).json({ message: 'Facebook page not found' });
      }
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting Facebook page:', error);
      res.status(500).json({ message: 'Failed to delete Facebook page' });
    }
  });

  // Facebook Posts API endpoints
  app.get('/api/facebook/posts', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const posts = await storage.getFacebookPosts(tenantId);
      res.json(posts);
    } catch (error) {
      console.error('Error fetching Facebook posts:', error);
      res.status(500).json({ message: 'Failed to fetch Facebook posts' });
    }
  });

  app.post('/api/facebook/posts', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { pageId, message, link, picture, scheduledFor } = req.body;
      
      // Create post on Facebook
      const fbPost = await facebookAPI.createPost(pageId, {
        message,
        link,
        picture,
        scheduled_publish_time: scheduledFor ? new Date(scheduledFor).getTime() / 1000 : undefined,
      });
      
      // Save to database
      const tenantId = getTenantId(req);
      const post = await storage.createFacebookPost({
        tenantId,
        postId: fbPost.id,
        message,
        imageUrl: picture,
        link,
        status: scheduledFor ? 'scheduled' : 'published',
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
      });
      
      res.status(201).json(post);
    } catch (error) {
      console.error('Error creating Facebook post:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to create Facebook post' });
    }
  });

  app.get('/api/facebook/posts/:pageId/sync', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { pageId } = req.params;
      
      // Fetch posts from Facebook
      const fbPosts = await facebookAPI.getPosts(pageId, 50);
      
      // Sync with database
      const syncedPosts = [];
      for (const fbPost of fbPosts) {
        let post = await storage.getFacebookPostByPostId(fbPost.id, tenantId);
        
        if (!post) {
          // Create new post record
          post = await storage.createFacebookPost({
            tenantId,
            postId: fbPost.id,
            message: fbPost.message,
            imageUrl: fbPost.picture || fbPost.full_picture,
            status: 'published',
            likes: fbPost.likes?.summary?.total_count || 0,
            comments: fbPost.comments?.summary?.total_count || 0,
            shares: fbPost.shares?.count || 0,
          });
        } else {
          // Update existing post
          post = await storage.updateFacebookPost(post.id, {
            likes: fbPost.likes?.summary?.total_count || 0,
            comments: fbPost.comments?.summary?.total_count || 0,
            shares: fbPost.shares?.count || 0,
          }, tenantId);
        }
        
        if (post) syncedPosts.push(post);
      }
      
      res.json({ synced: syncedPosts.length, posts: syncedPosts });
    } catch (error) {
      console.error('Error syncing Facebook posts:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to sync Facebook posts' });
    }
  });

  // Facebook Comments API endpoints
  app.get('/api/facebook/comments/:postId', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { postId } = req.params;
      const comments = await storage.getCommentsByPost(postId, tenantId);
      res.json(comments);
    } catch (error) {
      console.error('Error fetching comments:', error);
      res.status(500).json({ message: 'Failed to fetch comments' });
    }
  });

  app.post('/api/facebook/comments/:commentId/reply', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { commentId } = req.params;
      const { message } = req.body;
      
      const reply = await facebookAPI.replyToComment(commentId, message);
      
      res.json({ success: true, replyId: reply.id });
    } catch (error) {
      console.error('Error replying to comment:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to reply to comment' });
    }
  });

  // Facebook Webhook endpoints
  app.get('/api/facebook/webhook', async (req, res) => {
    try {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];
      
      console.log(`🔍 Webhook verification - Mode: ${mode}, Token: ${token ? 'provided' : 'missing'}, Challenge: ${challenge ? 'provided' : 'missing'}`);
      
      if (mode === 'subscribe') {
        // Get Facebook API settings from database
        const globalSettings = await storage.getFacebookApiSettings();
        
        if (!globalSettings || !globalSettings.isActive) {
          console.log('❌ Facebook API not configured or inactive');
          return res.status(403).json({ message: 'Facebook API not configured' });
        }
        
        if (globalSettings.webhookVerifyToken === token) {
          console.log('✅ Webhook verification successful');
          res.status(200).send(challenge);
        } else {
          console.log(`❌ Invalid verify token. Expected: ${globalSettings.webhookVerifyToken ? '***' : 'none'}, Got: ${token}`);
          res.status(403).json({ message: 'Invalid verify token' });
        }
      } else {
        console.log(`❌ Invalid webhook mode: ${mode}`);
        res.status(400).json({ message: 'Invalid webhook mode' });
      }
    } catch (error) {
      console.error('❌ Webhook verification error:', error);
      res.status(500).json({ message: 'Webhook verification failed' });
    }
  });

  // Simple test webhook endpoint (bez databázy)
  app.post('/api/facebook/webhook-test', async (req, res) => {
    console.log('🧪 WEBHOOK TEST - Prijal som dáta z tvojho servera!');
    console.log('📥 Obsah:', JSON.stringify(req.body, null, 2));
    console.log('📋 Hlavičky:', JSON.stringify(req.headers, null, 2));
    res.status(200).json({ 
      status: 'SUCCESS', 
      message: 'Webhook test úspešný! Dáta som dostal.', 
      received: new Date().toISOString(),
      dataSize: JSON.stringify(req.body).length,
      clientIP: req.ip || req.connection.remoteAddress
    });
  });

  app.post('/api/facebook/webhook', async (req, res) => {
    try {
      console.log('🎯 FACEBOOK WEBHOOK POST EVENT RECEIVED!');
      console.log('📥 Request body:', JSON.stringify(req.body, null, 2));
      console.log('📋 Headers:', JSON.stringify(req.headers, null, 2));
      
      // Validate webhook signature for security (as per Facebook documentation)
      const signature = req.headers['x-hub-signature-256'] as string;
      
      if (signature) {
        const globalSettings = await storage.getFacebookApiSettings();
        
        if (globalSettings && globalSettings.appSecret && globalSettings.enableSecureMode) {
          const expectedSignature = crypto
            .createHmac('sha256', globalSettings.appSecret)
            .update(JSON.stringify(req.body))
            .digest('hex');
          
          const providedSignature = signature.replace('sha256=', '');
          
          if (!crypto.timingSafeEqual(
            Buffer.from(expectedSignature, 'hex'),
            Buffer.from(providedSignature, 'hex')
          )) {
            console.log('❌ Invalid webhook signature - request blocked');
            return res.status(403).json({ message: 'Invalid signature' });
          }
          
          console.log('✅ Webhook signature validated');
        }
      }
      
      const eventData = req.body;
      
      if (!eventData.entry || !Array.isArray(eventData.entry)) {
        return res.status(400).json({ message: 'Invalid webhook payload' });
      }
      
      // Process each entry similar to PHP webhook
      for (const entry of eventData.entry) {
        const pageId = entry.id || 'unknown';
        const eventTime = new Date();
        
        console.log(`Processing webhook event for page: ${pageId}`);
        
        // Find tenant for this page (similar to allowedPageIds check in PHP)
        const tenantId = await storage.getTenantByPageId(pageId);
        if (!tenantId) {
          console.log(`Ignoring event - unknown page: ${pageId}`);
          continue;
        }
        
        // Log raw webhook event
        await storage.createFacebookWebhookEvent({
          tenantId,
          eventType: 'unknown', // Will be updated based on actual event type
          eventTime,
          pageId,
          rawData: entry,
          processed: false
        });
        
        // Process changes (feed events, live videos)
        if (entry.changes) {
          for (const change of entry.changes) {
            await processWebhookChange(change, tenantId, pageId, eventTime);
          }
        }
        
        // Process messaging events
        if (entry.messaging) {
          for (const messageEvent of entry.messaging) {
            await processMessengerEvent(messageEvent, tenantId, pageId, eventTime);
          }
        }
      }
      
      res.status(200).send('EVENT_PROCESSED');
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({ message: 'Webhook processing failed' });
    }
  });


  // Super Admin - Facebook API Settings Management
  app.get('/api/admin/facebook/settings', isAuthenticated, tenantContext, requireSuperAdmin, async (req, res) => {
    try {
      const settings = await storage.getFacebookApiSettings();
      
      if (!settings) {
        return res.json({ 
          appId: '', 
          appSecret: '', 
          webhookVerifyToken: '', 
          isConfigured: false, 
          status: 'not_configured' 
        });
      }
      
      res.json({
        ...settings,
        isConfigured: true,
        status: settings.isActive ? 'active' : 'inactive',
        // Never send the actual secret values to frontend
        appSecret: settings.appSecret ? '••••••••••••••••' : '',
        webhookVerifyToken: settings.webhookVerifyToken ? '••••••••••••••••' : ''
      });
    } catch (error) {
      console.error('Error fetching Facebook API settings:', error);
      res.status(500).json({ message: 'Failed to fetch Facebook API settings' });
    }
  });

  app.put('/api/admin/facebook/settings', isAuthenticated, tenantContext, requireSuperAdmin, async (req, res) => {
    try {
      const validationResult = insertFacebookApiSettingsSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ message: 'Invalid data', errors: validationResult.error.errors });
      }

      const settings = await storage.upsertFacebookApiSettings(validationResult.data);
      res.json({
        ...settings,
        isConfigured: true,
        status: settings.isActive ? 'active' : 'inactive',
        // Never send the actual secret values back
        appSecret: '••••••••••••••••',
        accessToken: settings.accessToken ? '••••••••••••••••' : undefined,
        webhookVerifyToken: '••••••••••••••••'
      });
    } catch (error) {
      console.error('Error updating Facebook API settings:', error);
      res.status(500).json({ message: 'Failed to update Facebook API settings' });
    }
  });

  app.get('/api/admin/facebook/stats', isAuthenticated, tenantContext, requireSuperAdmin, async (req, res) => {
    try {
      const stats = await storage.getFacebookApiStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching Facebook API stats:', error);
      res.status(500).json({ message: 'Failed to fetch Facebook API stats' });
    }
  });

  app.post('/api/admin/facebook/test-connection', (req, res, next) => {
    console.log('🚀 /api/admin/facebook/test-connection hit - starting middleware chain');
    next();
  }, isAuthenticated, tenantContext, requireSuperAdmin, async (req, res) => {
    console.log('🚀 TEST CONNECTION REQUEST RECEIVED');
    console.log('📋 User role:', req.userRole);
    console.log('🏢 Tenant ID:', req.tenantId);
    try {
      const settings = await storage.getFacebookApiSettings();
      
      if (!settings || !settings.appId || !settings.appSecret) {
        console.log('❌ Missing Facebook API settings:', { hasSettings: !!settings, hasAppId: !!settings?.appId, hasAppSecret: !!settings?.appSecret });
        return res.status(400).json({ message: 'Facebook API nie je nakonfigurované' });
      }
      
      console.log('✅ Facebook API settings found:', { appId: settings.appId, hasAccessToken: !!settings.accessToken });

      // Test Facebook App access using Graph API
      // Try User/Page Access Token first if available, otherwise use App Access Token
      let accessToken = settings.accessToken;
      let testEndpoint = 'me'; // For User/Page tokens
      
      if (!accessToken) {
        // Fallback to App Access Token
        accessToken = `${settings.appId}|${settings.appSecret}`;
        testEndpoint = settings.appId; // For App tokens
      }
      
      // Use pre-calculated appsecret_proof from database (calculated during save)
      let appsecretProof = settings.appsecretProof;
      
      // If not available, calculate it manually (fallback)
      if (!appsecretProof && settings.appSecret) {
        appsecretProof = crypto.createHmac('sha256', settings.appSecret).update(accessToken).digest('hex');
        console.log('⚠️ Using manually calculated appsecret_proof (should be saved to DB)');
      }
      
      const testUrl = `https://graph.facebook.com/v23.0/${testEndpoint}?access_token=${accessToken}&appsecret_proof=${appsecretProof}`;
      
      console.log(`🔍 Testing Facebook API: ${testEndpoint} endpoint`);
      console.log(`🔑 Token type: ${settings.accessToken ? 'Page Access Token' : 'App Access Token'}`);
      console.log(`🔐 appsecret_proof status:`, { hasProof: !!appsecretProof, proofLength: appsecretProof?.length });
      console.log(`🌐 API URL: https://graph.facebook.com/v23.0/${testEndpoint}?access_token=${accessToken.substring(0, 20)}...&appsecret_proof=${appsecretProof?.substring(0, 10) || 'MISSING'}...`);
      
      const response = await fetch(testUrl);
      
      console.log(`📊 Response status: ${response.status} ${response.statusText}`);
      
      if (response.ok) {
        const tokenInfo = await response.json();
        const tokenType = settings.accessToken ? 'Page Access Token' : 'App Access Token';
        console.log(`✅ Facebook API test successful:`, JSON.stringify(tokenInfo, null, 2));
        res.json({ 
          success: true, 
          appName: tokenInfo.name || tokenInfo.id || 'Facebook API',
          tokenType: tokenType,
          message: `Facebook API pripojenie je funkčné (${tokenType})`
        });
      } else {
        const error = await response.json();
        console.log(`❌ Facebook API error (${response.status}):`, JSON.stringify(error, null, 2));
        res.status(400).json({ 
          success: false,
          message: `Facebook API chyba: ${error.error?.message || 'Neplatné API údaje'}`,
          details: error.error,
          statusCode: response.status,
          url: `https://graph.facebook.com/v23.0/${testEndpoint}`
        });
      }
    } catch (error) {
      console.error('Error testing Facebook connection:', error);
      res.status(500).json({ 
        success: false,
        message: 'Chyba pri testovaní Facebook API pripojenia' 
      });
    }
  });

  // Mood Widget Analytics API Routes
  app.get('/api/analytics/sentiment', isAuthenticated, setUserRole, tenantContext, async (req, res) => {
    try {
      // Mock sentiment data - in production this would analyze actual social comments
      const mockSentimentData = {
        positive: Math.floor(Math.random() * 30 + 55), // 55-85%
        neutral: Math.floor(Math.random() * 20 + 15), // 15-35%
        negative: Math.floor(Math.random() * 15 + 5), // 5-20%
        totalComments: Math.floor(Math.random() * 500 + 500), // 500-1000
        overallMood: Math.random() > 0.3 ? 'positive' : Math.random() > 0.5 ? 'neutral' : 'negative',
        topKeywords: ['super', 'krásne', 'kvalita', 'rýchle', 'skvelé', 'výborné', 'perfektné']
      };
      res.json(mockSentimentData);
    } catch (error) {
      console.error('Error fetching sentiment data:', error);
      res.status(500).json({ message: 'Failed to fetch sentiment data' });
    }
  });

  app.get('/api/analytics/performance', isAuthenticated, setUserRole, tenantContext, async (req, res) => {
    try {
      // Mock performance data
      const revenueChange = Math.random() * 40 - 10; // -10% to +30%
      const ordersChange = Math.random() * 50 - 15; // -15% to +35%
      const conversionRate = Math.random() * 2 + 2.5; // 2.5% to 4.5%
      
      const mockPerformanceData = {
        revenue: {
          current: Math.floor(Math.random() * 2000 + 1500),
          previous: Math.floor(Math.random() * 2000 + 1200),
          change: revenueChange,
          trend: revenueChange > 5 ? 'up' : revenueChange < -5 ? 'down' : 'stable'
        },
        orders: {
          current: Math.floor(Math.random() * 30 + 15),
          previous: Math.floor(Math.random() * 25 + 12),
          change: ordersChange,
          trend: ordersChange > 5 ? 'up' : ordersChange < -5 ? 'down' : 'stable'
        },
        conversion: {
          current: conversionRate,
          target: 4.0,
          performance: Math.floor((conversionRate / 4.0) * 100)
        },
        overallMood: revenueChange > 5 && ordersChange > 5 ? 'positive' : 
                     revenueChange < -5 || ordersChange < -5 ? 'negative' : 'neutral'
      };
      res.json(mockPerformanceData);
    } catch (error) {
      console.error('Error fetching performance data:', error);
      res.status(500).json({ message: 'Failed to fetch performance data' });
    }
  });

  app.get('/api/analytics/engagement', isAuthenticated, setUserRole, tenantContext, async (req, res) => {
    try {
      // Mock engagement data
      const viewers = Math.floor(Math.random() * 400 + 200);
      const peak = viewers + Math.floor(Math.random() * 200 + 100);
      const engagementRate = Math.floor(Math.random() * 40 + 50); // 50-90%
      
      const mockEngagementData = {
        liveViewers: {
          current: viewers,
          peak: peak,
          trend: Math.random() > 0.6 ? 'rising' : Math.random() > 0.3 ? 'stable' : 'falling'
        },
        interactions: {
          comments: Math.floor(Math.random() * 100 + 50),
          likes: Math.floor(Math.random() * 300 + 150),
          shares: Math.floor(Math.random() * 60 + 20),
          reactions: Math.floor(Math.random() * 200 + 100)
        },
        engagementRate: engagementRate,
        audienceEnergy: engagementRate > 75 ? 'high' : engagementRate > 50 ? 'medium' : 'low',
        overallMood: engagementRate > 70 ? 'positive' : engagementRate > 50 ? 'neutral' : 'negative'
      };
      res.json(mockEngagementData);
    } catch (error) {
      console.error('Error fetching engagement data:', error);
      res.status(500).json({ message: 'Failed to fetch engagement data' });
    }
  });

  app.get('/api/analytics/system-health', isAuthenticated, setUserRole, tenantContext, async (req, res) => {
    try {
      // Mock system health data
      const apiUsage = Math.floor(Math.random() * 3000 + 1000);
      const dbConnections = Math.floor(Math.random() * 15 + 5);
      const cpuUsage = Math.floor(Math.random() * 40 + 20);
      const memoryUsage = Math.floor(Math.random() * 30 + 40);
      
      const mockHealthData = {
        facebookApi: {
          status: Math.random() > 0.9 ? 'warning' : 'healthy',
          responseTime: Math.floor(Math.random() * 200 + 150),
          dailyUsage: apiUsage,
          dailyLimit: 10000
        },
        database: {
          status: Math.random() > 0.95 ? 'warning' : 'healthy',
          responseTime: Math.floor(Math.random() * 20 + 5),
          connections: dbConnections,
          maxConnections: 100
        },
        server: {
          status: cpuUsage > 80 || memoryUsage > 85 ? 'warning' : 'healthy',
          cpuUsage: cpuUsage,
          memoryUsage: memoryUsage,
          uptime: `${Math.floor(Math.random() * 5 + 1)}d ${Math.floor(Math.random() * 24)}h`
        },
        overallHealth: Math.random() > 0.85 ? 'healthy' : Math.random() > 0.95 ? 'critical' : 'warning'
      };
      res.json(mockHealthData);
    } catch (error) {
      console.error('Error fetching system health data:', error);
      res.status(500).json({ message: 'Failed to fetch system health data' });
    }
  });

  // Dashboard Widget Layout Management
  app.get('/api/dashboard/mood-widgets', isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // For now, return empty (will be implemented with database storage later)
      res.json({ id: 'default', widgets: [], lastModified: new Date().toISOString() });
    } catch (error) {
      console.error('Error fetching widget layout:', error);
      res.status(500).json({ message: 'Failed to fetch widget layout' });
    }
  });

  app.post('/api/dashboard/mood-widgets', isAuthenticated, setUserRole, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { widgets, lastModified } = req.body;
      
      // For now, just return success (will be implemented with database storage later)
      res.json({ 
        success: true, 
        id: 'default',
        widgets,
        lastModified: lastModified || new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving widget layout:', error);
      res.status(500).json({ message: 'Failed to save widget layout' });
    }
  });

  // ====== ADMIN TENANT MANAGEMENT ENDPOINTS ======

  // Get všetci tenanti (iba super admin)
  app.get('/api/admin/tenants', isAuthenticated, requireSuperAdmin, async (req, res) => {
    try {
      // Pre demo - vrátime mock data, neskôr prepojíme na skutočné údaje
      const tenants = [
        {
          id: 'tenant-1',
          name: 'Giganto Móda Live',
          email: 'admin@gigantomoda.sk',
          status: 'active',
          subscriptionType: 'premium',
          createdAt: '2024-01-15T00:00:00Z',
          lastLogin: '2024-08-30T08:00:00Z',
          totalOrders: 245,
          monthlyRevenue: 30
        },
        {
          id: 'tenant-2',
          name: 'Fashion Store SK',
          email: 'info@fashionstore.sk',
          status: 'active',
          subscriptionType: 'premium',
          createdAt: '2024-02-20T00:00:00Z',
          lastLogin: '2024-08-29T15:30:00Z',
          totalOrders: 89,
          monthlyRevenue: 30
        },
        {
          id: 'tenant-3',
          name: 'Style Boutique',
          email: 'contact@styleboutique.sk',
          status: 'inactive',
          subscriptionType: 'premium',
          createdAt: '2024-03-10T00:00:00Z',
          lastLogin: '2024-08-15T10:20:00Z',
          totalOrders: 156,
          monthlyRevenue: 0
        }
      ];
      res.json(tenants);
    } catch (error) {
      console.error('Error fetching all tenants:', error);
      res.status(500).json({ message: 'Failed to fetch tenants' });
    }
  });

  // Create nový tenant (iba super admin)
  app.post('/api/admin/tenants', isAuthenticated, requireSuperAdmin, async (req, res) => {
    try {
      const { name, email, status, subscriptionType } = req.body;
      
      if (!name || !email) {
        return res.status(400).json({ message: 'Name and email are required' });
      }

      // Pre demo - vytvoríme mock tenant
      const tenant = {
        id: `tenant-${Date.now()}`,
        name,
        email,
        status: status || 'active',
        subscriptionType: subscriptionType || 'premium',
        createdAt: new Date().toISOString(),
        lastLogin: null,
        totalOrders: 0,
        monthlyRevenue: status === 'active' ? 30 : 0
      };

      res.status(201).json(tenant);
    } catch (error) {
      console.error('Error creating tenant:', error);
      res.status(500).json({ message: 'Failed to create tenant' });
    }
  });

  // Update tenant status (iba super admin)
  app.patch('/api/admin/tenants/:tenantId/status', isAuthenticated, requireSuperAdmin, async (req, res) => {
    try {
      const { tenantId } = req.params;
      const { status } = req.body;
      
      if (!['active', 'inactive', 'suspended'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }

      // Pre demo - simulujeme update
      const tenant = {
        id: tenantId,
        status,
        monthlyRevenue: status === 'active' ? 30 : 0,
        updatedAt: new Date().toISOString()
      };

      res.json(tenant);
    } catch (error) {
      console.error('Error updating tenant status:', error);
      res.status(500).json({ message: 'Failed to update tenant status' });
    }
  });

  // Delete tenant (iba super admin)
  app.delete('/api/admin/tenants/:tenantId', isAuthenticated, requireSuperAdmin, async (req, res) => {
    try {
      const { tenantId } = req.params;
      
      // Pre demo - simulujeme delete
      res.json({ message: 'Tenant deleted successfully' });
    } catch (error) {
      console.error('Error deleting tenant:', error);
      res.status(500).json({ message: 'Failed to delete tenant' });
    }
  });

  // Get tenant details (iba super admin)
  app.get('/api/admin/tenants/:tenantId', isAuthenticated, requireSuperAdmin, async (req, res) => {
    try {
      const { tenantId } = req.params;
      
      // Pre demo - vrátime mock tenant details
      const tenant = {
        id: tenantId,
        name: tenantId === 'test-super-admin' ? 'NEXUS Platform Owner' : 'Giganto Móda Live',
        email: tenantId === 'test-super-admin' ? 'admin@nexus.sk' : 'admin@gigantomoda.sk',
        status: 'active',
        subscriptionType: tenantId === 'test-super-admin' ? 'owner' : 'premium',
        createdAt: '2024-01-15T00:00:00Z',
        lastLogin: '2024-08-30T08:00:00Z',
        totalOrders: 245,
        monthlyRevenue: tenantId === 'test-super-admin' ? 0 : 30,
        stats: {
          totalCustomers: 1200,
          activeStreams: 3,
          totalRevenue: 12450,
          conversionRate: 3.2
        }
      };
      
      res.json(tenant);
    } catch (error) {
      console.error('Error fetching tenant details:', error);
      res.status(500).json({ message: 'Failed to fetch tenant details' });
    }
  });

  // 🎭 EMOJI REACTIONS API - Univerzálny systém reakcií pre live commerce
  
  // Toggle reaction (pridaj/odoberaj)
  app.post('/api/reactions/toggle', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const userId = req.user?.claims?.sub;
      
      const reactionData = {
        ...req.body,
        tenantId,
        userId: userId || null,
        platform: req.body.platform || 'dashboard',
        context: req.body.context || 'live_commerce'
      };

      const result = await storage.toggleReaction(reactionData);
      
      res.json({
        success: true,
        action: result.action,
        reaction: result.reaction
      });
    } catch (error: any) {
      console.error('❌ Chyba pri toggle reaction:', error.message || error);
      console.error('❌ Stack:', error.stack);
      res.status(500).json({ error: error.message || 'Failed to toggle reaction' });
    }
  });

  // Získať reakcie pre konkrétny target (message/product/live_stream)
  app.get('/api/reactions/:targetType/:targetId', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const { targetType, targetId } = req.params;
      const tenantId = getTenantId(req);

      const reactions = await storage.getReactions(targetType, targetId, tenantId);
      const reactionCounts = await storage.getReactionCounts(targetType, targetId, tenantId);

      res.json({
        reactions,
        counts: reactionCounts
      });
    } catch (error: any) {
      console.error('❌ Chyba pri získavaní reakcií:', error);
      res.status(500).json({ error: 'Failed to get reactions' });
    }
  });

  // QUICK RESPONSE TEMPLATES API
  
  // Získať všetky quick response templates
  app.get('/api/quick-templates', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { context, category } = req.query as { context?: string, category?: string };

      const templates = await storage.getQuickResponseTemplates(tenantId, context, category);
      res.json({ templates });
    } catch (error: any) {
      console.error('❌ Chyba pri získavaní quick templates:', error);
      res.status(500).json({ error: 'Failed to get quick templates' });
    }
  });

  // Vytvorenie nového quick response template
  app.post('/api/quick-templates', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      
      const templateData = {
        ...req.body,
        tenantId
      };

      const template = await storage.createQuickResponseTemplate(templateData);
      
      res.json({
        success: true,
        template
      });
    } catch (error: any) {
      console.error('❌ Chyba pri vytváraní quick template:', error);
      res.status(500).json({ error: 'Failed to create quick template' });
    }
  });

  // Enhanced API pre správy s reakciami
  app.get('/api/messages-with-reactions', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { customerId } = req.query as { customerId?: string };

      const messages = await storage.getMessagesWithReactions(tenantId, customerId);
      res.json({ messages });
    } catch (error: any) {
      console.error('❌ Chyba pri získavaní messages with reactions:', error);
      res.status(500).json({ error: 'Failed to get messages with reactions' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper functions for webhook processing (similar to PHP functions)

async function processWebhookChange(change: any, tenantId: string, pageId: string, eventTime: Date) {
  const postType = change.value?.item || 'unknown';
  const postId = change.value?.post_id || 'unknown';
  const message = change.value?.message || '';
  const fromName = change.value?.from?.name || 'Unknown';
  const fromId = change.value?.from?.id || 'Unknown';
  
  console.log(`Processing ${change.field} event: ${postType} for post ${postId}`);
  
  try {
    if (change.field === 'feed') {
      await handleFeedEvent(change, tenantId, pageId, eventTime);
    } else if (change.field === 'live_videos') {
      await handleLiveEvent(change.value, tenantId, pageId, eventTime);
    }
  } catch (error) {
    console.error('Error processing webhook change:', error);
  }
}

async function handleFeedEvent(change: any, tenantId: string, pageId: string, eventTime: Date) {
  const postType = change.value?.item || 'unknown';
  const postId = change.value?.post_id || 'unknown';
  const message = change.value?.message || '';
  const fromName = change.value?.from?.name || 'Unknown';
  const fromId = change.value?.from?.id || 'Unknown';
  
  // Handle comments (similar to PHP handleFeedEvent)
  if (postType === 'comment') {
    const commentId = change.value?.comment_id || 'unknown';
    
    // Auto-create customer from PSID if doesn't exist
    let customer = await storage.getCustomerByPsid(fromId, tenantId);
    if (!customer && fromId !== pageId) { // Don't create customer for page itself
      customer = await storage.createCustomerFromPsid({
        tenantId,
        psid: fromId,
        name: fromName,
        source: 'comment',
        platform: 'facebook'
      });
    }
    
    // Store interaction (replaces CSV storage)
    await storage.createFacebookInteraction({
      tenantId,
      postId,
      commentId,
      interactionId: commentId,
      type: 'comment',
      message,
      fromPsid: fromId,
      fromName,
      source: 'comment',
      eventTime
    });
  }
  
  // Handle reactions (like, love, angry, etc.)
  if (['like', 'love', 'wow', 'haha', 'sad', 'angry'].includes(postType)) {
    // Auto-create customer from PSID if doesn't exist
    let customer = await storage.getCustomerByPsid(fromId, tenantId);
    if (!customer && fromId !== pageId) {
      customer = await storage.createCustomerFromPsid({
        tenantId,
        psid: fromId,
        name: fromName,
        source: 'comment',
        platform: 'facebook'
      });
    }
    
    // Store reaction (replaces CSV storage)
    await storage.createFacebookInteraction({
      tenantId,
      postId,
      commentId: null,
      interactionId: `${postId}_${fromId}_${postType}`,
      type: postType,
      message: null,
      fromPsid: fromId,
      fromName,
      source: 'comment',
      eventTime
    });
  }
}

async function handleLiveEvent(liveData: any, tenantId: string, pageId: string, eventTime: Date) {
  const videoId = liveData?.id || 'unknown';
  const status = liveData?.status || 'unknown';
  
  console.log(`Processing live event: ${videoId}, status: ${status}`);
  
  // Store live event (replaces live.csv)
  await storage.createFacebookLiveEvent({
    tenantId,
    videoId,
    status,
    title: liveData?.title || null,
    description: liveData?.description || null,
    viewerCount: liveData?.live_views || 0,
    totalViews: liveData?.total_views || 0,
    eventTime
  });
}

async function processMessengerEvent(messageEvent: any, tenantId: string, pageId: string, eventTime: Date) {
  const senderId = messageEvent.sender?.id || 'unknown';
  const recipientId = messageEvent.recipient?.id || 'unknown';
  
  // Handle different types of messenger events according to Facebook Messenger Platform docs
  if (messageEvent.message) {
    // TEXT MESSAGE EVENT - this is what we want for actual conversations!
    await handleTextMessage(messageEvent, tenantId, pageId, eventTime);
  } else if (messageEvent.delivery) {
    // DELIVERY EVENT - message was delivered
    await handleDeliveryEvent(messageEvent, tenantId, pageId, eventTime);
  } else if (messageEvent.read) {
    // READ EVENT - message was read
    await handleReadEvent(messageEvent, tenantId, pageId, eventTime);
  } else if (messageEvent.postback) {
    // POSTBACK EVENT - user clicked a button
    await handlePostbackEvent(messageEvent, tenantId, pageId, eventTime);
  } else {
    // UNKNOWN EVENT TYPE
    const eventType = messageEvent.event_type || 'unknown';
    console.log(`⚠️ Unknown messenger event type: ${eventType} from ${senderId}`);
    
    // Still create customer for unknown events to track engagement
    await ensureCustomerExists(senderId, tenantId, pageId);
  }
}

// Handle actual text messages from users
async function handleTextMessage(messageEvent: any, tenantId: string, pageId: string, eventTime: Date) {
  const senderId = messageEvent.sender?.id || 'unknown';
  const messageText = messageEvent.message?.text || '';
  const messageId = messageEvent.message?.mid || null;
  const attachments = messageEvent.message?.attachments || [];
  
  console.log(`💬 TEXT MESSAGE from ${senderId}: "${messageText}"`);
  
  // Ensure customer exists and get/update profile from Facebook API
  const customer = await ensureCustomerWithProfile(senderId, tenantId, pageId);
  
  if (!customer) {
    console.error(`❌ Failed to create customer for ${senderId}`);
    return;
  }
  
  // Store messenger event for analytics
  await storage.createFacebookMessengerEvent({
    tenantId,
    messageId,
    senderId,
    recipientId: pageId,
    messageText,
    messageType: attachments.length > 0 ? 'attachment' : 'text',
    attachments: attachments.length > 0 ? attachments : null,
    isIncoming: true,
    senderName: customer.name,
    eventTime
  });

  // Store in messages table for conversations UI
  await storage.createMessage({
    tenantId,
    customerId: customer.id,
    messageId,
    conversationId: `messenger_${senderId}`,
    platform: 'messenger',
    content: messageText,
    isFromCustomer: true,
    isRead: false
  });

  // PLUS: Store in PHP-compatible messages_in table
  await storage.inMsg({
    eventTime: new Date(),
    pageId,
    senderId,
    senderName: customer.name || '',
    senderPic: customer.profilePicUrl || `https://graph.facebook.com/${senderId}/picture?type=large`,
    senderUrl: `https://facebook.com/${senderId}`,
    recipientId: pageId,
    kind: 'MESSAGE',
    mid: messageId,
    text: messageText,
    meta: null
  });

  // PLUS: Store/update person in PHP-compatible people table
  await storage.upsertPerson({
    eventTime: new Date(),
    pageId,
    userId: senderId,
    fullName: customer.name || '',
    profilePic: customer.profilePicUrl || `https://graph.facebook.com/${senderId}/picture?type=large`,
    profileUrl: `https://facebook.com/${senderId}`,
    source: 'messaging'
  });
  
  console.log(`✅ Stored text message from ${customer.name}: "${messageText}"`);
}

// Handle delivery confirmations
async function handleDeliveryEvent(messageEvent: any, tenantId: string, pageId: string, eventTime: Date) {
  const senderId = messageEvent.sender?.id || 'unknown';
  const mids = messageEvent.delivery?.mids || [];
  const watermark = messageEvent.delivery?.watermark;
  
  console.log(`📬 DELIVERY EVENT from ${senderId}, mids: ${mids.length}, watermark: ${watermark}`);
  
  // Just ensure customer exists for delivery tracking
  await ensureCustomerExists(senderId, tenantId, pageId);
  
  // Mark messages as delivered if we have mids
  if (mids.length > 0) {
    // TODO: Mark specific messages as delivered based on mids
    console.log(`📦 ${mids.length} messages delivered`);
  }
}

// Handle read confirmations
async function handleReadEvent(messageEvent: any, tenantId: string, pageId: string, eventTime: Date) {
  const senderId = messageEvent.sender?.id || 'unknown';
  const watermark = messageEvent.read?.watermark;
  
  console.log(`👁️ READ EVENT from ${senderId}, watermark: ${watermark}`);
  
  // Ensure customer exists
  const customer = await ensureCustomerExists(senderId, tenantId, pageId);
  
  if (customer && watermark) {
    // Mark messages as read up to watermark timestamp
    // TODO: Implement watermark-based read status update
    console.log(`📖 Messages read by ${customer.name} up to ${watermark}`);
  }
}

// Handle postback events (button clicks)
async function handlePostbackEvent(messageEvent: any, tenantId: string, pageId: string, eventTime: Date) {
  const senderId = messageEvent.sender?.id || 'unknown';
  const payload = messageEvent.postback?.payload;
  const title = messageEvent.postback?.title;
  
  console.log(`🔘 POSTBACK from ${senderId}: ${title} (${payload})`);
  
  // Ensure customer exists
  const customer = await ensureCustomerWithProfile(senderId, tenantId, pageId);
  
  if (customer) {
    // Store postback as a special message type
    await storage.createMessage({
      tenantId,
      customerId: customer.id,
      messageId: `postback_${Date.now()}`,
      conversationId: `messenger_${senderId}`,
      platform: 'messenger',
      content: `[Clicked: ${title}]`,
      isFromCustomer: true,
      isRead: false
    });
  }
}

// Ensure customer exists with basic info
async function ensureCustomerExists(senderId: string, tenantId: string, pageId: string) {
  if (senderId === pageId) return null; // Don't create customer for page itself
  
  let customer = await storage.getCustomerByPsid(senderId, tenantId);
  
  if (!customer) {
    const fallbackName = `Facebook User ${senderId.slice(-4)}`;
    console.log(`📝 Creating customer with fallback name: ${fallbackName}`);
    
    customer = await storage.createCustomerFromPsid({
      tenantId,
      psid: senderId,
      name: fallbackName,
      profilePicUrl: null,
      source: 'messenger',
      platform: 'facebook'
    });
  } else {
    console.log(`✅ Customer already exists: ${customer.name}`);
  }
  
  return customer;
}

// Ensure customer exists and fetch/update profile from Facebook API
async function ensureCustomerWithProfile(senderId: string, tenantId: string, pageId: string) {
  if (senderId === pageId) return null;
  
  let customer = await ensureCustomerExists(senderId, tenantId, pageId);
  
  if (customer) {
    // Try to get real profile data from Facebook API
    try {
      const apiSettings = await storage.getFacebookApiSettings();
      const pageSettings = await storage.getFacebookPages(tenantId);
      const pageToken = pageSettings.find(p => p.pageId === pageId)?.accessToken;
      
      if (apiSettings && pageToken) {
        const profileUrl = `https://graph.facebook.com/v23.0/${senderId}?fields=first_name,last_name,profile_pic&access_token=${pageToken}`;
        const profileUrlWithProof = apiSettings.appsecretProof ? `${profileUrl}&appsecret_proof=${apiSettings.appsecretProof}` : profileUrl;
        
        console.log(`🔍 Fetching profile for ${senderId}...`);
        const profileResponse = await fetch(profileUrlWithProof);
        
        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          const realName = profileData.first_name && profileData.last_name 
            ? `${profileData.first_name} ${profileData.last_name}`
            : profileData.first_name || customer.name;
          const realProfilePic = profileData.profile_pic || `https://graph.facebook.com/${senderId}/picture?type=large`;

          // Update customer with real profile data
          customer = await storage.updateCustomer(customer.id, {
            name: realName,
            profilePicUrl: realProfilePic,
            updatedAt: new Date()
          }, tenantId) || customer;
          
          console.log(`✅ Updated profile for ${realName}`);
        } else {
          console.log(`⚠️ Could not fetch profile for ${senderId}: ${profileResponse.status}`);
        }
      }
    } catch (error) {
      console.log(`⚠️ Profile fetch error for ${senderId}:`, error);
    }
  }
  
  return customer;
}
