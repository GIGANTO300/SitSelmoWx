import axios, { AxiosInstance } from 'axios';
import * as xml2js from 'xml2js';
import { storage } from './storage';
import { Product, Order, Customer, InsertProduct, InsertOrder, InsertCustomer } from '@shared/schema';

export interface PrestaShopConfig {
  url: string;
  apiKey: string;
  tenantId: string;
}

export interface SyncResult {
  products?: { imported: number; updated: number; failed: number };
  orders?: { imported: number; updated: number; failed: number };
  customers?: { imported: number; updated: number; failed: number };
  errors: string[];
}

export class PrestaShopService {
  private api: AxiosInstance;
  private parser: xml2js.Parser;
  private builder: xml2js.Builder;
  private config: PrestaShopConfig;

  constructor(config: PrestaShopConfig) {
    this.config = config;
    
    // Konfigurácia axios pre PrestaShop WebService
    this.api = axios.create({
      baseURL: `${config.url}/api`,
      auth: {
        username: config.apiKey,
        password: ''
      },
      headers: {
        'Output-Format': 'JSON' // PrestaShop 1.7+ podporuje JSON
      },
      timeout: 30000
    });

    this.parser = new xml2js.Parser({ 
      explicitArray: false,
      mergeAttrs: true 
    });
    
    this.builder = new xml2js.Builder({
      rootName: 'prestashop',
      xmldec: { version: '1.0', encoding: 'UTF-8' }
    });
  }

  // Test pripojenia
  async testConnection(): Promise<boolean> {
    try {
      const response = await this.api.get('/');
      return response.status === 200;
    } catch (error) {
      console.error('❌ PrestaShop connection failed:', error);
      return false;
    }
  }

  // Synchronizácia produktov z PrestaShop do NEXUS
  async syncProducts(): Promise<SyncResult> {
    const result: SyncResult = {
      products: { imported: 0, updated: 0, failed: 0 },
      errors: []
    };

    try {
      // Získanie zoznamu produktov
      const response = await this.api.get('/products', {
        params: {
          display: 'full',
          limit: 1000
        }
      });

      const products = response.data.products || [];
      
      for (const psProduct of products) {
        try {
          // Kontrola či produkt už existuje
          const existingProduct = await storage.getProductByCode(
            psProduct.reference || `PS-${psProduct.id}`,
            this.config.tenantId
          );

          const productData = this.mapPrestaShopProduct(psProduct);

          if (existingProduct) {
            // Update existujúceho produktu
            await storage.updateProduct(existingProduct.id, productData, this.config.tenantId);
            result.products!.updated++;
          } else {
            // Vytvorenie nového produktu
            await storage.createProduct(productData);
            result.products!.imported++;
          }
        } catch (error: any) {
          result.products!.failed++;
          result.errors.push(`Produkt ${psProduct.id}: ${error.message}`);
        }
      }

      // Synchronizácia skladových zásob
      await this.syncStockAvailable();

    } catch (error: any) {
      result.errors.push(`Chyba synchronizácie produktov: ${error.message}`);
    }

    return result;
  }

  // Synchronizácia objednávok
  async syncOrders(): Promise<SyncResult> {
    const result: SyncResult = {
      orders: { imported: 0, updated: 0, failed: 0 },
      errors: []
    };

    try {
      const response = await this.api.get('/orders', {
        params: {
          display: 'full',
          limit: 100,
          sort: 'id_DESC'
        }
      });

      const orders = response.data.orders || [];

      for (const psOrder of orders) {
        try {
          // Kontrola zákazníka
          let customer = await this.syncCustomerFromOrder(psOrder);
          
          const orderData = await this.mapPrestaShopOrder(psOrder, customer?.id);
          
          // Kontrola duplicity objednávky
          const existingOrders = await storage.getOrders(this.config.tenantId);
          const exists = existingOrders.some(o => 
            o.externalOrderId === psOrder.id.toString()
          );

          if (!exists) {
            await storage.createOrder(orderData);
            result.orders!.imported++;
          } else {
            result.orders!.updated++;
          }

        } catch (error: any) {
          result.orders!.failed++;
          result.errors.push(`Objednávka ${psOrder.id}: ${error.message}`);
        }
      }

    } catch (error: any) {
      result.errors.push(`Chyba synchronizácie objednávok: ${error.message}`);
    }

    return result;
  }

  // Synchronizácia zákazníkov
  async syncCustomers(): Promise<SyncResult> {
    const result: SyncResult = {
      customers: { imported: 0, updated: 0, failed: 0 },
      errors: []
    };

    try {
      const response = await this.api.get('/customers', {
        params: {
          display: 'full',
          limit: 1000
        }
      });

      const customers = response.data.customers || [];

      for (const psCustomer of customers) {
        try {
          const customerData = this.mapPrestaShopCustomer(psCustomer);
          
          // Kontrola existencie zákazníka
          const existing = await storage.getCustomerByEmail(
            psCustomer.email,
            this.config.tenantId
          );

          if (!existing) {
            await storage.createCustomer(customerData);
            result.customers!.imported++;
          } else {
            await storage.updateCustomer(
              existing.id,
              customerData,
              this.config.tenantId
            );
            result.customers!.updated++;
          }

        } catch (error: any) {
          result.customers!.failed++;
          result.errors.push(`Zákazník ${psCustomer.id}: ${error.message}`);
        }
      }

    } catch (error: any) {
      result.errors.push(`Chyba synchronizácie zákazníkov: ${error.message}`);
    }

    return result;
  }

