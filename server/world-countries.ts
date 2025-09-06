/**
 * Complete list of world countries with VAT/GST/Tax rates
 * Based on PrestaShop's country database
 */

export interface WorldCountry {
  id: string;
  name: string;
  isoCode: string;
  flag: string;
  standardTaxRate: number;
  taxName: string;
  enabled: boolean;
}

export const WORLD_COUNTRIES: WorldCountry[] = [
  // Europe
  { id: 'AT', name: 'Rakúsko', isoCode: 'AT', flag: '🇦🇹', standardTaxRate: 0.20, taxName: 'USt', enabled: true },
  { id: 'BE', name: 'Belgicko', isoCode: 'BE', flag: '🇧🇪', standardTaxRate: 0.21, taxName: 'BTW/TVA', enabled: true },
  { id: 'BG', name: 'Bulharsko', isoCode: 'BG', flag: '🇧🇬', standardTaxRate: 0.20, taxName: 'ДДС', enabled: true },
  { id: 'HR', name: 'Chorvátsko', isoCode: 'HR', flag: '🇭🇷', standardTaxRate: 0.25, taxName: 'PDV', enabled: true },
  { id: 'CY', name: 'Cyprus', isoCode: 'CY', flag: '🇨🇾', standardTaxRate: 0.19, taxName: 'VAT', enabled: true },
  { id: 'CZ', name: 'Česká republika', isoCode: 'CZ', flag: '🇨🇿', standardTaxRate: 0.21, taxName: 'DPH', enabled: true },
  { id: 'DK', name: 'Dánsko', isoCode: 'DK', flag: '🇩🇰', standardTaxRate: 0.25, taxName: 'MOMS', enabled: true },
  { id: 'EE', name: 'Estónsko', isoCode: 'EE', flag: '🇪🇪', standardTaxRate: 0.20, taxName: 'KM', enabled: true },
  { id: 'FI', name: 'Fínsko', isoCode: 'FI', flag: '🇫🇮', standardTaxRate: 0.24, taxName: 'ALV', enabled: true },
  { id: 'FR', name: 'Francúzsko', isoCode: 'FR', flag: '🇫🇷', standardTaxRate: 0.20, taxName: 'TVA', enabled: true },
  { id: 'DE', name: 'Nemecko', isoCode: 'DE', flag: '🇩🇪', standardTaxRate: 0.19, taxName: 'MwSt', enabled: true },
  { id: 'GR', name: 'Grécko', isoCode: 'GR', flag: '🇬🇷', standardTaxRate: 0.24, taxName: 'ΦΠΑ', enabled: true },
  { id: 'HU', name: 'Maďarsko', isoCode: 'HU', flag: '🇭🇺', standardTaxRate: 0.27, taxName: 'ÁFA', enabled: true },
  { id: 'IE', name: 'Írsko', isoCode: 'IE', flag: '🇮🇪', standardTaxRate: 0.23, taxName: 'VAT', enabled: true },
  { id: 'IT', name: 'Taliansko', isoCode: 'IT', flag: '🇮🇹', standardTaxRate: 0.22, taxName: 'IVA', enabled: true },
  { id: 'LV', name: 'Lotyšsko', isoCode: 'LV', flag: '🇱🇻', standardTaxRate: 0.21, taxName: 'PVN', enabled: true },
  { id: 'LT', name: 'Litva', isoCode: 'LT', flag: '🇱🇹', standardTaxRate: 0.21, taxName: 'PVM', enabled: true },
  { id: 'LU', name: 'Luxembursko', isoCode: 'LU', flag: '🇱🇺', standardTaxRate: 0.17, taxName: 'TVA', enabled: true },
  { id: 'MT', name: 'Malta', isoCode: 'MT', flag: '🇲🇹', standardTaxRate: 0.18, taxName: 'VAT', enabled: true },
  { id: 'NL', name: 'Holandsko', isoCode: 'NL', flag: '🇳🇱', standardTaxRate: 0.21, taxName: 'BTW', enabled: true },
  { id: 'PL', name: 'Poľsko', isoCode: 'PL', flag: '🇵🇱', standardTaxRate: 0.23, taxName: 'VAT', enabled: true },
  { id: 'PT', name: 'Portugalsko', isoCode: 'PT', flag: '🇵🇹', standardTaxRate: 0.23, taxName: 'IVA', enabled: true },
  { id: 'RO', name: 'Rumunsko', isoCode: 'RO', flag: '🇷🇴', standardTaxRate: 0.19, taxName: 'TVA', enabled: true },
  { id: 'SK', name: 'Slovenská republika', isoCode: 'SK', flag: '🇸🇰', standardTaxRate: 0.20, taxName: 'DPH', enabled: true },
  { id: 'SI', name: 'Slovinsko', isoCode: 'SI', flag: '🇸🇮', standardTaxRate: 0.22, taxName: 'DDV', enabled: true },
  { id: 'ES', name: 'Španielsko', isoCode: 'ES', flag: '🇪🇸', standardTaxRate: 0.21, taxName: 'IVA', enabled: true },
  { id: 'SE', name: 'Švédsko', isoCode: 'SE', flag: '🇸🇪', standardTaxRate: 0.25, taxName: 'MOMS', enabled: true },
  
  // North America
  { id: 'US', name: 'USA', isoCode: 'US', flag: '🇺🇸', standardTaxRate: 0.0875, taxName: 'Sales Tax', enabled: true },
  { id: 'CA', name: 'Kanada', isoCode: 'CA', flag: '🇨🇦', standardTaxRate: 0.13, taxName: 'HST/GST', enabled: true },
  { id: 'MX', name: 'Mexiko', isoCode: 'MX', flag: '🇲🇽', standardTaxRate: 0.16, taxName: 'IVA', enabled: true },
  
  // Asia Pacific  
  { id: 'AU', name: 'Austrália', isoCode: 'AU', flag: '🇦🇺', standardTaxRate: 0.10, taxName: 'GST', enabled: true },
  { id: 'NZ', name: 'Nový Zéland', isoCode: 'NZ', flag: '🇳🇿', standardTaxRate: 0.15, taxName: 'GST', enabled: true },
  { id: 'JP', name: 'Japonsko', isoCode: 'JP', flag: '🇯🇵', standardTaxRate: 0.10, taxName: '消費税', enabled: true },
  { id: 'CN', name: 'Čína', isoCode: 'CN', flag: '🇨🇳', standardTaxRate: 0.13, taxName: 'VAT', enabled: true },
  { id: 'IN', name: 'India', isoCode: 'IN', flag: '🇮🇳', standardTaxRate: 0.18, taxName: 'GST', enabled: true },
  { id: 'KR', name: 'Južná Kórea', isoCode: 'KR', flag: '🇰🇷', standardTaxRate: 0.10, taxName: 'VAT', enabled: true },
  { id: 'SG', name: 'Singapur', isoCode: 'SG', flag: '🇸🇬', standardTaxRate: 0.07, taxName: 'GST', enabled: true },
  { id: 'MY', name: 'Malajzia', isoCode: 'MY', flag: '🇲🇾', standardTaxRate: 0.06, taxName: 'SST', enabled: true },
  { id: 'TH', name: 'Thajsko', isoCode: 'TH', flag: '🇹🇭', standardTaxRate: 0.07, taxName: 'VAT', enabled: true },
  
  // South America
  { id: 'BR', name: 'Brazília', isoCode: 'BR', flag: '🇧🇷', standardTaxRate: 0.17, taxName: 'ICMS', enabled: true },
  { id: 'AR', name: 'Argentína', isoCode: 'AR', flag: '🇦🇷', standardTaxRate: 0.21, taxName: 'IVA', enabled: true },
  { id: 'CL', name: 'Čile', isoCode: 'CL', flag: '🇨🇱', standardTaxRate: 0.19, taxName: 'IVA', enabled: true },
  { id: 'CO', name: 'Kolumbia', isoCode: 'CO', flag: '🇨🇴', standardTaxRate: 0.19, taxName: 'IVA', enabled: true },
  
  // Middle East & Africa
  { id: 'AE', name: 'SAE', isoCode: 'AE', flag: '🇦🇪', standardTaxRate: 0.05, taxName: 'VAT', enabled: true },
  { id: 'SA', name: 'Saudská Arábia', isoCode: 'SA', flag: '🇸🇦', standardTaxRate: 0.15, taxName: 'VAT', enabled: true },
  { id: 'IL', name: 'Izrael', isoCode: 'IL', flag: '🇮🇱', standardTaxRate: 0.17, taxName: 'VAT', enabled: true },
  { id: 'ZA', name: 'JAR', isoCode: 'ZA', flag: '🇿🇦', standardTaxRate: 0.15, taxName: 'VAT', enabled: true },
  { id: 'EG', name: 'Egypt', isoCode: 'EG', flag: '🇪🇬', standardTaxRate: 0.14, taxName: 'VAT', enabled: true },
  
  // Other
  { id: 'CH', name: 'Švajčiarsko', isoCode: 'CH', flag: '🇨🇭', standardTaxRate: 0.077, taxName: 'MWST', enabled: true },
  { id: 'NO', name: 'Nórsko', isoCode: 'NO', flag: '🇳🇴', standardTaxRate: 0.25, taxName: 'MVA', enabled: true },
  { id: 'GB', name: 'Veľká Británia', isoCode: 'GB', flag: '🇬🇧', standardTaxRate: 0.20, taxName: 'VAT', enabled: true },
  { id: 'IS', name: 'Island', isoCode: 'IS', flag: '🇮🇸', standardTaxRate: 0.24, taxName: 'VSK', enabled: true },
  { id: 'TR', name: 'Turecko', isoCode: 'TR', flag: '🇹🇷', standardTaxRate: 0.18, taxName: 'KDV', enabled: true },
  { id: 'RU', name: 'Rusko', isoCode: 'RU', flag: '🇷🇺', standardTaxRate: 0.20, taxName: 'НДС', enabled: true },
  { id: 'UA', name: 'Ukrajina', isoCode: 'UA', flag: '🇺🇦', standardTaxRate: 0.20, taxName: 'ПДВ', enabled: true }
];

// Generate tax rates for all countries
export const generateTaxRatesForCountries = () => {
  const taxRates = [];
  
  for (const country of WORLD_COUNTRIES) {
    // Standard rate
    taxRates.push({
      id: `${country.isoCode.toLowerCase()}-standard`,
      name: `${country.taxName} štandardná sadzba ${country.isoCode}`,
      rate: country.standardTaxRate.toString(),
      countryId: country.id,
      rateType: 'standard',
      enabled: true,
      deleted: false,
      validFrom: new Date(),
      validTo: null,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    // Reduced rate (typically 50% of standard)
    if (country.standardTaxRate > 0.05) {
      const reducedRate = Math.round(country.standardTaxRate * 0.5 * 100) / 100;
      taxRates.push({
        id: `${country.isoCode.toLowerCase()}-reduced`,
        name: `${country.taxName} znížená sadzba ${country.isoCode}`,
        rate: reducedRate.toString(),
        countryId: country.id,
        rateType: 'reduced',
        enabled: true,
        deleted: false,
        validFrom: new Date(),
        validTo: null,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  }
  
  return taxRates;
};