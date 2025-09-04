import { parse } from 'csv-parse';
import { stringify } from 'csv-stringify';
import * as XLSX from 'xlsx';
import * as xml2js from 'xml2js';
import { Readable } from 'stream';
import { storage } from './storage';
import { Product, InsertProduct } from '@shared/schema';

export interface ImportResult {
  success: boolean;
  imported: number;
  failed: number;
  errors: string[];
  products?: Product[];
}

export interface ExportOptions {
  format: 'csv' | 'xlsx' | 'xml' | 'json';
  fields?: string[];
  filters?: {
    categoryId?: string;
    minStock?: number;
    maxStock?: number;
    active?: boolean;
  };
}

export class ImportExportService {
  // CSV Import
  async importCSV(fileBuffer: Buffer, tenantId: string): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      failed: 0,
      errors: [],
      products: []
    };

    try {
      const records = await this.parseCSV(fileBuffer);
      
      for (const record of records) {
        try {
          const product = await this.createProductFromRecord(record, tenantId);
          const created = await storage.createProduct(product);
          result.products?.push(created);
          result.imported++;
        } catch (error: any) {
          result.failed++;
          result.errors.push(`Riadok ${result.imported + result.failed}: ${error.message}`);
        }
      }

      result.success = result.imported > 0;
      return result;
    } catch (error: any) {
      result.errors.push(`Chyba pri importe CSV: ${error.message}`);
      return result;
    }
  }

  // XLSX Import
  async importXLSX(fileBuffer: Buffer, tenantId: string): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      failed: 0,
      errors: [],
      products: []
    };

    try {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(sheet);

      for (const row of data) {
        try {
          const product = await this.createProductFromRecord(row, tenantId);
          const created = await storage.createProduct(product);
          result.products?.push(created);
          result.imported++;
        } catch (error: any) {
          result.failed++;
          result.errors.push(`Riadok ${result.imported + result.failed}: ${error.message}`);
        }
      }

      result.success = result.imported > 0;
      return result;
    } catch (error: any) {
      result.errors.push(`Chyba pri importe XLSX: ${error.message}`);
      return result;
    }
  }

  // XML Import (Pre PrestaShop a iné systémy)
  async importXML(fileBuffer: Buffer, tenantId: string): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      failed: 0,
      errors: [],
      products: []
    };

    try {
      const parser = new xml2js.Parser();
      const xmlString = fileBuffer.toString('utf-8');
      const parsed = await parser.parseStringPromise(xmlString);
      
      // Podpora pre PrestaShop XML formát
      const products = parsed.products?.product || parsed.root?.product || [];
      
      for (const xmlProduct of products) {
        try {
          const product = await this.createProductFromXML(xmlProduct, tenantId);
          const created = await storage.createProduct(product);
          result.products?.push(created);
          result.imported++;
        } catch (error: any) {
          result.failed++;
          result.errors.push(`Produkt ${xmlProduct.id?.[0] || 'neznámy'}: ${error.message}`);
        }
      }

      result.success = result.imported > 0;
      return result;
    } catch (error: any) {
      result.errors.push(`Chyba pri importe XML: ${error.message}`);
      return result;
    }
  }

  // Export produktov
  async exportProducts(tenantId: string, options: ExportOptions): Promise<Buffer> {
    const products = await storage.getProducts(tenantId);
    
    // Aplikovanie filtrov
    let filtered = products;
    if (options.filters) {
      filtered = products.filter(p => {
        if (options.filters?.categoryId && p.idCategoryDefault !== options.filters.categoryId) {
          return false;
        }
        if (options.filters?.minStock && p.quantity < options.filters.minStock) {
          return false;
        }
        if (options.filters?.maxStock && p.quantity > options.filters.maxStock) {
          return false;
        }
        if (options.filters?.active !== undefined && p.active !== options.filters.active) {
          return false;
        }
        return true;
      });
    }

    switch (options.format) {
      case 'csv':
        return this.exportToCSV(filtered, options.fields);
      case 'xlsx':
        return this.exportToXLSX(filtered, options.fields);
      case 'xml':
        return this.exportToXML(filtered);
      case 'json':
      default:
        return Buffer.from(JSON.stringify(filtered, null, 2));
    }
  }

  // Helper metódy
  private async parseCSV(buffer: Buffer): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const records: any[] = [];
      const stream = Readable.from(buffer);
      
      stream.pipe(parse({
        columns: true,
        skip_empty_lines: true,
        delimiter: [',', ';'],
        relax_quotes: true
      }))
      .on('data', (data) => records.push(data))
      .on('end', () => resolve(records))
      .on('error', reject);
    });
  }

  private async createProductFromRecord(record: any, tenantId: string): Promise<InsertProduct> {
    // Mapovanie CSV/XLSX polí na náš formát
    return {
      tenantId,
      code: record.code || record.sku || record.reference || this.generateSKU(),
      name: record.name || record.title || record.product_name || 'Bez názvu',
      description: record.description || record.desc || '',
      price: parseFloat(record.price) || 0,
      stock: parseInt(record.stock) || parseInt(record.quantity) || 0,
      active: record.active === 'true' || record.active === '1' || true,
      
      // Voliteľné polia
      ean13: record.ean13 || record.ean || null,
      isbn: record.isbn || null,
      upc: record.upc || null,
      mpn: record.mpn || null,
      weight: parseFloat(record.weight) || 0,
      width: parseFloat(record.width) || 0,
      height: parseFloat(record.height) || 0,
      depth: parseFloat(record.depth) || 0,
      
      // PrestaShop kompatibilita
      idCategoryDefault: record.idCategoryDefault || record.category_id || null,
      idManufacturer: record.idManufacturer || record.manufacturer_id || null,
      idSupplier: record.idSupplier || record.supplier_id || null,
      
      // Ceny a dane
      wholesalePrice: parseFloat(record.wholesalePrice) || parseFloat(record.wholesale_price) || 0,
      idTaxRulesGroup: parseInt(record.idTaxRulesGroup) || parseInt(record.tax_id) || 1,
      
      // Stav produktu
      condition: record.condition || 'new',
      showPrice: record.showPrice !== 'false' && record.showPrice !== '0',
      onSale: record.onSale === 'true' || record.onSale === '1',
      onlineOnly: record.onlineOnly === 'true' || record.onlineOnly === '1',
      
      // SEO
      metaTitle: record.metaTitle || record.meta_title || record.name || '',
      metaDescription: record.metaDescription || record.meta_description || '',
      metaKeywords: record.metaKeywords || record.meta_keywords || '',
      linkRewrite: record.linkRewrite || record.url || this.generateSlug(record.name || ''),
      
      // Obrázky
      images: record.images ? record.images.split(',') : []
    };
  }

  private async createProductFromXML(xmlProduct: any, tenantId: string): Promise<InsertProduct> {
    // PrestaShop XML formát kompatibilita
    const getValue = (field: any) => {
      if (Array.isArray(field)) return field[0];
      if (typeof field === 'object' && field._) return field._;
      return field;
    };

    return {
      tenantId,
      code: getValue(xmlProduct.reference) || getValue(xmlProduct.sku) || this.generateSKU(),
      name: getValue(xmlProduct.name) || 'Bez názvu',
      description: getValue(xmlProduct.description) || '',
      price: parseFloat(getValue(xmlProduct.price)) || 0,
      stock: parseInt(getValue(xmlProduct.quantity)) || 0,
      active: getValue(xmlProduct.active) === '1',
      
      // PrestaShop špecifické polia
      idCategoryDefault: getValue(xmlProduct.id_category_default),
      idManufacturer: getValue(xmlProduct.id_manufacturer),
      idSupplier: getValue(xmlProduct.id_supplier),
      
      // Dodatočné informácie
      ean13: getValue(xmlProduct.ean13),
      weight: parseFloat(getValue(xmlProduct.weight)) || 0,
      wholesalePrice: parseFloat(getValue(xmlProduct.wholesale_price)) || 0,
      
      // SEO
      metaTitle: getValue(xmlProduct.meta_title) || '',
      metaDescription: getValue(xmlProduct.meta_description) || '',
      linkRewrite: getValue(xmlProduct.link_rewrite) || this.generateSlug(getValue(xmlProduct.name) || ''),
      
      images: []
    };
  }

  private async exportToCSV(products: Product[], fields?: string[]): Promise<Buffer> {
    const defaultFields = fields || [
      'code', 'name', 'description', 'price', 'stock', 
      'active', 'ean13', 'weight', 'metaTitle'
    ];

    const data = products.map(p => {
      const row: any = {};
      defaultFields.forEach(field => {
        row[field] = (p as any)[field] || '';
      });
      return row;
    });

    return new Promise((resolve, reject) => {
      stringify(data, { header: true }, (err, output) => {
        if (err) reject(err);
        else resolve(Buffer.from(output));
      });
    });
  }

  private async exportToXLSX(products: Product[], fields?: string[]): Promise<Buffer> {
    const defaultFields = fields || [
      'code', 'name', 'description', 'price', 'stock', 
      'active', 'ean13', 'weight', 'metaTitle'
    ];

    const data = products.map(p => {
      const row: any = {};
      defaultFields.forEach(field => {
        row[field] = (p as any)[field] || '';
      });
      return row;
    });

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Produkty');
    
    return Buffer.from(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
  }

  private async exportToXML(products: Product[]): Promise<Buffer> {
    const builder = new xml2js.Builder({
      rootName: 'products',
      xmldec: { version: '1.0', encoding: 'UTF-8' }
    });

    const xmlProducts = products.map(p => ({
      product: {
        id: p.id,
        reference: p.code,
        name: p.name,
        description: p.description,
        price: p.price,
        quantity: p.stock,
        active: p.active ? '1' : '0',
        ean13: p.ean13,
        weight: p.weight,
        meta_title: p.metaTitle,
        meta_description: p.metaDescription,
        link_rewrite: p.linkRewrite
      }
    }));

    const xml = builder.buildObject({ product: xmlProducts });
    return Buffer.from(xml);
  }

  private generateSKU(): string {
    return 'SKU-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9).toUpperCase();
  }

  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .replace(/[áäâà]/g, 'a')
      .replace(/[éěëè]/g, 'e')
      .replace(/[íïì]/g, 'i')
      .replace(/[óöôò]/g, 'o')
      .replace(/[úüůù]/g, 'u')
      .replace(/[ýÿ]/g, 'y')
      .replace(/[čć]/g, 'c')
      .replace(/[ď]/g, 'd')
      .replace(/[ľĺ]/g, 'l')
      .replace(/[ň]/g, 'n')
      .replace(/[řŕ]/g, 'r')
      .replace(/[šś]/g, 's')
      .replace(/[ťţ]/g, 't')
      .replace(/[žź]/g, 'z')
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}

export const importExportService = new ImportExportService();