  // Synchronizácia skladových zásob
  private async syncStockAvailable(): Promise<void> {
    try {
      const response = await this.api.get('/stock_availables', {
        params: {
          display: 'full'
        }
      });

      const stocks = response.data.stock_availables || [];

      for (const stock of stocks) {
        const productCode = `PS-${stock.id_product}`;
        const product = await storage.getProductByCode(productCode, this.config.tenantId);
        
        if (product) {
          await storage.updateProduct(
            product.id,
            { stock: parseInt(stock.quantity) || 0 },
            this.config.tenantId
          );
        }
      }
    } catch (error) {
      console.error('Chyba synchronizácie skladu:', error);
    }
  }

  // Mapovanie PrestaShop produktu na náš formát
  private mapPrestaShopProduct(psProduct: any): InsertProduct {
    const getLocalizedValue = (field: any) => {
      if (typeof field === 'string') return field;
      if (Array.isArray(field) && field.length > 0) {
        return field[0].value || field[0];
      }
      if (field && field.language) {
        if (Array.isArray(field.language)) {
          return field.language[0].value || field.language[0];
        }
        return field.language.value || field.language;
      }
      return field || '';
    };

    return {
      tenantId: this.config.tenantId,
      code: psProduct.reference || `PS-${psProduct.id}`,
      name: getLocalizedValue(psProduct.name),
      description: getLocalizedValue(psProduct.description),
      price: parseFloat(psProduct.price) || 0,
      stock: 0, // Skladové zásoby sa synchronizujú zvlášť
      active: psProduct.active === '1' || psProduct.active === true,
      
      // PrestaShop špecifické polia
      ean13: psProduct.ean13 || null,
      isbn: psProduct.isbn || null,
      upc: psProduct.upc || null,
      mpn: psProduct.mpn || null,
      
      weight: parseFloat(psProduct.weight) || 0,
      width: parseFloat(psProduct.width) || 0,
      height: parseFloat(psProduct.height) || 0,
      depth: parseFloat(psProduct.depth) || 0,
      
      idCategoryDefault: psProduct.id_category_default?.toString(),
      idManufacturer: psProduct.id_manufacturer?.toString(),
      idSupplier: psProduct.id_supplier?.toString(),
      
      wholesalePrice: parseFloat(psProduct.wholesale_price) || 0,
      idTaxRulesGroup: parseInt(psProduct.id_tax_rules_group) || 1,
      
      condition: psProduct.condition || 'new',
      showPrice: psProduct.show_price !== '0',
      onSale: psProduct.on_sale === '1',
      onlineOnly: psProduct.online_only === '1',
      
      // SEO
      metaTitle: getLocalizedValue(psProduct.meta_title),
      metaDescription: getLocalizedValue(psProduct.meta_description),
      metaKeywords: getLocalizedValue(psProduct.meta_keywords),
      linkRewrite: getLocalizedValue(psProduct.link_rewrite),
      
      // Externe ID pre spätné prepojenie
      externalId: psProduct.id?.toString(),
      externalSystem: 'prestashop',
      
      images: []
    };
  }

  // Mapovanie PrestaShop zákazníka
  private mapPrestaShopCustomer(psCustomer: any): InsertCustomer {
    return {
      tenantId: this.config.tenantId,
      name: `${psCustomer.firstname} ${psCustomer.lastname}`,
      email: psCustomer.email,
      phone: '', // PrestaShop nemá telefón v zákazníkovi
      
      // Dodatočné informácie
      notes: `PrestaShop ID: ${psCustomer.id}`,
      tags: ['prestashop-import'],
      totalSpent: 0, // Vypočíta sa z objednávok
      orderCount: 0, // Vypočíta sa z objednávok
      
      // Facebook/Social údaje
      facebookId: null,
      instagramHandle: null,
      profilePictureUrl: null,
      
      // Externe ID
      externalId: psCustomer.id?.toString(),
      externalSystem: 'prestashop'
    };
  }

