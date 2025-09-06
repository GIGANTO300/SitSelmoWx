/**
 * PrestaShop-compatible Tax Service for TypeScript/Node.js
 * Based on: prestashop/classes/tax/Tax.php and TaxCalculator.php
 */

import { eq, and } from "drizzle-orm";
import { db } from "./db";
import { 
  taxRates, 
  taxRules, 
  taxRuleGroups, 
  taxCategories,
  countries,
  type TaxRate,
  type TaxRule,
  type TaxRuleGroup 
} from "@shared/schema";

// PrestaShop compatible tax calculation methods
export enum TaxCalculationMethod {
  ONE_TAX_ONLY_METHOD = 0,
  COMBINE_METHOD = 1,        // 100€ * (10% + 15%) = sum taxes
  ONE_AFTER_ANOTHER_METHOD = 2 // (100€ * 10%) * 15% = sequential
}

/**
 * TaxCalculator - PrestaShop compatible tax calculator
 * Based on: prestashop/classes/tax/TaxCalculator.php
 */
export class TaxCalculator {
  public taxes: TaxRate[];
  public calculationMethod: TaxCalculationMethod;

  constructor(
    taxes: TaxRate[] = [],
    calculationMethod: TaxCalculationMethod = TaxCalculationMethod.COMBINE_METHOD
  ) {
    // Sanity check - validate tax objects
    for (const tax of taxes) {
      if (!tax || !tax.id || typeof tax.rate !== 'string') {
        throw new Error('Invalid Tax Object');
      }
    }

    this.taxes = taxes;
    this.calculationMethod = calculationMethod;
  }

  /**
   * Get total tax rate for price calculation
   * @returns number - combined tax rate (e.g., 0.2 for 20%)
   */
  public getTotalRate(): number {
    if (this.taxes.length === 0) {
      return 0;
    }

    switch (this.calculationMethod) {
      case TaxCalculationMethod.ONE_TAX_ONLY_METHOD:
        return parseFloat(this.taxes[0].rate);

      case TaxCalculationMethod.COMBINE_METHOD:
        return this.taxes.reduce((total, tax) => {
          return total + parseFloat(tax.rate);
        }, 0);

      case TaxCalculationMethod.ONE_AFTER_ANOTHER_METHOD:
        // Apply taxes one after another: (1 + tax1) * (1 + tax2) - 1
        return this.taxes.reduce((multiplier, tax) => {
          return multiplier * (1 + parseFloat(tax.rate));
        }, 1) - 1;

      default:
        return 0;
    }
  }

  /**
   * Calculate tax amount for given price
   * @param priceExcludingTax - base price without tax
   * @returns object with tax details
   */
  public calculateTax(priceExcludingTax: number): {
    taxAmount: number;
    priceIncludingTax: number;
    totalRate: number;
    appliedTaxes: { name: string; rate: number; amount: number }[];
  } {
    const totalRate = this.getTotalRate();
    const taxAmount = priceExcludingTax * totalRate;
    const priceIncludingTax = priceExcludingTax + taxAmount;

    const appliedTaxes = this.taxes.map(tax => ({
      name: tax.name,
      rate: parseFloat(tax.rate),
      amount: priceExcludingTax * parseFloat(tax.rate)
    }));

    return {
      taxAmount,
      priceIncludingTax,
      totalRate,
      appliedTaxes
    };
  }
}

/**
 * TaxService - PrestaShop compatible tax service
 * Based on: prestashop/classes/tax/Tax.php methods
 */
export class TaxService {
  
  /**
   * Get all available taxes (PrestaShop: Tax::getTaxes())
   * @param activeOnly - filter only active taxes (default: true)
   * @returns Promise<TaxRate[]>
   */
  public static async getTaxes(activeOnly: boolean = true): Promise<TaxRate[]> {
    const conditions = [
      eq(taxRates.deleted, false) // PrestaShop: WHERE deleted != 1
    ];

    if (activeOnly) {
      conditions.push(eq(taxRates.enabled, true)); // PrestaShop: AND active = 1
    }

    return await db.select()
      .from(taxRates)
      .where(and(...conditions))
      .orderBy(taxRates.name); // PrestaShop: ORDER BY name ASC
  }

  /**
   * Get tax ID by name (PrestaShop: Tax::getTaxIdByName())
   * @param taxName - name of the tax to find
   * @param activeOnly - filter only active taxes
   * @returns Promise<string | null>
   */
  public static async getTaxIdByName(taxName: string, activeOnly: boolean = true): Promise<string | null> {
    const conditions = [
      eq(taxRates.name, taxName),
      eq(taxRates.deleted, false)
    ];

    if (activeOnly) {
      conditions.push(eq(taxRates.enabled, true));
    }

    const tax = await db.select({ id: taxRates.id })
      .from(taxRates)
      .where(and(...conditions))
      .limit(1);

    return tax.length > 0 ? tax[0].id : null;
  }

  /**
   * Check if tax is used in orders (PrestaShop: Tax::isUsed())
   * @param taxId - tax ID to check
   * @returns Promise<boolean>
   */
  public static async isUsed(taxId: string): Promise<boolean> {
    // TODO: Check in order_detail_tax equivalent when we have order system
    // For now, return false as placeholder
    return false;
  }

