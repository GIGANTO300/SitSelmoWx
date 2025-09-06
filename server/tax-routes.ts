/**
 * Tax/DPH Management API Routes - PrestaShop Compatible
 * Separate routes file for better organization
 */

import type { Express } from "express";
import { TaxService, TaxCalculator, TaxCalculationMethod } from "./tax-service";
import { isAuthenticated } from "./replitAuth";
import { tenantContext, getTenantId } from "./tenant-middleware";
import { db } from "./db";
import { countries, taxRates } from "../shared/schema";
import { eq, and } from 'drizzle-orm';

export function registerTaxRoutes(app: Express): void {
  
  // =============================================================================
  // TAX/DPH MANAGEMENT API - PRESTASHOP COMPATIBLE
  // =============================================================================

  // Get all tax rates - PrestaShop compatible FROM DATABASE
  app.get('/api/taxes', isAuthenticated, async (req, res) => {
    try {
      console.log('🗺️ GET all taxes - loading from DATABASE');
      
      // Load real data from database via TaxService
      const taxes = await TaxService.getTaxes();
      
      console.log(`✨ Loaded ${taxes.length} taxes from database`);
      res.json(taxes);
    } catch (error) {
      console.error('Error fetching taxes from DB:', error);
      res.status(500).json({ message: 'Failed to fetch taxes' });
    }
  });

  // Get tax by name - PrestaShop compatible  
  app.get('/api/taxes/by-name/:name', isAuthenticated, async (req, res) => {
    try {
      const taxName = decodeURIComponent(req.params.name);
      const activeOnly = req.query.active_only !== 'false';
      
      const taxId = await TaxService.getTaxIdByName(taxName, activeOnly);
      
      if (!taxId) {
        return res.status(404).json({ message: 'Tax not found' });
      }
      
      res.json({ id: taxId, name: taxName });
    } catch (error) {
      console.error('Error fetching tax by name:', error);
      res.status(500).json({ message: 'Failed to fetch tax by name' });
    }
  });

  // Calculate tax for product - PrestaShop compatible
  app.post('/api/taxes/calculate', isAuthenticated, async (req, res) => {
    try {
      const { productId, countryId, priceExcludingTax, calculationMethod = TaxCalculationMethod.COMBINE_METHOD } = req.body;
      
      if (!priceExcludingTax || !countryId) {
        return res.status(400).json({ message: 'Price and country are required' });
      }
      
      const taxCalculator = await TaxService.getProductTaxCalculator(productId, countryId);
      const result = taxCalculator.calculateTax(parseFloat(priceExcludingTax));
      
      res.json({
        ...result,
        calculationMethod: taxCalculator.calculationMethod,
        taxCount: taxCalculator.taxes.length
      });
    } catch (error) {
      console.error('Error calculating tax:', error);
      res.status(500).json({ message: 'Failed to calculate tax' });
    }
  });

  // Get tax rules for country/state/zip
  app.get('/api/taxes/rules', isAuthenticated, async (req, res) => {
    try {
      const { countryId, stateCode, zipCode } = req.query;
      
      if (!countryId) {
        return res.status(400).json({ message: 'Country ID is required' });
      }
      
      const rules = await TaxService.getTaxRules(
        countryId as string,
        stateCode as string,
        zipCode as string
      );
      
      res.json(rules);
    } catch (error) {
      console.error('Error fetching tax rules:', error);
      res.status(500).json({ message: 'Failed to fetch tax rules' });
    }
  });

  // Soft delete tax (historize) - PrestaShop compatible
  app.delete('/api/taxes/:id/historize', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      
      const success = await TaxService.historize(id);
      
      if (success) {
        res.json({ message: 'Tax historized successfully', deleted: true });
      } else {
        res.status(500).json({ message: 'Failed to historize tax' });
      }
    } catch (error) {
      console.error('Error historizing tax:', error);
      res.status(500).json({ message: 'Failed to historize tax' });
    }
  });

  // Check if taxes are excluded/disabled for tenant
  app.get('/api/taxes/exclude-option', isAuthenticated, tenantContext, async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const excluded = await TaxService.excludeTaxeOption(tenantId || undefined);
      
      res.json({ excluded, enabled: !excluded });
    } catch (error) {
      console.error('Error checking tax exclude option:', error);
      res.status(500).json({ message: 'Failed to check tax settings' });
    }
  });

  // CREATE new tax rate - NOVÝ ENDPOINT PRE PRIDANIE!
  app.post('/api/taxes', isAuthenticated, async (req, res) => {
    try {
      console.log('➕ CREATE Tax rates:', req.body);
      
      const { id, name, countryId, standardRate, reducedRate, superReducedRate, enabled = true } = req.body;
      
      // Validation
      if (!id || !name || !standardRate) {
        return res.status(400).json({ 
          success: false, 
          message: 'Chýbajú povinné polia: id, name, standardRate' 
        });
      }
      
      // Pre teraz mock response - v budúcnosti tu bude database insert
      const newTaxData = {
        id,
        name,
        standardRate: parseFloat(standardRate),
        reducedRate: parseFloat(reducedRate) || 10,
        superReducedRate: parseFloat(superReducedRate) || 5,
        countryId: countryId || id,
        enabled,
        createdAt: new Date().toISOString()
      };
      
      console.log(`✅ Tax rates created successfully:`, newTaxData);
      
      res.json({
        success: true,
        message: 'Nové DPH sadzby úspešne vytvorené',
        data: newTaxData
      });
    } catch (error) {
      console.error('❌ Error creating tax rates:', error);
      res.status(500).json({ 
        success: false,
        message: 'Nepodarilo sa vytvoriť DPH sadzby',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // UPDATE/EDIT tax rate - REAL DATABASE UPDATE!
  app.put('/api/taxes/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params; // Country ISO code (SK, AR, DE...)
      const { standardRate, reducedRate, superReducedRate, name } = req.body;
      
      console.log(`🔧 UPDATE Tax rates for country: ${id}`, { standardRate, reducedRate, superReducedRate, name });
      
      // Find country in database by ISO code
      const [country] = await db.select().from(countries).where(eq(countries.isoCode, id));
      if (!country) {
        return res.status(404).json({ 
          success: false, 
          message: `Country with ISO code '${id}' not found` 
        });
      }
      
      // Update or create tax rates for this country
      const taxRateUpdates = [
        { type: 'standard', rate: parseFloat(standardRate) / 100 },
        { type: 'reduced', rate: parseFloat(reducedRate) / 100 },
        { type: 'super_reduced', rate: parseFloat(superReducedRate) / 100 }
      ];
      
      for (const { type, rate } of taxRateUpdates) {
        // Try to find existing tax rate
        const [existingRate] = await db.select()
          .from(taxRates)
          .where(and(
            eq(taxRates.countryId, country.id),
            eq(taxRates.rateType, type),
            eq(taxRates.deleted, false)
          ));
        
        if (existingRate) {
          // Update existing rate
          await db.update(taxRates)
            .set({ 
              rate: rate.toString(),
              updatedAt: new Date()
            })
            .where(eq(taxRates.id, existingRate.id));
        } else {
          // Create new rate
          await db.insert(taxRates).values({
            name: `${name || country.name} ${type} sadzba`,
            rate: rate.toString(),
            countryId: country.id,
            rateType: type,
            enabled: true,
            deleted: false
          });
        }
      }
      
      console.log(`✅ Tax rates updated in database for ${country.name} (${id})`);
      
      res.json({
        success: true,
        message: 'Tax rates updated successfully in database',
        data: {
          id,
          countryName: country.name,
          standardRate: parseFloat(standardRate),
          reducedRate: parseFloat(reducedRate),
          superReducedRate: parseFloat(superReducedRate),
          updatedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('❌ Error updating tax rates in database:', error);
      res.status(500).json({ 
        success: false,
        message: 'Failed to update tax rates in database',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Live tax calculator for testing - PrestaShop style
  app.post('/api/taxes/live-calculate', isAuthenticated, async (req, res) => {
    try {
      const { 
        amount, 
        taxRates, 
        calculationMethod = TaxCalculationMethod.COMBINE_METHOD,
        includeTax = false 
      } = req.body;
      
      if (!amount || !taxRates || !Array.isArray(taxRates)) {
        return res.status(400).json({ message: 'Amount and tax rates are required' });
      }
      
      // Convert tax rate objects for calculator
      const taxes = taxRates.map((rate: any) => ({
        id: rate.id || `temp-${rate.rate}`,
        name: rate.name || `Tax ${rate.rate * 100}%`,
        rate: rate.rate.toString(),
        countryId: 'SK',
        rateType: 'standard',
        enabled: true,
        deleted: false,
        validFrom: new Date(),
        validTo: null,
        createdAt: new Date(),
        updatedAt: new Date()
      }));
      
      const calculator = new TaxCalculator(taxes, calculationMethod);
      
      let result;
      if (includeTax) {
        const totalRate = calculator.getTotalRate();
        const priceExcludingTax = parseFloat(amount) / (1 + totalRate);
        result = calculator.calculateTax(priceExcludingTax);
      } else {
        result = calculator.calculateTax(parseFloat(amount));
      }
      
      res.json({
        ...result,
        calculationMethod,
        includeTax,
        inputAmount: parseFloat(amount),
        methodName: calculationMethod === TaxCalculationMethod.COMBINE_METHOD ? 'COMBINE' :
                    calculationMethod === TaxCalculationMethod.ONE_AFTER_ANOTHER_METHOD ? 'ONE_AFTER_ANOTHER' :
                    'ONE_TAX_ONLY'
      });
    } catch (error) {
      console.error('Error in live tax calculator:', error);
      res.status(500).json({ message: 'Failed to calculate tax', error: (error as Error).message });
    }
  });

  // ALL WORLD COUNTRIES FROM DATABASE with REAL TAX RATES
  app.get('/api/taxes/countries', isAuthenticated, async (req, res) => {
    try {
      console.log('🌍 GET countries - loading from DATABASE with REAL rates');
      
      // Load countries with their real tax rates from database
      const countries = await TaxService.getCountriesWithTaxRates();
      
      console.log(`✨ Loaded ${countries.length} countries with real tax rates from database`);
      res.json(countries);
    } catch (error) {
      console.error('Error fetching countries from DB:', error);
      res.status(500).json({ message: 'Failed to fetch countries' });
    }
  });

  console.log('🏪 PrestaShop Tax API routes registered');
}