  // Mapovanie PrestaShop objednávky
  private async mapPrestaShopOrder(psOrder: any, customerId?: string): Promise<InsertOrder> {
    // Získanie detailov objednávky
    const orderDetails = await this.getOrderDetails(psOrder.id);
    
    return {
      tenantId: this.config.tenantId,
      customerId: customerId || null,
      status: this.mapOrderStatus(psOrder.current_state),
      total: parseFloat(psOrder.total_paid) || 0,
      
      items: orderDetails.map((detail: any) => ({
        productId: null, // Musíme nájsť podľa kódu
        productCode: detail.product_reference || `PS-${detail.product_id}`,
        productName: detail.product_name,
        quantity: parseInt(detail.product_quantity) || 1,
        price: parseFloat(detail.unit_price_tax_incl) || 0,
        total: parseFloat(detail.total_price_tax_incl) || 0
      })),
      
      // Platobné informácie
      paymentMethod: psOrder.payment || 'unknown',
      paymentStatus: psOrder.valid === '1' ? 'paid' : 'pending',
      
      // Doprava
      shippingMethod: psOrder.carrier?.name || 'standard',
      shippingCost: parseFloat(psOrder.total_shipping) || 0,
      
      // Externe prepojenie
      externalOrderId: psOrder.id?.toString(),
      externalSystem: 'prestashop',
      
      // Poznámky
      notes: psOrder.note || '',
      
      // Adresy (ak máme)
      shippingAddress: await this.getAddress(psOrder.id_address_delivery),
      billingAddress: await this.getAddress(psOrder.id_address_invoice)
    };
  }

  // Získanie detailov objednávky
  private async getOrderDetails(orderId: string): Promise<any[]> {
    try {
      const response = await this.api.get(`/order_details`, {
        params: {
          'filter[id_order]': orderId,
          display: 'full'
        }
      });
      
      return response.data.order_details || [];
    } catch {
      return [];
    }
  }

  // Získanie adresy
  private async getAddress(addressId: string): Promise<any> {
    if (!addressId) return null;
    
    try {
      const response = await this.api.get(`/addresses/${addressId}`);
      const address = response.data.address;
      
      return {
        street: address.address1,
        city: address.city,
        postalCode: address.postcode,
        country: address.country,
        phone: address.phone || address.phone_mobile
      };
    } catch {
      return null;
    }
  }

  // Mapovanie stavu objednávky
  private mapOrderStatus(prestashopState: string): string {
    const statusMap: Record<string, string> = {
      '1': 'pending',      // Čaká na platbu
      '2': 'paid',         // Platba prijatá
      '3': 'processing',   // Príprava
      '4': 'shipped',      // Odoslané
      '5': 'delivered',    // Doručené
      '6': 'cancelled',    // Zrušené
      '7': 'refunded',     // Vrátené
      '8': 'error',        // Chyba platby
      '9': 'processing',   // Na sklade (vybavuje sa)
      '10': 'pending',     // Čaká na bankový prevod
      '11': 'pending',     // Čaká na platbu
      '12': 'paid'         // Platba na dobierku
    };
    
    return statusMap[prestashopState] || 'pending';
  }

  // Synchronizácia zákazníka z objednávky
  private async syncCustomerFromOrder(psOrder: any): Promise<Customer | undefined> {
    if (!psOrder.id_customer) return undefined;
    
    try {
      const response = await this.api.get(`/customers/${psOrder.id_customer}`);
      const psCustomer = response.data.customer;
      
      const customerData = this.mapPrestaShopCustomer(psCustomer);
      
      let customer = await storage.getCustomerByEmail(
        psCustomer.email,
        this.config.tenantId
      );
      
      if (!customer) {
        customer = await storage.createCustomer(customerData);
      }
      
      return customer;
    } catch (error) {
      console.error(`Chyba získania zákazníka ${psOrder.id_customer}:`, error);
      return undefined;
    }
  }

  // Export produktu späť do PrestaShop
  async exportProduct(product: Product): Promise<boolean> {
    try {
      const psProduct = {
        product: {
          reference: product.code,
          name: { language: { '@id': '1', '#text': product.name } },
          description: { language: { '@id': '1', '#text': product.description } },
          price: product.price,
          active: product.active ? '1' : '0',
          ean13: product.ean13,
          weight: product.weight,
          meta_title: { language: { '@id': '1', '#text': product.metaTitle } },
          meta_description: { language: { '@id': '1', '#text': product.metaDescription } }
        }
      };

      const xml = this.builder.buildObject(psProduct);
      
      if (product.externalId) {
        // Update existujúceho produktu
        await this.api.put(`/products/${product.externalId}`, xml, {
          headers: { 'Content-Type': 'text/xml' }
        });
      } else {
        // Vytvorenie nového produktu
        const response = await this.api.post('/products', xml, {
          headers: { 'Content-Type': 'text/xml' }
        });
        
        // Uloženie externe ID
        const newId = response.data.product?.id;
        if (newId) {
          await storage.updateProduct(
            product.id,
            { externalId: newId.toString(), externalSystem: 'prestashop' },
            product.tenantId
          );
        }
      }
      
      return true;
    } catch (error) {
      console.error('Chyba exportu produktu do PrestaShop:', error);
      return false;
    }
  }
}

// Singleton inštancia pre každého tenanta
const prestaShopInstances = new Map<string, PrestaShopService>();

export function getPrestaShopService(config: PrestaShopConfig): PrestaShopService {
  const key = `${config.tenantId}-${config.url}`;
  
  if (!prestaShopInstances.has(key)) {
    prestaShopInstances.set(key, new PrestaShopService(config));
  }
  
  return prestaShopInstances.get(key)!;
}