  /**
   * Soft delete tax (PrestaShop: Tax::historize())
   * If tax is used, mark as deleted instead of removing
   * @param taxId - tax ID to historize
   * @returns Promise<boolean>
   */
  public static async historize(taxId: string): Promise<boolean> {
    const isInUse = await this.isUsed(taxId);
    
    if (isInUse) {
      // PrestaShop behavior: mark as deleted if used
      await db.update(taxRates)
        .set({ deleted: true })
        .where(eq(taxRates.id, taxId));
      return true;
    } else {
      // Can be safely deleted (not implemented for safety)
      await db.update(taxRates)
        .set({ deleted: true })
        .where(eq(taxRates.id, taxId));
      return true;
    }
  }

  /**
   * Get tax rules for specific country/state/zip
   * @param countryId - country ID
   * @param stateCode - optional state code
   * @param zipCode - optional zip code
   * @returns Promise<TaxRule[]>
   */
  public static async getTaxRules(
    countryId: string,
    stateCode?: string,
    zipCode?: string
  ): Promise<TaxRule[]> {
    const conditions = [
      eq(taxRules.countryId, countryId),
      eq(taxRules.deleted, false)
    ];

    if (stateCode) {
      conditions.push(eq(taxRules.stateCode, stateCode));
    }

    // TODO: Add zip code range checking logic
    // PrestaShop checks: zipcode_from <= zipCode <= zipcode_to

    return await db.select()
      .from(taxRules)
      .where(and(...conditions))
      .orderBy(taxRules.priority); // Higher priority first
  }

  /**
   * Get product tax rate for specific address
   * Similar to PrestaShop: Tax::getProductEcotaxRate()
   * @param productId - product ID
   * @param countryId - country for tax calculation
   * @returns Promise<TaxCalculator>
   */
  public static async getProductTaxCalculator(
    productId: string,
    countryId: string
  ): Promise<TaxCalculator> {
    // 1. Get product's tax category
    // 2. Get tax rules for country
    // 3. Get applicable tax rates
    // 4. Return TaxCalculator with rates

    // For now, return Slovak standard VAT as example
    const slovakVat = await db.select()
      .from(taxRates)
      .where(and(
        eq(taxRates.countryId, countryId),
        eq(taxRates.rateType, "standard"),
        eq(taxRates.enabled, true),
        eq(taxRates.deleted, false)
      ))
      .limit(1);

    const taxes = slovakVat.length > 0 ? slovakVat : [];
    return new TaxCalculator(taxes, TaxCalculationMethod.COMBINE_METHOD);
  }

  /**
   * Check if taxes are excluded/disabled
   * @param tenantId - tenant ID for settings
   * @returns Promise<boolean>
   */
  public static async excludeTaxeOption(tenantId?: string): Promise<boolean> {
    // TODO: Check tenant tax settings
    // PrestaShop: !Configuration::get('PS_TAX')
    return false; // Taxes enabled by default
  }

  /**
   * Get countries with their actual tax rates from database
   * @returns Promise<Country[]> with real tax data
   */
  public static async getCountriesWithTaxRates(): Promise<any[]> {
    try {
      console.log('🔍 TaxService.getCountriesWithTaxRates - loading from DB');
      
      // Load world countries with their actual tax rates from database
      const { WORLD_COUNTRIES } = await import('./world-countries.js');
      const taxes = await this.getTaxes();
      
      // Merge countries with their actual tax rates from DB
      const countriesWithRealRates = WORLD_COUNTRIES.map(country => {
        // Find tax rate for this country from database by countryId
        const countryTaxes = taxes.filter(tax => {
          // Match by countryId (UUID from database) with country ID from WORLD_COUNTRIES
          const matchesCountryId = tax.countryId === country.id;
          // Fallback: match by ISO code in tax name (SK, DE, FR...)
          const matchesIsoCode = tax.name?.includes(country.isoCode);
          
          return matchesCountryId || matchesIsoCode;
        });
        
        console.log(`🔍 Country ${country.isoCode} (${country.id}): found ${countryTaxes.length} tax rates`);
        
        const standardRate = countryTaxes.find(t => t.rateType === 'standard')?.rate || country.standardTaxRate;
        const reducedRate = countryTaxes.find(t => t.rateType === 'reduced')?.rate || 0.10;
        const superReducedRate = countryTaxes.find(t => t.rateType === 'super_reduced')?.rate || 0.05;
        
        return {
          id: country.id,
          name: country.name,
          isoCode: country.isoCode, 
          flag: country.flag,
          enabled: country.enabled,
          // Convert decimal to percentage (0.20 -> 20)
          standardRate: parseFloat((standardRate * 100).toFixed(1)),
          reducedRate: parseFloat((reducedRate * 100).toFixed(1)),
          superReducedRate: parseFloat((superReducedRate * 100).toFixed(1)),
          taxName: country.taxName,
          lastUpdated: new Date().toISOString()
        };
      });
      
      console.log(`✨ Merged ${countriesWithRealRates.length} countries with real tax rates from DB`);
      return countriesWithRealRates;
      
    } catch (error) {
      console.error('❌ Error in getCountriesWithTaxRates:', error);
      
      // Fallback to mock data if database fails
      const { WORLD_COUNTRIES } = await import('./world-countries.js');
      return WORLD_COUNTRIES.map(country => ({
        ...country,
        standardRate: country.standardTaxRate,
        reducedRate: 10,
        superReducedRate: 5,
        lastUpdated: new Date().toISOString()
      }));
    }
  }
}

export default TaxService;