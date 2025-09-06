import { db } from "./db";
import { taxRuleGroups, taxRules, countries, taxRates, type TaxRuleGroup, type InsertTaxRuleGroup } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

export class TaxRuleGroupsService {
  /**
   * Získa všetky Tax Rule Groups s počtom pravidiel
   */
  async getAllTaxRuleGroups(tenantId?: string | null): Promise<Array<TaxRuleGroup & { rulesCount: number }>> {
    const groups = await db
      .select({
        id: taxRuleGroups.id,
        tenantId: taxRuleGroups.tenantId,
        name: taxRuleGroups.name,
        description: taxRuleGroups.description,
        enabled: taxRuleGroups.enabled,
        isDefault: taxRuleGroups.isDefault,
        deleted: taxRuleGroups.deleted,
        createdAt: taxRuleGroups.createdAt,
        updatedAt: taxRuleGroups.updatedAt,
      })
      .from(taxRuleGroups)
      .where(
        and(
          eq(taxRuleGroups.deleted, false),
          tenantId ? eq(taxRuleGroups.tenantId, tenantId) : undefined
        )
      )
      .orderBy(desc(taxRuleGroups.isDefault), taxRuleGroups.name);

    // Spočítaj pravidlá pre každú skupinu
    const groupsWithCounts = await Promise.all(
      groups.map(async (group) => {
        const rulesCount = await db
          .select()
          .from(taxRules)
          .where(
            and(
              eq(taxRules.taxRuleGroupId, group.id),
              eq(taxRules.deleted, false),
              eq(taxRules.enabled, true)
            )
          );

        return {
          ...group,
          rulesCount: rulesCount.length,
        };
      })
    );

    return groupsWithCounts;
  }

  /**
   * Získa detailné informácie o Tax Rule Group vrátane pravidiel
   */
  async getTaxRuleGroupDetails(groupId: string) {
    const group = await db
      .select()
      .from(taxRuleGroups)
      .where(and(eq(taxRuleGroups.id, groupId), eq(taxRuleGroups.deleted, false)))
      .limit(1);

    if (!group.length) {
      throw new Error("Tax Rule Group not found");
    }

    // Získaj všetky pravidlá pre túto skupinu
    const rules = await db
      .select({
        id: taxRules.id,
        countryId: taxRules.countryId,
        countryName: countries.name,
        countryCode: countries.isoCode,
        stateCode: taxRules.stateCode,
        zipCodeRange: taxRules.zipCodeRange,
        taxRateId: taxRules.taxRateId,
        taxRate: taxRates.rate,
        taxRateType: taxRates.rateType,
        priority: taxRules.priority,
        enabled: taxRules.enabled,
      })
      .from(taxRules)
      .innerJoin(countries, eq(taxRules.countryId, countries.id))
      .innerJoin(taxRates, eq(taxRules.taxRateId, taxRates.id))
      .where(
        and(
          eq(taxRules.taxRuleGroupId, groupId),
          eq(taxRules.deleted, false)
        )
      )
      .orderBy(countries.name, taxRules.priority);

    return {
      group: group[0],
      rules,
    };
  }

  /**
   * Vypočíta DPH pre produkt podľa krajiny zákazníka
   */
  async calculateTaxForProduct(
    productPrice: number,
    taxRuleGroupId: string,
    customerCountryCode: string,
    productCategoryId?: string
  ): Promise<{
    priceWithoutTax: number;
    taxAmount: number;
    priceWithTax: number;
    taxRate: number;
    appliedRule: any;
  }> {
    // Najdi krajinu zákazníka
    const country = await db
      .select()
      .from(countries)
      .where(eq(countries.isoCode, customerCountryCode))
      .limit(1);

    if (!country.length) {
      throw new Error(`Country ${customerCountryCode} not found`);
    }

    // Najdi aplikovateľné pravidlo
    const applicableRule = await db
      .select({
        id: taxRules.id,
        taxRateId: taxRules.taxRateId,
        taxRate: taxRates.rate,
        taxRateType: taxRates.rateType,
        priority: taxRules.priority,
        countryName: countries.name,
      })
      .from(taxRules)
      .innerJoin(taxRates, eq(taxRules.taxRateId, taxRates.id))
      .innerJoin(countries, eq(taxRules.countryId, countries.id))
      .where(
        and(
          eq(taxRules.taxRuleGroupId, taxRuleGroupId),
          eq(taxRules.countryId, country[0].id),
          eq(taxRules.enabled, true),
          eq(taxRules.deleted, false),
          eq(taxRates.enabled, true),
          eq(taxRates.deleted, false)
        )
      )
      .orderBy(desc(taxRules.priority))
      .limit(1);

    if (!applicableRule.length) {
      // Ak nie je pravidlo, použij 0% DPH
      return {
        priceWithoutTax: productPrice,
        taxAmount: 0,
        priceWithTax: productPrice,
        taxRate: 0,
        appliedRule: null,
      };
    }

    const rule = applicableRule[0];
    const taxRateDecimal = Number(rule.taxRate);
    const taxAmount = productPrice * taxRateDecimal;

    return {
      priceWithoutTax: productPrice,
      taxAmount,
      priceWithTax: productPrice + taxAmount,
      taxRate: taxRateDecimal,
      appliedRule: rule,
    };
  }

  /**
   * Vytvorí novú Tax Rule Group
   */
  async createTaxRuleGroup(data: Omit<InsertTaxRuleGroup, 'id' | 'createdAt' | 'updatedAt'>): Promise<TaxRuleGroup> {
    const [created] = await db
      .insert(taxRuleGroups)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return created;
  }

  /**
   * Aktualizuje Tax Rule Group
   */
  async updateTaxRuleGroup(
    groupId: string, 
    data: Partial<Omit<InsertTaxRuleGroup, 'id' | 'createdAt'>>
  ): Promise<TaxRuleGroup> {
    const [updated] = await db
      .update(taxRuleGroups)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(taxRuleGroups.id, groupId))
      .returning();

    if (!updated) {
      throw new Error("Tax Rule Group not found");
    }

    return updated;
  }

  /**
   * Vymaže Tax Rule Group (soft delete)
   */
  async deleteTaxRuleGroup(groupId: string): Promise<void> {
    const result = await db
      .update(taxRuleGroups)
      .set({
        deleted: true,
        updatedAt: new Date(),
      })
      .where(eq(taxRuleGroups.id, groupId));

    // Vymaž aj všetky pravidlá v tejto skupine
    await db
      .update(taxRules)
      .set({
        deleted: true,
        updatedAt: new Date(),
      })
      .where(eq(taxRules.taxRuleGroupId, groupId));
  }

  /**
   * Nastaví Tax Rule Group ako východzí
   */
  async setDefaultTaxRuleGroup(groupId: string, tenantId?: string | null): Promise<void> {
    // Najprv odstráň default flag zo všetkých skupín
    await db
      .update(taxRuleGroups)
      .set({
        isDefault: false,
        updatedAt: new Date(),
      })
      .where(
        tenantId 
          ? eq(taxRuleGroups.tenantId, tenantId)
          : undefined
      );

    // Nastav novú východziu skupinu
    await db
      .update(taxRuleGroups)
      .set({
        isDefault: true,
        updatedAt: new Date(),
      })
      .where(eq(taxRuleGroups.id, groupId));
  }
}

export const taxRuleGroupsService = new TaxRuleGroupsService();