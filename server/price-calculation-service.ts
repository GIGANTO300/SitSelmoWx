import { db } from "./db";
import { products, taxRuleGroups, taxRules, countries, taxRates, productTaxes, taxCategories } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { taxRuleGroupsService } from "./tax-rule-groups-service";

export interface PriceCalculationResult {
  // Originálna cena produktu (display price)
  displayPrice: number;
  
  // Prepočítané ceny
  priceWithoutTax: number;
  taxAmount: number;
  priceWithTax: number;
  
  // Tax info
  taxRate: number;
  taxRateType: string;
  appliedTaxRule?: any;
  
  // Krajina info
  customerCountry: string;
  customerCountryCode: string;
}

export interface ProductPricing {
  // Základné ceny produktu
  price: number; // Display price (cena s DPH pre predvolenú krajinu)
  wholesalePrice?: number;
  unitPrice?: number;
  livePrice?: number;
  
  // Tax Rule Group assignment
  taxRuleGroupId?: string;
}

export class PriceCalculationService {
  
  /**
   * Vypočíta cenu produktu pre konkrétneho zákazníka podľa jeho krajiny
   * 
   * @param productPricing - Cenové informácie o produkte
   * @param customerCountryCode - ISO kód krajiny zákazníka (SK, DE, FR...)
   * @param defaultTaxRuleGroupId - Predvolená Tax Rule Group ak produkt nemá priradenú
   * @returns Detailné informácie o cene a DPH
   */
  async calculatePriceForCustomer(
    productPricing: ProductPricing,
    customerCountryCode: string,
    defaultTaxRuleGroupId?: string
  ): Promise<PriceCalculationResult> {
    
    const taxRuleGroupId = productPricing.taxRuleGroupId || defaultTaxRuleGroupId;
    
    if (!taxRuleGroupId) {
      // Ak nie je Tax Rule Group, použij cenu bez DPH prepočtu
      return {
        displayPrice: productPricing.price,
        priceWithoutTax: productPricing.price,
        taxAmount: 0,
        priceWithTax: productPricing.price,
        taxRate: 0,
        taxRateType: 'none',
        customerCountry: customerCountryCode,
        customerCountryCode: customerCountryCode,
      };
    }

    try {
      // Použij Tax Rule Groups service na výpočet DPH
      const calculation = await taxRuleGroupsService.calculateTaxForProduct(
        productPricing.price,
        taxRuleGroupId,
        customerCountryCode
      );

      return {
        displayPrice: productPricing.price,
        priceWithoutTax: calculation.priceWithoutTax,
        taxAmount: calculation.taxAmount,
        priceWithTax: calculation.priceWithTax,
        taxRate: calculation.taxRate,
        taxRateType: calculation.appliedRule?.taxRateType || 'standard',
        appliedTaxRule: calculation.appliedRule,
        customerCountry: calculation.appliedRule?.countryName || customerCountryCode,
        customerCountryCode: customerCountryCode,
      };
      
    } catch (error) {
      console.error("❌ Error calculating price for customer:", error);
      
      // Fallback - vráť pôvodnú cenu bez zmeny
      return {
        displayPrice: productPricing.price,
        priceWithoutTax: productPricing.price,
        taxAmount: 0,
        priceWithTax: productPricing.price,
        taxRate: 0,
        taxRateType: 'fallback',
        customerCountry: customerCountryCode,
        customerCountryCode: customerCountryCode,
      };
    }
  }

  /**
   * Získa cenové informácie produktu vrátane Tax Rule Group
   */
  async getProductPricing(productId: string): Promise<ProductPricing | null> {
    // Získaj základné informácie o produkte
    const [product] = await db
      .select({
        price: products.price,
        wholesalePrice: products.wholesalePrice,
        unitPrice: products.unitPrice,
        livePrice: products.livePrice,
      })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product) {
      return null;
    }

    // Získaj Tax Rule Group pre tento produkt z productTaxes tabuľky
    const [productTax] = await db
      .select({
        taxRuleGroupId: productTaxes.taxRuleGroupId,
        taxCategoryId: productTaxes.taxCategoryId,
      })
      .from(productTaxes)
      .where(eq(productTaxes.productId, productId))
      .limit(1);

    let taxRuleGroupId = productTax?.taxRuleGroupId;

    // Ak produkt nemá priradený Tax Rule Group, skús získať z kategórie
    if (!taxRuleGroupId && productTax?.taxCategoryId) {
      const [category] = await db
        .select({
          defaultTaxRuleGroupId: taxCategories.defaultTaxRuleGroupId,
        })
        .from(taxCategories)
        .where(eq(taxCategories.id, productTax.taxCategoryId))
        .limit(1);
      
      taxRuleGroupId = category?.defaultTaxRuleGroupId;
    }

    return {
      price: Number(product.price),
      wholesalePrice: product.wholesalePrice ? Number(product.wholesalePrice) : undefined,
      unitPrice: product.unitPrice ? Number(product.unitPrice) : undefined,
      livePrice: product.livePrice ? Number(product.livePrice) : undefined,
      taxRuleGroupId: taxRuleGroupId || undefined,
    };
  }

  /**
   * Prepočíta cenu z "display price" (cena s DPH) na cenu bez DPH
   * 
   * @param displayPrice - Zobrazovaná cena (s DPH)
   * @param taxRate - DPH sadzba (0.21 = 21%)
   * @returns Cena bez DPH
   */
  calculatePriceWithoutTax(displayPrice: number, taxRate: number): number {
    return displayPrice / (1 + taxRate);
  }

  /**
   * Prepočíta cenu z "cena bez DPH" na "display price" (s DPH)
   * 
   * @param priceWithoutTax - Cena bez DPH
   * @param taxRate - DPH sadzba (0.21 = 21%)
   * @returns Display price (s DPH)
   */
  calculateDisplayPrice(priceWithoutTax: number, taxRate: number): number {
    return priceWithoutTax * (1 + taxRate);
  }

  /**
   * Vytvorí fakturačné riadky s prepočítanými cenami podľa krajiny zákazníka
   */
  async calculateInvoiceLines(
    items: Array<{
      productId: string;
      quantity: number;
      unitPrice?: number; // Override unit price ak je potrebné
    }>,
    customerCountryCode: string,
    defaultTaxRuleGroupId?: string
  ): Promise<Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    taxAmount: number;
    lineTotalWithTax: number;
    taxRate: number;
    taxRateType: string;
  }>> {
    
    const invoiceLines = [];
    
    for (const item of items) {
      // Získaj product pricing
      const productPricing = await this.getProductPricing(item.productId);
      
      if (!productPricing) {
        console.warn(`⚠️ Product ${item.productId} not found for invoice calculation`);
        continue;
      }
      
      // Použij override unit price ak je zadaná
      const effectivePrice = item.unitPrice || productPricing.price;
      
      // Vypočítaj cenu pre zákazníka
      const calculation = await this.calculatePriceForCustomer(
        { ...productPricing, price: effectivePrice },
        customerCountryCode,
        defaultTaxRuleGroupId
      );
      
      // Vytvor fakturačný riadok
      const lineTotal = calculation.priceWithoutTax * item.quantity;
      const taxAmount = calculation.taxAmount * item.quantity;
      const lineTotalWithTax = calculation.priceWithTax * item.quantity;
      
      invoiceLines.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: calculation.priceWithoutTax,
        lineTotal,
        taxAmount,
        lineTotalWithTax,
        taxRate: calculation.taxRate,
        taxRateType: calculation.taxRateType,
      });
    }
    
    return invoiceLines;
  }
}

export const priceCalculationService = new PriceCalculationService();