import type { Express } from "express";
import { taxRuleGroupsService } from "./tax-rule-groups-service";
import { isAuthenticated } from "./replitAuth";

export function registerTaxRuleGroupsRoutes(app: Express) {
  // Získaj všetky Tax Rule Groups
  app.get("/api/tax-rule-groups", isAuthenticated, async (req: any, res) => {
    try {
      const tenantId = req.user?.tenantId || null;
      const groups = await taxRuleGroupsService.getAllTaxRuleGroups(tenantId);
      
      console.log(`📋 Loaded ${groups.length} Tax Rule Groups`);
      res.json(groups);
    } catch (error) {
      console.error("❌ Error loading Tax Rule Groups:", error);
      res.status(500).json({ message: "Failed to load Tax Rule Groups" });
    }
  });

  // Získaj detaily konkrétnej Tax Rule Group
  app.get("/api/tax-rule-groups/:id", isAuthenticated, async (req, res) => {
    try {
      const details = await taxRuleGroupsService.getTaxRuleGroupDetails(req.params.id);
      res.json(details);
    } catch (error) {
      console.error("❌ Error loading Tax Rule Group details:", error);
      res.status(404).json({ message: "Tax Rule Group not found" });
    }
  });

  // Vypočítaj DPH pre produkt
  app.post("/api/tax-rule-groups/:id/calculate", isAuthenticated, async (req, res) => {
    try {
      const { productPrice, customerCountryCode, productCategoryId } = req.body;
      
      if (!productPrice || !customerCountryCode) {
        return res.status(400).json({ 
          message: "Product price and customer country code are required" 
        });
      }

      const result = await taxRuleGroupsService.calculateTaxForProduct(
        Number(productPrice),
        req.params.id,
        customerCountryCode,
        productCategoryId
      );

      console.log(`🧮 Tax calculation: ${productPrice}€ + ${(result.taxRate * 100).toFixed(1)}% = ${result.priceWithTax.toFixed(2)}€`);
      res.json(result);
    } catch (error) {
      console.error("❌ Error calculating tax:", error);
      res.status(500).json({ message: "Failed to calculate tax" });
    }
  });

  // Vytvor novú Tax Rule Group
  app.post("/api/tax-rule-groups", isAuthenticated, async (req: any, res) => {
    try {
      const tenantId = req.user?.tenantId || null;
      const group = await taxRuleGroupsService.createTaxRuleGroup({
        ...req.body,
        tenantId,
      });

      console.log(`✅ Created Tax Rule Group: ${group.name}`);
      res.status(201).json(group);
    } catch (error) {
      console.error("❌ Error creating Tax Rule Group:", error);
      res.status(500).json({ message: "Failed to create Tax Rule Group" });
    }
  });

  // Aktualizuj Tax Rule Group
  app.put("/api/tax-rule-groups/:id", isAuthenticated, async (req, res) => {
    try {
      const group = await taxRuleGroupsService.updateTaxRuleGroup(req.params.id, req.body);
      
      console.log(`✅ Updated Tax Rule Group: ${group.name}`);
      res.json(group);
    } catch (error) {
      console.error("❌ Error updating Tax Rule Group:", error);
      res.status(500).json({ message: "Failed to update Tax Rule Group" });
    }
  });

  // Vymaž Tax Rule Group
  app.delete("/api/tax-rule-groups/:id", isAuthenticated, async (req, res) => {
    try {
      await taxRuleGroupsService.deleteTaxRuleGroup(req.params.id);
      
      console.log(`🗑️ Deleted Tax Rule Group: ${req.params.id}`);
      res.status(204).send();
    } catch (error) {
      console.error("❌ Error deleting Tax Rule Group:", error);
      res.status(500).json({ message: "Failed to delete Tax Rule Group" });
    }
  });

  // Nastav Tax Rule Group ako východzí
  app.post("/api/tax-rule-groups/:id/set-default", isAuthenticated, async (req: any, res) => {
    try {
      const tenantId = req.user?.tenantId || null;
      await taxRuleGroupsService.setDefaultTaxRuleGroup(req.params.id, tenantId);
      
      console.log(`🎯 Set default Tax Rule Group: ${req.params.id}`);
      res.status(200).json({ message: "Default Tax Rule Group set successfully" });
    } catch (error) {
      console.error("❌ Error setting default Tax Rule Group:", error);
      res.status(500).json({ message: "Failed to set default Tax Rule Group" });
    }
  });

  console.log("🏪 Tax Rule Groups API routes registered");
}