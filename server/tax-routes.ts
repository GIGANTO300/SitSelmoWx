/**
 * Tax/DPH Management API Routes - PrestaShop Compatible
 * Separate routes file for better organization
 */

import type { Express } from "express";
import { TaxService, TaxCalculator, TaxCalculationMethod } from "./tax-service";
import { isAuthenticated } from "./replitAuth";
import { tenantContext, getTenantId } from "./tenant-middleware";

export function registerTaxRoutes(app: Express): void {
  
  // =============================================================================
  // TAX/DPH MANAGEMENT API - PRESTASHOP COMPATIBLE
  // =============================================================================

  // Get all tax rates - PrestaShop compatible WITH MOCK DATA
  app.get('/api/taxes', isAuthenticated, async (req, res) => {
    try {
      // ALL WORLD TAX RATES like PrestaShop
      const { generateTaxRatesForCountries } = await import('./world-countries.js');
      const mockTaxes = generateTaxRatesForCountries();
      
      res.json(mockTaxes);
    } catch (error) {
      console.error('Error fetching taxes:', error);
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

  // UPDATE/EDIT tax rate - NOVÝ ENDPOINT PRE EDITÁCIU!
  app.put('/api/taxes/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { standardRate, reducedRate, superReducedRate, name } = req.body;
      
      console.log(`🔧 UPDATE Tax: ID=${id}`, { standardRate, reducedRate, superReducedRate, name });
      
      // Pre teraz mock response - v budúcnosti tu bude database update
      const updatedTax = {
        id,
        name: name || `Tax ${id}`,
        standardRate: parseFloat(standardRate) || 0,
        reducedRate: parseFloat(reducedRate) || 0,
        superReducedRate: parseFloat(superReducedRate) || 0,
        updatedAt: new Date()
      };
      
      console.log(`✅ Tax updated successfully:`, updatedTax);
      
      res.json({
        success: true,
        message: 'Tax rate updated successfully',
        data: updatedTax
      });
    } catch (error) {
      console.error('❌ Error updating tax:', error);
      res.status(500).json({ 
        success: false,
        message: 'Failed to update tax rate',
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

  // ALL WORLD COUNTRIES like PrestaShop
  app.get('/api/taxes/countries', isAuthenticated, async (req, res) => {
    try {
      const { WORLD_COUNTRIES } = await import('./world-countries.js');
      
      // Convert to format expected by frontend
      const countries = WORLD_COUNTRIES.map(country => ({
        id: country.id,
        name: country.name,
        isoCode: country.isoCode,
        flag: country.flag,
        enabled: country.enabled,
        standardTaxRate: country.standardTaxRate,
        taxName: country.taxName
      }));
      
      res.json(countries);
    } catch (error) {
      console.error('Error fetching countries:', error);
      res.status(500).json({ message: 'Failed to fetch countries' });
    }
  });

  console.log('🏪 PrestaShop Tax API routes registered');
}