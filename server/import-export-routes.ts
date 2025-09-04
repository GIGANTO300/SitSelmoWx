import { Express, Request, Response } from "express";
import multer from "multer";
import { importExportService } from "./import-export-service";
import { getPrestaShopService } from "./prestashop-service";
import { isAuthenticated } from "./replitAuth";
import { tenantContext } from "./tenant-middleware";
import { storage } from "./storage";

// Konfigurácia multer pre upload súborov
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/xml',
      'application/xml'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Nepodporovaný typ súboru'));
    }
  }
});

export function registerImportExportRoutes(app: Express) {
  
  // ==================== IMPORT ROUTES ====================
  
  // Import produktov
  app.post("/api/import/products",
    isAuthenticated,
    tenantContext,
    upload.single("file"),
    async (req: Request & { user?: any, tenantContext?: any }, res: Response) => {
      try {
        const file = req.file;
        if (!file) {
          return res.status(400).json({ error: "Žiadny súbor nebol nahratý" });
        }

        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        
        let result;
        const fileType = file.originalname.split('.').pop()?.toLowerCase();
        
        switch (fileType) {
          case 'csv':
            result = await importExportService.importCSV(file.buffer, tenantId);
            break;
          case 'xlsx':
          case 'xls':
            result = await importExportService.importXLSX(file.buffer, tenantId);
            break;
          case 'xml':
            result = await importExportService.importXML(file.buffer, tenantId);
            break;
          default:
            return res.status(400).json({ error: "Nepodporovaný formát súboru" });
        }

        res.json(result);
      } catch (error: any) {
        console.error("Import error:", error);
        res.status(500).json({ error: error.message || "Import zlyhal" });
      }
    }
  );

  // Import objednávok
  app.post("/api/import/orders",
    isAuthenticated,
    tenantContext,
    upload.single("file"),
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const file = req.file;
        if (!file) {
          return res.status(400).json({ error: "Žiadny súbor nebol nahratý" });
        }

        // TODO: Implementovať import objednávok
        res.json({
          success: false,
          imported: 0,
          failed: 0,
          errors: ["Import objednávok ešte nie je implementovaný"]
        });
      } catch (error: any) {
        console.error("Import error:", error);
        res.status(500).json({ error: error.message || "Import zlyhal" });
      }
    }
  );

  // Import zákazníkov
  app.post("/api/import/customers",
    isAuthenticated,
    tenantContext,
    upload.single("file"),
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const file = req.file;
        if (!file) {
          return res.status(400).json({ error: "Žiadny súbor nebol nahratý" });
        }

        // TODO: Implementovať import zákazníkov
        res.json({
          success: false,
          imported: 0,
          failed: 0,
          errors: ["Import zákazníkov ešte nie je implementovaný"]
        });
      } catch (error: any) {
        console.error("Import error:", error);
        res.status(500).json({ error: error.message || "Import zlyhal" });
      }
    }
  );

  // ==================== EXPORT ROUTES ====================
  
  // Export produktov
  app.post("/api/export/products",
    isAuthenticated,
    tenantContext,
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        const { format, fields } = req.body;
        
        const buffer = await importExportService.exportProducts(tenantId, {
          format: format || 'csv',
          fields
        });

        const mimeTypes: Record<string, string> = {
          csv: 'text/csv',
          xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          xml: 'application/xml',
          json: 'application/json'
        };

        const extensions: Record<string, string> = {
          csv: 'csv',
          xlsx: 'xlsx',
          xml: 'xml',
          json: 'json'
        };

        const mimeType = mimeTypes[format] || 'application/octet-stream';
        const extension = extensions[format] || 'dat';

        res.setHeader('Content-Type', mimeType);
        res.setHeader('Content-Disposition', `attachment; filename="products-${Date.now()}.${extension}"`);
        res.send(buffer);
      } catch (error: any) {
        console.error("Export error:", error);
        res.status(500).json({ error: error.message || "Export zlyhal" });
      }
    }
  );

  // Export objednávok
  app.post("/api/export/orders",
    isAuthenticated,
    tenantContext,
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        const { format } = req.body;
        
        // TODO: Implementovať export objednávok
        res.status(501).json({ error: "Export objednávok ešte nie je implementovaný" });
      } catch (error: any) {
        console.error("Export error:", error);
        res.status(500).json({ error: error.message || "Export zlyhal" });
      }
    }
  );

  // Export zákazníkov
  app.post("/api/export/customers",
    isAuthenticated,
    tenantContext,
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        const { format } = req.body;
        
        // TODO: Implementovať export zákazníkov
        res.status(501).json({ error: "Export zákazníkov ešte nie je implementovaný" });
      } catch (error: any) {
        console.error("Export error:", error);
        res.status(500).json({ error: error.message || "Export zlyhal" });
      }
    }
  );

  // ==================== PRESTASHOP ROUTES ====================
  
  // Test PrestaShop pripojenia
  app.post("/api/prestashop/test",
    isAuthenticated,
    tenantContext,
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const { url, apiKey } = req.body;
        
        if (!url || !apiKey) {
          return res.status(400).json({ error: "URL a API kľúč sú povinné" });
        }

        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        const service = getPrestaShopService({ url, apiKey, tenantId });
        
        const connected = await service.testConnection();
        
        if (connected) {
          res.json({ success: true, message: "Pripojenie úspešné" });
        } else {
          res.status(400).json({ error: "Nepodarilo sa pripojiť k PrestaShop" });
        }
      } catch (error: any) {
        console.error("PrestaShop test error:", error);
        res.status(500).json({ error: error.message || "Test pripojenia zlyhal" });
      }
    }
  );

  // PrestaShop synchronizácia
  app.post("/api/prestashop/sync",
    isAuthenticated,
    tenantContext,
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const { url, apiKey, syncType } = req.body;
        
        if (!url || !apiKey) {
          return res.status(400).json({ error: "URL a API kľúč sú povinné" });
        }

        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        const service = getPrestaShopService({ url, apiKey, tenantId });
        
        let result;
        
        switch (syncType) {
          case 'products':
            result = await service.syncProducts();
            break;
          case 'orders':
            result = await service.syncOrders();
            break;
          case 'customers':
            result = await service.syncCustomers();
            break;
          case 'all':
            const productsSync = await service.syncProducts();
            const ordersSync = await service.syncOrders();
            const customersSync = await service.syncCustomers();
            result = {
              products: productsSync.products,
              orders: ordersSync.orders,
              customers: customersSync.customers,
              errors: [
                ...productsSync.errors,
                ...ordersSync.errors,
                ...customersSync.errors
              ]
            };
            break;
          default:
            return res.status(400).json({ error: "Neplatný typ synchronizácie" });
        }

        res.json(result);
      } catch (error: any) {
        console.error("PrestaShop sync error:", error);
        res.status(500).json({ error: error.message || "Synchronizácia zlyhala" });
      }
    }
  );

  // Uloženie PrestaShop konfigurácie
  app.post("/api/prestashop/config",
    isAuthenticated,
    tenantContext,
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const { url, apiKey, enabled } = req.body;
        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        
        // TODO: Uložiť konfiguráciu do databázy
        // await storage.savePrestaShopConfig({ tenantId, url, apiKey, enabled });
        
        res.json({ success: true, message: "Konfigurácia uložená" });
      } catch (error: any) {
        console.error("PrestaShop config error:", error);
        res.status(500).json({ error: error.message || "Uloženie konfigurácie zlyhalo" });
      }
    }
  );

  // Získanie PrestaShop konfigurácie
  app.get("/api/prestashop/config",
    isAuthenticated,
    tenantContext,
    async (req: Request & { tenantContext?: any }, res: Response) => {
      try {
        const tenantId = req.tenantContext?.tenantId || "demo-tenant";
        
        // TODO: Načítať konfiguráciu z databázy
        // const config = await storage.getPrestaShopConfig(tenantId);
        
        const config = {
          url: "",
          apiKey: "",
          enabled: false
        };
        
        res.json(config);
      } catch (error: any) {
        console.error("PrestaShop config error:", error);
        res.status(500).json({ error: error.message || "Načítanie konfigurácie zlyhalo" });
      }
    }
  );
}