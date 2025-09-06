/**
 * Populate basic EU VAT rates for testing
 * Run once to seed the database with real DPH/VAT data
 */

import { db } from "./db";
import { taxRates, countries, taxZones } from "@shared/schema";

export async function populateTaxData() {
  try {
    console.log('🚀 Populating EU VAT data...');
    
    // 1. Create tax zones
    const euZone = await db.insert(taxZones).values({
      name: 'Európska únia',
      code: 'EU',
      description: 'Krajiny Európskej únie s DPH',
      enabled: true
    }).returning();
    
    const euZoneId = euZone[0].id;
    
    // 2. Create EU countries
    const euCountries = [
      { name: 'Slovenská republika', isoCode: 'SK', flag: '🇸🇰', standardRate: 0.20 },
      { name: 'Česká republika', isoCode: 'CZ', flag: '🇨🇿', standardRate: 0.21 },
      { name: 'Nemecko', isoCode: 'DE', flag: '🇩🇪', standardRate: 0.19 },
      { name: 'Rakúsko', isoCode: 'AT', flag: '🇦🇹', standardRate: 0.20 },
      { name: 'Francúzsko', isoCode: 'FR', flag: '🇫🇷', standardRate: 0.20 },
      { name: 'Taliansko', isoCode: 'IT', flag: '🇮🇹', standardRate: 0.22 },
      { name: 'Poľsko', isoCode: 'PL', flag: '🇵🇱', standardRate: 0.23 },
      { name: 'Maďarsko', isoCode: 'HU', flag: '🇭🇺', standardRate: 0.27 }
    ];
    
    for (const country of euCountries) {
      // Insert country
      const insertedCountry = await db.insert(countries).values({
        name: country.name,
        isoCode: country.isoCode,
        isoCode3: country.isoCode + 'X', // Mock 3-letter code
        taxZoneId: euZoneId,
        flag: country.flag,
        enabled: true,
        displayInFrontend: true
      }).returning();
      
      const countryId = insertedCountry[0].id;
      
      // Insert standard VAT rate
      await db.insert(taxRates).values({
        name: `DPH štandardná sadzba ${country.isoCode}`,
        rate: country.standardRate.toString(),
        countryId: countryId,
        rateType: 'standard',
        enabled: true,
        deleted: false
      });
      
      console.log(`✅ Added ${country.name} with ${country.standardRate * 100}% VAT`);
    }
    
    console.log('🎉 EU VAT data populated successfully!');
    return true;
    
  } catch (error) {
    console.error('❌ Error populating tax data:', error);
    return false;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  populateTaxData().then(() => process.exit(0));
}