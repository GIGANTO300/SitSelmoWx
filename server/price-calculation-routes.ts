import type { Express } from "express";
import { priceCalculationService } from "./price-calculation-service";
import { isAuthenticated } from "./replitAuth";
import { z } from "zod";

const calculatePriceSchema = z.object({
  productId: z.string(),
  customerCountryCode: z.string().length(2), // ISO 2-letter code
  quantity: z.number().positive().optional().default(1),
  unitPriceOverride: z.number().positive().optional(),
});

const calculateInvoiceSchema = z.object({
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().positive(),
    unitPrice: z.number().positive().optional(),
  })),
  customerCountryCode: z.string().length(2),
  defaultTaxRuleGroupId: z.string().optional(),
});

export function registerPriceCalculationRoutes(app: Express) {
  
  /**
   * Vypočíta cenu produktu pre konkrétneho zákazníka
   * POST /api/pricing/calculate
   */
  app.post("/api/pricing/calculate", isAuthenticated, async (req, res) => {
    try {
      const { productId, customerCountryCode, quantity, unitPriceOverride } = calculatePriceSchema.parse(req.body);
      
      // Získaj product pricing
      const productPricing = await priceCalculationService.getProductPricing(productId);
      
      if (!productPricing) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      // Override unit price ak je zadaná
      if (unitPriceOverride) {
        productPricing.price = unitPriceOverride;
      }
      
      // Vypočítaj cenu pre zákazníka
      const calculation = await priceCalculationService.calculatePriceForCustomer(
        productPricing,
        customerCountryCode
        // TODO: pridať defaultTaxRuleGroupId z tenant nastavení
      );
      
      // Aplikuj množstvo
      const result = {
        ...calculation,
        quantity,
        totalPriceWithoutTax: calculation.priceWithoutTax * quantity,
        totalTaxAmount: calculation.taxAmount * quantity,
        totalPriceWithTax: calculation.priceWithTax * quantity,
      };
      
      console.log(`💰 Price calculation: ${productId} for ${customerCountryCode} = ${result.totalPriceWithTax.toFixed(2)}€`);
      res.json(result);
      
    } catch (error) {
      console.error("❌ Error calculating price:", error);
      res.status(500).json({ message: "Failed to calculate price" });
    }
  });

  /**
   * Vypočíta fakturačné riadky pre objednávku
   * POST /api/pricing/invoice-lines
   */
  app.post("/api/pricing/invoice-lines", isAuthenticated, async (req, res) => {
    try {
      const { items, customerCountryCode, defaultTaxRuleGroupId } = calculateInvoiceSchema.parse(req.body);
      
      const invoiceLines = await priceCalculationService.calculateInvoiceLines(
        items,
        customerCountryCode,
        defaultTaxRuleGroupId
      );
      
      // Spočítaj totaly
      const totals = invoiceLines.reduce((acc, line) => ({
        subtotal: acc.subtotal + line.lineTotal,
        totalTax: acc.totalTax + line.taxAmount,
        total: acc.total + line.lineTotalWithTax,
      }), { subtotal: 0, totalTax: 0, total: 0 });
      
      const result = {
        invoiceLines,
        totals,
        customerCountryCode,
        currency: 'EUR', // TODO: získaj z tenant nastavení
      };
      
      console.log(`🧾 Invoice calculated: ${invoiceLines.length} items, total: ${totals.total.toFixed(2)}€`);
      res.json(result);
      
    } catch (error) {
      console.error("❌ Error calculating invoice lines:", error);
      res.status(500).json({ message: "Failed to calculate invoice lines" });
    }
  });

  /**
   * Konvertuje cenu medzi "display price" a "price without tax"
   * POST /api/pricing/convert
   */
  app.post("/api/pricing/convert", isAuthenticated, async (req, res) => {
    try {
      const { price, taxRate, direction } = z.object({
        price: z.number().positive(),
        taxRate: z.number().min(0).max(1), // 0.21 = 21%
        direction: z.enum(['to_display', 'to_without_tax']),
      }).parse(req.body);
      
      let result;
      if (direction === 'to_display') {
        // Z "cena bez DPH" na "display price"
        result = {
          inputPrice: price,
          inputType: 'price_without_tax',
          outputPrice: priceCalculationService.calculateDisplayPrice(price, taxRate),
          outputType: 'display_price',
          taxRate: taxRate,
          taxAmount: price * taxRate,
        };
      } else {
        // Z "display price" na "cena bez DPH"
        const priceWithoutTax = priceCalculationService.calculatePriceWithoutTax(price, taxRate);
        result = {
          inputPrice: price,
          inputType: 'display_price',
          outputPrice: priceWithoutTax,
          outputType: 'price_without_tax',
          taxRate: taxRate,
          taxAmount: price - priceWithoutTax,
        };
      }
      
      res.json(result);
      
    } catch (error) {
      console.error("❌ Error converting price:", error);
      res.status(500).json({ message: "Failed to convert price" });
    }
  });

  /**
   * Získa cenové informácie produktu
   * GET /api/pricing/product/:id
   */
  app.get("/api/pricing/product/:id", isAuthenticated, async (req, res) => {
    try {
      const productPricing = await priceCalculationService.getProductPricing(req.params.id);
      
      if (!productPricing) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      res.json(productPricing);
      
    } catch (error) {
      console.error("❌ Error getting product pricing:", error);
      res.status(500).json({ message: "Failed to get product pricing" });
    }
  });

  console.log("💰 Price Calculation API routes registered");
}