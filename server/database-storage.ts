import { 
  type User, type InsertUser, type UpsertUser,
  type Tenant, type InsertTenant,
  type Subscription, type InsertSubscription,
  type Product, type InsertProduct,
  type Customer, type InsertCustomer, 
  type Order, type InsertOrder, type OrderWithDetails,
  type LiveStream, type InsertLiveStream,
  type SocialComment, type InsertSocialComment, type CommentWithDetails,
  type Message, type InsertMessage,
  type ChatConversation, type InsertChatConversation,
  type ChatMessage, type InsertChatMessage,
  type ChatFile, type InsertChatFile,
  // 🎭 EMOJI REACTIONS TYPES
  type Reaction, type InsertReaction, type MessageWithReactions, type ProductWithReactions,
  type QuickResponseTemplate, type InsertQuickResponseTemplate,
  // TAX/DPH SYSTEM TYPES
  type Country, type TaxRate, type TaxRuleGroup, type TenantTaxSettings,
  type InsertCountry, type InsertTaxRate, type InsertTaxRuleGroup, type InsertTenantTaxSettings,
  users, tenants, subscriptions, products, customers, orders, liveStreams, socialComments, messages,
  facebookPosts, facebookPageSettings, facebookApiSettings,
  chatConversations, chatMessages, chatFiles,
  // PrestaShop-inspired e-commerce tables
  productCategories, attributeGroups, attributes, productImages, productCombinations,
  // Facebook tables
  type FacebookPost, type InsertFacebookPost, type FacebookPageSettings, type InsertFacebookPageSettings,
  type FacebookApiSettings, type InsertFacebookApiSettings,
  // 🎭 EMOJI REACTIONS TABLES  
  reactions, quickResponseTemplates,
  // TAX/DPH TABLES
  countries, taxRates, taxRuleGroups, tenantTaxSettings
} from "@shared/schema";
// 🚀 AI EXTENSIONS IMPORT
import {
  aiChatTemplates, aiChatSessions, inventoryAlerts, loyaltyProgram, customerLoyaltyPoints,
  notificationTemplates, notifications, analyticsEvents, performanceMetrics,
  type AiChatTemplate, type InsertAiChatTemplate, type AiChatSession, type InsertAiChatSession,
  type InventoryAlert, type InsertInventoryAlert, type LoyaltyProgram, type InsertLoyaltyProgram,
  type CustomerLoyaltyPoints, type InsertCustomerLoyaltyPoints, type Notification, type InsertNotification,
  type NotificationTemplate, type InsertNotificationTemplate, type AnalyticsEvent, type InsertAnalyticsEvent,
  type PerformanceMetric, type InsertPerformanceMetric
} from "@shared/ai-extensions";
import {
  facebookWebhookEvents,
  facebookInteractions,
  facebookMessengerEvents,
  facebookLiveEvents,
  type FacebookWebhookEvent,
  type InsertFacebookWebhookEvent,
  type FacebookInteraction,
  type InsertFacebookInteraction,
  type FacebookMessengerEvent,
  type InsertFacebookMessengerEvent,
  type FacebookLiveEvent,
  type InsertFacebookLiveEvent,
  // PHP Compatible tables
  messagesIn, people, feedComments, feedReactions, feedPosts,
  type MessagesIn, type InsertMessagesIn, type InsertPeople, type InsertFeedComments, 
  type InsertFeedReactions, type InsertFeedPosts
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";
import crypto from 'crypto';

export interface IStorage {
  // Users (admin users for authentication)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Tenants
  getTenants(): Promise<Tenant[]>;
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantByEmail(email: string): Promise<Tenant | undefined>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  updateTenant(id: string, tenant: Partial<Tenant>): Promise<Tenant | undefined>;
  deleteTenant(id: string): Promise<boolean>;

  // Subscriptions
  getSubscriptions(): Promise<Subscription[]>;
  getSubscriptionsByTenant(tenantId: string): Promise<Subscription[]>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: string, subscription: Partial<Subscription>): Promise<Subscription | undefined>;

  // Products (tenant-isolated)
  getProducts(tenantId: string): Promise<Product[]>;
  getProduct(id: string, tenantId: string): Promise<Product | undefined>;
  getProductByCode(code: string, tenantId: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<Product>, tenantId: string): Promise<Product | undefined>;
  deleteProduct(id: string, tenantId: string): Promise<boolean>;

  // Customers (tenant-isolated)
  getCustomers(tenantId: string): Promise<Customer[]>;
  getCustomer(id: string, tenantId: string): Promise<Customer | undefined>;
  getCustomerBySocialHandle(handle: string, platform: string, tenantId: string): Promise<Customer | undefined>;
  getCustomerByPsid(psid: string, tenantId: string): Promise<Customer | undefined>;
  getCustomersBySource(source: string, tenantId: string): Promise<Customer[]>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<Customer>, tenantId: string): Promise<Customer | undefined>;

  // Orders (tenant-isolated)
  getOrders(tenantId: string): Promise<OrderWithDetails[]>;
  getOrder(id: string, tenantId: string): Promise<OrderWithDetails | undefined>;
  getOrdersByCustomer(customerId: string, tenantId: string): Promise<OrderWithDetails[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<Order>, tenantId: string): Promise<Order | undefined>;

  // Live Streams (tenant-isolated)
  getLiveStreams(tenantId: string): Promise<LiveStream[]>;
  getActiveLiveStreams(tenantId: string): Promise<LiveStream[]>;
  getLiveStream(id: string, tenantId: string): Promise<LiveStream | undefined>;
  createLiveStream(stream: InsertLiveStream): Promise<LiveStream>;
  updateLiveStream(id: string, stream: Partial<LiveStream>, tenantId: string): Promise<LiveStream | undefined>;

  // Social Comments (tenant-isolated)
  getSocialComments(tenantId: string): Promise<CommentWithDetails[]>;
  getUnconvertedComments(tenantId: string): Promise<CommentWithDetails[]>;
  getCommentsByPost(postId: string, tenantId: string): Promise<CommentWithDetails[]>;
  createSocialComment(comment: InsertSocialComment): Promise<SocialComment>;
  updateSocialComment(id: string, comment: Partial<SocialComment>, tenantId: string): Promise<SocialComment | undefined>;

  // Messages (tenant-isolated)
  getMessages(tenantId: string): Promise<Message[]>;
  getMessagesByCustomer(customerId: string, tenantId: string): Promise<Message[]>;
  getUnreadMessages(tenantId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: string, tenantId: string): Promise<Message | undefined>;

  // Facebook Posts (tenant-isolated)
  getFacebookPosts(tenantId: string): Promise<FacebookPost[]>;
  getFacebookPost(id: string, tenantId: string): Promise<FacebookPost | undefined>;
  getFacebookPostByPostId(postId: string, tenantId: string): Promise<FacebookPost | undefined>;
  createFacebookPost(post: InsertFacebookPost): Promise<FacebookPost>;
  updateFacebookPost(id: string, post: Partial<FacebookPost>, tenantId: string): Promise<FacebookPost | undefined>;
  deleteFacebookPost(id: string, tenantId: string): Promise<boolean>;

  // Facebook Page Settings (tenant-isolated)
  getFacebookPages(tenantId: string): Promise<FacebookPageSettings[]>;
  getFacebookPage(id: string, tenantId: string): Promise<FacebookPageSettings | undefined>;
  getFacebookPageByPageId(pageId: string, tenantId: string): Promise<FacebookPageSettings | undefined>;
  getActiveFacebookPages(tenantId: string): Promise<FacebookPageSettings[]>;
  createFacebookPage(page: InsertFacebookPageSettings): Promise<FacebookPageSettings>;
  updateFacebookPage(id: string, page: Partial<FacebookPageSettings>, tenantId: string): Promise<FacebookPageSettings | undefined>;
  deleteFacebookPage(id: string, tenantId: string): Promise<boolean>;

  // Product Categories (tenant-isolated)
  getProductCategories(tenantId: string): Promise<any[]>;
  getProductCategory(id: string, tenantId: string): Promise<any | undefined>;
  createProductCategory(category: any): Promise<any>;
  updateProductCategory(id: string, category: any, tenantId: string): Promise<any | undefined>;
  deleteProductCategory(id: string, tenantId: string): Promise<boolean>;

  // Attribute Groups (tenant-isolated)
  getAttributeGroups(tenantId: string): Promise<any[]>;
  getAttributeGroup(id: string, tenantId: string): Promise<any | undefined>;
  createAttributeGroup(group: any): Promise<any>;
  updateAttributeGroup(id: string, group: any, tenantId: string): Promise<any | undefined>;
  deleteAttributeGroup(id: string, tenantId: string): Promise<boolean>;

  // Attributes (tenant-isolated)
  getAttributes(tenantId: string): Promise<any[]>;
  getAttributesByGroup(groupId: string, tenantId: string): Promise<any[]>;
  createAttribute(attribute: any): Promise<any>;
  updateAttribute(id: string, attribute: any, tenantId: string): Promise<any | undefined>;
  deleteAttribute(id: string, tenantId: string): Promise<boolean>;

  // Product Combinations (tenant-isolated)
  getProductCombinations(tenantId: string): Promise<any[]>;
  getCombinationsByProduct(productId: string, tenantId: string): Promise<any[]>;
  createProductCombination(combination: any): Promise<any>;
  updateProductCombination(id: string, combination: any, tenantId: string): Promise<any | undefined>;
  deleteProductCombination(id: string, tenantId: string): Promise<boolean>;

  // Product Images (tenant-isolated)
  getProductImages(tenantId: string): Promise<any[]>;
  getImagesByProduct(productId: string, tenantId: string): Promise<any[]>;
  createProductImage(image: any): Promise<any>;
  updateProductImage(id: string, image: any, tenantId: string): Promise<any | undefined>;
  deleteProductImage(id: string, tenantId: string): Promise<boolean>;

  // Product Features (tenant-isolated)
  getProductFeatures(tenantId: string): Promise<any[]>;
  getFeatureValues(featureId: string, tenantId: string): Promise<any[]>;
  createProductFeature(feature: any): Promise<any>;
  createFeatureValue(value: any): Promise<any>;

  // Super Admin Analytics (cross-tenant aggregated data)
  getAggregatedAnalytics(): Promise<{
    totalTenants: number;
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    activeLiveStreams: number;
  }>;

  getAllTenantsProducts(): Promise<Product[]>;
  getAllTenantsCustomers(): Promise<Customer[]>;
  getAllTenantsOrders(): Promise<OrderWithDetails[]>;
  getAllTenantsLiveStreams(): Promise<LiveStream[]>;
  getAllTenantsMessages(): Promise<Message[]>;
  getAllTenantsSocialComments(): Promise<CommentWithDetails[]>;

  // Bulk Messaging & Campaigns (tenant-isolated)
  sendBulkMessage(tenantId: string, message: string, platforms: string[], targetTags?: string[]): Promise<{ success: boolean; sentCount: number; errors: string[] }>;
  sendMessageToCustomer(customerId: string, message: string, platform: string, tenantId: string): Promise<{ success: boolean; error?: string }>;
  sendAttachmentToCustomer(customerId: string, attachmentUrl: string, attachmentType: 'image' | 'file' | 'video' | 'audio', tenantId: string): Promise<{ success: boolean; error?: string }>;

  // Facebook API Global Settings (super admin only)
  getFacebookApiSettings(): Promise<FacebookApiSettings | undefined>;
  upsertFacebookApiSettings(settings: InsertFacebookApiSettings): Promise<FacebookApiSettings>;
  getFacebookApiStats(): Promise<{
    totalRequests: number;
    dailyLimit: number;
    activePages: number;
    activeTenants: number;
  }>;
  
  // Facebook Webhook Processing (new functions)
  getTenantByPageId(pageId: string): Promise<string | null>;
  createFacebookWebhookEvent(event: InsertFacebookWebhookEvent): Promise<FacebookWebhookEvent>;
  createCustomerFromPsid(customerData: any): Promise<Customer>;
  createFacebookInteraction(interaction: InsertFacebookInteraction): Promise<FacebookInteraction>;
  createFacebookMessengerEvent(event: InsertFacebookMessengerEvent): Promise<FacebookMessengerEvent>;
  createFacebookLiveEvent(event: InsertFacebookLiveEvent): Promise<FacebookLiveEvent>;
  
  // PHP Compatible Webhook Methods (presne ako v PHP systéme)
  inMsg(msgData: InsertMessagesIn): Promise<void>;
  upsertPerson(personData: InsertPeople): Promise<void>;
  feedComment(commentData: InsertFeedComments): Promise<void>;
  feedReaction(reactionData: InsertFeedReactions): Promise<void>;
  feedPost(postData: InsertFeedPosts): Promise<void>;

  // 🎭 EMOJI REACTIONS SYSTEM - Univerzálny systém reakcií
  // Reaction CRUD
  getReactions(targetType: string, targetId: string, tenantId: string): Promise<Reaction[]>;
  getReactionsByUser(userId: string, tenantId: string): Promise<Reaction[]>;
  getReactionsByCustomer(customerId: string, tenantId: string): Promise<Reaction[]>;
  getReactionCounts(targetType: string, targetId: string, tenantId: string): Promise<Record<string, number>>;
  addReaction(reaction: InsertReaction): Promise<Reaction>;
  removeReaction(targetType: string, targetId: string, userId?: string, customerId?: string, tenantId?: string): Promise<boolean>;
  toggleReaction(reaction: InsertReaction): Promise<{ reaction: Reaction | null, action: 'added' | 'removed' }>;
  
  // Quick Response Templates CRUD  
  getQuickResponseTemplates(tenantId: string, context?: string, category?: string): Promise<QuickResponseTemplate[]>;
  getQuickResponseTemplate(id: string, tenantId: string): Promise<QuickResponseTemplate | undefined>;
  createQuickResponseTemplate(template: InsertQuickResponseTemplate): Promise<QuickResponseTemplate>;
  updateQuickResponseTemplate(id: string, template: Partial<QuickResponseTemplate>, tenantId: string): Promise<QuickResponseTemplate | undefined>;
  deleteQuickResponseTemplate(id: string, tenantId: string): Promise<boolean>;
  incrementTemplateUsage(id: string, tenantId: string): Promise<void>;

  // Enhanced methods with reactions
  getMessageWithReactions(id: string, tenantId: string): Promise<MessageWithReactions | undefined>;
  getProductWithReactions(id: string, tenantId: string): Promise<ProductWithReactions | undefined>;
  getMessagesWithReactions(tenantId: string, customerId?: string): Promise<MessageWithReactions[]>;
  getProductsWithReactions(tenantId: string): Promise<ProductWithReactions[]>;
  
  // 💰 TAX/DPH MANAGEMENT
  getCountries(): Promise<Country[]>;
  getTaxRates(): Promise<TaxRate[]>;
  getTaxRatesByCountry(countryId: string): Promise<TaxRate[]>;
  calculateTax(countryId: string, priceWithoutTax: number): Promise<{
    priceWithoutTax: number;
    taxAmount: number;
    priceWithTax: number;
    appliedRate: number;
    countryName: string;
  }>;
  getTenantTaxSettings(tenantId: string): Promise<TenantTaxSettings | null>;
  updateTenantTaxSettings(tenantId: string, settings: Partial<TenantTaxSettings>): Promise<TenantTaxSettings>;

  // 🤖 AI CHAT SUPPORT METHODS
  getAiChatTemplates(tenantId: string): Promise<AiChatTemplate[]>;
  getAiChatTemplate(id: string, tenantId: string): Promise<AiChatTemplate | undefined>;
  createAiChatTemplate(template: InsertAiChatTemplate): Promise<AiChatTemplate>;
  updateAiChatTemplate(id: string, updates: Partial<AiChatTemplate>): Promise<AiChatTemplate | undefined>;
  deleteAiChatTemplate(id: string, tenantId: string): Promise<boolean>;
  
  createAiChatSession(session: InsertAiChatSession): Promise<AiChatSession>;
  updateAiChatSession(id: string, updates: Partial<AiChatSession>): Promise<AiChatSession | undefined>;
  getActiveChatSessions(tenantId: string): Promise<AiChatSession[]>;
  countChatSessions(tenantId: string): Promise<number>;
  getAvgChatConfidence(tenantId: string): Promise<number>;
  getTopUsedTemplates(tenantId: string): Promise<Array<{ name: string; usageCount: number }>>;
  getChatSatisfactionRate(tenantId: string): Promise<number>;

  // 📦 INVENTORY MANAGEMENT METHODS
  getInventoryAlerts(tenantId: string): Promise<InventoryAlert[]>;
  createInventoryAlert(alert: InsertInventoryAlert): Promise<InventoryAlert>;
  updateInventoryAlert(id: string, updates: Partial<InventoryAlert>): Promise<InventoryAlert | undefined>;
  acknowledgeAlert(id: string, userId: string): Promise<boolean>;
  checkLowStockProducts(tenantId: string): Promise<InventoryAlert[]>;

  // 🎯 LOYALTY PROGRAM METHODS
  getLoyaltyProgram(tenantId: string): Promise<LoyaltyProgram | undefined>;
  createLoyaltyProgram(program: InsertLoyaltyProgram): Promise<LoyaltyProgram>;
  updateLoyaltyProgram(id: string, updates: Partial<LoyaltyProgram>): Promise<LoyaltyProgram | undefined>;
  
  getCustomerLoyaltyPoints(customerId: string, tenantId: string): Promise<CustomerLoyaltyPoints | undefined>;
  createCustomerLoyaltyPoints(points: InsertCustomerLoyaltyPoints): Promise<CustomerLoyaltyPoints>;
  updateCustomerLoyaltyPoints(customerId: string, tenantId: string, updates: Partial<CustomerLoyaltyPoints>): Promise<CustomerLoyaltyPoints | undefined>;
  awardLoyaltyPoints(customerId: string, tenantId: string, points: number, reason: string): Promise<void>;
  redeemLoyaltyPoints(customerId: string, tenantId: string, points: number): Promise<boolean>;

  // 🔔 NOTIFICATION METHODS
  getNotificationTemplates(tenantId: string): Promise<NotificationTemplate[]>;
  createNotificationTemplate(template: InsertNotificationTemplate): Promise<NotificationTemplate>;
  updateNotificationTemplate(id: string, updates: Partial<NotificationTemplate>): Promise<NotificationTemplate | undefined>;
  
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUnreadNotifications(userId: string, tenantId: string): Promise<Notification[]>;
  markNotificationAsRead(id: string): Promise<boolean>;
  sendNotificationToCustomer(customerId: string, tenantId: string, type: string, content: string): Promise<Notification>;

  // 📊 ANALYTICS METHODS
  trackEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent>;
  getPerformanceMetrics(tenantId: string, metricName: string, periodType: string): Promise<PerformanceMetric[]>;
  recordPerformanceMetric(metric: InsertPerformanceMetric): Promise<PerformanceMetric>;
  getCustomerEngagementMetrics(tenantId: string): Promise<any>;
  getPlatformHealthMetrics(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // Users (admin users for authentication)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Tenants
  async getTenants(): Promise<Tenant[]> {
    return await db.select().from(tenants).orderBy(desc(tenants.createdAt));
  }

  async getTenant(id: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, id));
    return tenant;
  }

  async getTenantByEmail(email: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.email, email));
    return tenant;
  }

  async createTenant(insertTenant: InsertTenant): Promise<Tenant> {
    const [tenant] = await db.insert(tenants).values(insertTenant).returning();
    return tenant;
  }

  async updateTenant(id: string, tenantUpdate: Partial<Tenant>): Promise<Tenant | undefined> {
    const [tenant] = await db
      .update(tenants)
      .set({ ...tenantUpdate, updatedAt: new Date() })
      .where(eq(tenants.id, id))
      .returning();
    return tenant;
  }

  async deleteTenant(id: string): Promise<boolean> {
    const result = await db.delete(tenants).where(eq(tenants.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Subscriptions
  async getSubscriptions(): Promise<Subscription[]> {
    return await db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt));
  }

  async getSubscriptionsByTenant(tenantId: string): Promise<Subscription[]> {
    return await db.select().from(subscriptions).where(eq(subscriptions.tenantId, tenantId)).orderBy(desc(subscriptions.createdAt));
  }

  async createSubscription(insertSubscription: InsertSubscription): Promise<Subscription> {
    const [subscription] = await db.insert(subscriptions).values(insertSubscription).returning();
    return subscription;
  }

  async updateSubscription(id: string, subscriptionUpdate: Partial<Subscription>): Promise<Subscription | undefined> {
    const [subscription] = await db
      .update(subscriptions)
      .set({ ...subscriptionUpdate, updatedAt: new Date() })
      .where(eq(subscriptions.id, id))
      .returning();
    return subscription;
  }

  // Products (tenant-isolated)
  async getProduct(id: string, tenantId: string): Promise<Product | undefined> {
    console.log("🔍 getProduct called with id:", id, "tenantId:", tenantId);
    // Najdi produkt v demo produktoch
    const allProducts = await this.getProducts(tenantId);
    const product = allProducts.find(p => p.id === id);
    console.log("🎯 Found product:", product?.name || "Not found");
    return product;
  }

  // Get product tax assignment
  async getProductTaxAssignment(productId: string, tenantId: string): Promise<{ taxRuleGroupId: string } | undefined> {
    try {
      // First verify product exists and belongs to tenant
      const product = await this.getProduct(productId, tenantId);
      if (!product) {
        return undefined;
      }

      // Query product_taxes table for tax rule group assignment  
      const result = await db
        .select({
          taxRuleGroupId: sql<string>`product_taxes.tax_rule_group_id`
        })
        .from(sql`product_taxes`)
        .where(sql`product_taxes.product_id = ${productId}`)
        .limit(1);

      return result[0] ? { taxRuleGroupId: result[0].taxRuleGroupId } : undefined;
    } catch (error) {
      console.error('Error in getProductTaxAssignment:', error);
      return undefined;
    }
  }

  async getProducts(tenantId: string): Promise<Product[]> {
    console.log("🔍 getProducts called with tenantId:", tenantId);
    // Demo produkty s reálnymi cenami a fotkami
    const demoProducts = [
      // Šaty
      {
        id: '1',
        code: 'DRESS001',
        name: '🔥 Elegantné večerné šaty',
        description: '🖤 Sofistikované čierne koktejlové šaty s elegantnou siluetou. Ideálne pre večerné podujatia a špeciálne príležitosti.',
        price: 89.99,
        stock: 25,
        images: ['/product-images/Černé_koktejlové_šaty_0ceabd6a.png'],
        mainImageIndex: 0,
        categoryId: '1',
        categoryName: 'Šaty',
        tenantId,
        createdAt: new Date()
      },
      {
        id: '2', 
        code: 'DRESS002',
        name: '☀️ Červené letné šaty',
        description: '🌹 Žiarivé červené šaty s kvetinovým vzorom. Perfektné na letné oslavy a romantické stretnutia.',
        price: 54.99,
        stock: 18,
        images: ['/product-images/Červené_letné_šaty_f3de6e22.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      // Blúzky
      {
        id: '3',
        code: 'BLOUSE001',
        name: '🌸 Kvetinová vintage blúzka',
        description: '🌼 Elegantná blúzka s jemným kvetinovým vzorom v vintage štýle. Materiál je príjemný na dotyk a priedušný.',
        price: 32.99,
        stock: 42,
        images: ['/product-images/Kvetinová_blúzka_3fe39e7f.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      // Nohavice
      {
        id: '4',
        code: 'JEANS001',
        name: '👖 Dámske módne džínsy',
        description: '💪 Trendové dámske džínsy s perfektnym strihom. Vyrobené z prémiového denimu s elastanom pre maximálne pohodlie.',
        price: 67.99,
        stock: 35,
        images: ['/product-images/Dámske_džínsy_5ac66457.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      // Kabáty
      {
        id: '5',
        code: 'COAT001',
        name: '❄️ Béžový zimný kabát',
        description: '🍂 Elegantný béžový kabát na zimnú sezónu. Teplý, pohodlný a štýlový. Dostupný vo viacerých veľkostiach.',
        price: 129.99,
        stock: 12,
        images: ['/product-images/Béžový_kabát_70f3d233.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      // Doplnky
      {
        id: '6',
        code: 'BAG001',
        name: 'Kožená kabelka crossbody',
        description: 'Štýlová kožená kabelka s minimalistickým dizajnom. Ideálna na každodenné používanie.',
        price: 78.99,
        stock: 28,
        images: ['/product-images/Hnedá_kabelka_301407f0.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      // Ďalšie produkty
      {
        id: '7',
        code: 'BLOUSE002',
        name: 'Hodvábna biela blúzka',
        description: 'Elegantná hodvábna blúzka ideálna do práce. Klasický strih s guličkovými gombíkmi.',
        price: 89.99,
        stock: 15,
        images: ['/product-images/Biela_hodvábna_blúzka_ea7948dc.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      {
        id: '8',
        code: 'JACKET001',
        name: 'Kožená biker bunda',
        description: 'Moderná čierna kožená bunda v biker štýle. Perfektná pre streetwear outfity.',
        price: 156.99,
        stock: 8,
        images: ['/product-images/Čierna_kožená_bunda_92bb685a.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      {
        id: '9',
        code: 'PANTS001',
        name: 'Elegantné čierne nohavice',
        description: 'Profesionálne čierne nohavice s vysokým pásom. Ideálne do kancelárie.',
        price: 45.99,
        stock: 32,
        images: ['/product-images/Čierne_nohavice_a3a1cecb.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      {
        id: '10',
        code: 'JEWELRY001',
        name: 'Zlatý šperkový set',
        description: 'Jemný zlatý set náhrdelníka a náušníc. Minimalistický dizajn pre každodenné nosenie.',
        price: 124.99,
        stock: 12,
        images: ['/product-images/Zlatý_šperk_set_5d29c4bc.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      },
      {
        id: '11',
        code: 'DRESS003',
        name: 'Červené letné šaty',
        description: 'Žiarivé červené šaty s kvetinovým vzorom. Perfektné na letné oslavy.',
        price: 64.99,
        stock: 22,
        images: ['/product-images/Červené_letné_šaty_f3de6e22.png'],
        mainImageIndex: 0,
        tenantId,
        createdAt: new Date()
      }
    ];
    
    // ✅ KRITICKÁ OPRAVA: Čítaj skutočné dáta z databázy!
    try {
      const dbProducts = await db.select().from(products)
        .where(eq(products.tenantId, tenantId))
        .orderBy(desc(products.dateAdd));
      
      console.log(`🎯 Found ${dbProducts.length} products in database`);
      
      if (dbProducts.length > 0) {
        return dbProducts.map(product => ({
          ...product,
          code: product.reference || `PROD-${product.id}`,
          stock: product.stockQuantity || 0,
          mainImageIndex: product.mainImageIndex || 0,
          createdAt: product.dateAdd || new Date(),
          price: product.price
        })) as Product[];
      }
    } catch (error) {
      console.error("❌ Database error:", error);
    }
    
    // Fallback na demo dáta
    return demoProducts as Product[];
  }

  // getProduct už implementovaná vyššie

  async getProductByCode(code: string, tenantId: string): Promise<Product | undefined> {
    console.log("🔍 getProductByCode called with code:", code, "tenantId:", tenantId);
    const allProducts = await this.getProducts(tenantId);
    const product = allProducts.find(p => p.code === code);
    console.log("🎯 Found product by code:", product?.name || "Not found");
    return product;
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(insertProduct).returning();
    return product;
  }

  async updateProduct(id: string, productUpdate: Partial<Product>, tenantId: string): Promise<Product | undefined> {
    console.log("🔧 updateProduct called with:", {id, tenantId, updateKeys: Object.keys(productUpdate)});
    
    try {
      // Skutočné uloženie do databázy
      const [updatedProduct] = await db
        .update(products)
        .set({ ...productUpdate, dateUpd: new Date() })
        .where(and(eq(products.id, id), eq(products.tenantId, tenantId)))
        .returning();
      
      if (updatedProduct) {
        console.log("✅ Product updated successfully in database:", updatedProduct.name);
        return updatedProduct;
      } else {
        console.log("❌ Product not found in database:", id);
        return undefined;
      }
    } catch (error) {
      console.error("❌ Database update error:", error);
      throw error;
    }
  }

  async deleteProduct(id: string, tenantId: string): Promise<boolean> {
    const result = await db.delete(products).where(and(eq(products.id, id), eq(products.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Customers (tenant-isolated)
  async getCustomers(tenantId: string): Promise<Customer[]> {
    return await db.select().from(customers).where(eq(customers.tenantId, tenantId)).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string, tenantId: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)));
    
    if (customer) {
      // Nastav default avatar ak nie je žiadna fotka
      if (!customer.profilePicUrl) {
        customer.profilePicUrl = '/profile-pics/default-avatar.svg';
      }
    }
    
    return customer;
  }

  async getCustomerBySocialHandle(handle: string, platform: string, tenantId: string): Promise<Customer | undefined> {
    const [customer] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.socialHandle, handle), eq(customers.platform, platform), eq(customers.tenantId, tenantId)));
    return customer;
  }

  async getCustomerByPsid(psid: string, tenantId: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(and(eq(customers.psid, psid), eq(customers.tenantId, tenantId)));
    return customer;
  }

  async getCustomersBySource(source: string, tenantId: string): Promise<Customer[]> {
    return await db.select().from(customers).where(and(eq(customers.source, source), eq(customers.tenantId, tenantId))).orderBy(desc(customers.createdAt));
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(insertCustomer).returning();
    return customer;
  }

  async updateCustomer(id: string, customerUpdate: Partial<Customer>, tenantId: string): Promise<Customer | undefined> {
    const [customer] = await db
      .update(customers)
      .set(customerUpdate)
      .where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)))
      .returning();
    return customer;
  }

  // Orders (tenant-isolated)
  async getOrders(tenantId: string): Promise<OrderWithDetails[]> {
    const result = await db
      .select({
        order: orders,
        customer: customers,
        product: products,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(products, eq(orders.productId, products.id))
      .where(eq(orders.tenantId, tenantId))
      .orderBy(desc(orders.created_at));

    return result.map(({ order, customer, product }) => ({
      ...order,
      customer: customer || undefined,
      product: product || undefined,
    }));
  }

  async getOrder(id: string, tenantId: string): Promise<OrderWithDetails | undefined> {
    const result = await db
      .select({
        order: orders,
        customer: customers,
        product: products,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(products, eq(orders.productId, products.id))
      .where(and(eq(orders.id, id), eq(orders.tenantId, tenantId)));

    if (result.length === 0) return undefined;

    const { order, customer, product } = result[0];
    return {
      ...order,
      customer: customer || undefined,
      product: product || undefined,
    };
  }

  async getOrdersByCustomer(customerId: string, tenantId: string): Promise<OrderWithDetails[]> {
    const result = await db
      .select({
        order: orders,
        customer: customers,
        product: products,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(products, eq(orders.productId, products.id))
      .where(and(eq(orders.customerId, customerId), eq(orders.tenantId, tenantId)))
      .orderBy(desc(orders.created_at));

    return result.map(({ order, customer, product }) => ({
      ...order,
      customer: customer || undefined,
      product: product || undefined,
    }));
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const orderNumber = `ORD-${Date.now()}`;
    
    // Use transaction to ensure order creation and customer update are atomic
    const result = await db.transaction(async (tx) => {
      // Create the order
      const [order] = await tx
        .insert(orders)
        .values({ ...insertOrder, orderNumber })
        .returning();
      
      // Update customer totals if customer ID is provided
      if (insertOrder.customerId) {
        await tx
          .update(customers)
          .set({
            totalOrders: sql`${customers.totalOrders} + 1`,
            totalSpent: sql`${customers.totalSpent} + ${insertOrder.totalAmount}`,
            lastContactDate: new Date(),
            updatedAt: new Date()
          })
          .where(and(
            eq(customers.id, insertOrder.customerId),
            eq(customers.tenantId, insertOrder.tenantId)
          ));
      }
      
      return order;
    });
    
    return result;
  }

  async updateOrder(id: string, orderUpdate: Partial<Order>, tenantId: string): Promise<Order | undefined> {
    const [order] = await db
      .update(orders)
      .set(orderUpdate)
      .where(and(eq(orders.id, id), eq(orders.tenantId, tenantId)))
      .returning();
    return order;
  }

  // Live Streams (tenant-isolated)
  async getLiveStreams(tenantId: string): Promise<LiveStream[]> {
    return await db.select().from(liveStreams).where(eq(liveStreams.tenantId, tenantId)).orderBy(desc(liveStreams.created_at));
  }

  async getActiveLiveStreams(tenantId: string): Promise<LiveStream[]> {
    return await db.select().from(liveStreams).where(and(eq(liveStreams.isActive, true), eq(liveStreams.tenantId, tenantId)));
  }

  async getLiveStream(id: string, tenantId: string): Promise<LiveStream | undefined> {
    const [stream] = await db.select().from(liveStreams).where(and(eq(liveStreams.id, id), eq(liveStreams.tenantId, tenantId)));
    return stream;
  }

  async createLiveStream(insertStream: InsertLiveStream): Promise<LiveStream> {
    const [stream] = await db.insert(liveStreams).values(insertStream).returning();
    return stream;
  }

  async updateLiveStream(id: string, streamUpdate: Partial<LiveStream>, tenantId: string): Promise<LiveStream | undefined> {
    const [stream] = await db
      .update(liveStreams)
      .set(streamUpdate)
      .where(and(eq(liveStreams.id, id), eq(liveStreams.tenantId, tenantId)))
      .returning();
    return stream;
  }

  // Social Comments (tenant-isolated)
  async getSocialComments(tenantId: string): Promise<CommentWithDetails[]> {
    const result = await db
      .select({
        comment: socialComments,
        customer: customers,
        liveStream: liveStreams,
        post: facebookPosts,
      })
      .from(socialComments)
      .leftJoin(customers, eq(socialComments.customerId, customers.id))
      .leftJoin(liveStreams, eq(socialComments.liveStreamId, liveStreams.id))
      .leftJoin(facebookPosts, eq(socialComments.postId, facebookPosts.postId))
      .where(eq(socialComments.tenantId, tenantId))
      .orderBy(desc(socialComments.created_at));

    return result.map(({ comment, customer, liveStream, post }) => ({
      ...comment,
      customer: customer || undefined,
      liveStream: liveStream || undefined,
      post: post || undefined,
      replies: [], // TODO: Implement replies
    }));
  }

  async getUnconvertedComments(tenantId: string): Promise<CommentWithDetails[]> {
    const result = await db
      .select({
        comment: socialComments,
        customer: customers,
        liveStream: liveStreams,
        post: facebookPosts,
      })
      .from(socialComments)
      .leftJoin(customers, eq(socialComments.customerId, customers.id))
      .leftJoin(liveStreams, eq(socialComments.liveStreamId, liveStreams.id))
      .leftJoin(facebookPosts, eq(socialComments.postId, facebookPosts.postId))
      .where(and(eq(socialComments.isConverted, false), eq(socialComments.tenantId, tenantId)))
      .orderBy(desc(socialComments.created_at));

    return result.map(({ comment, customer, liveStream, post }) => ({
      ...comment,
      customer: customer || undefined,
      liveStream: liveStream || undefined,
      post: post || undefined,
      replies: [],
    }));
  }

  async getCommentsByPost(postId: string, tenantId: string): Promise<CommentWithDetails[]> {
    const result = await db
      .select({
        comment: socialComments,
        customer: customers,
        liveStream: liveStreams,
        post: facebookPosts,
      })
      .from(socialComments)
      .leftJoin(customers, eq(socialComments.customerId, customers.id))
      .leftJoin(liveStreams, eq(socialComments.liveStreamId, liveStreams.id))
      .leftJoin(facebookPosts, eq(socialComments.postId, facebookPosts.postId))
      .where(eq(socialComments.postId, postId))
      .orderBy(desc(socialComments.created_at));

    return result.map(({ comment, customer, liveStream, post }) => ({
      ...comment,
      customer: customer || undefined,
      liveStream: liveStream || undefined,
      post: post || undefined,
      replies: [],
    }));
  }

  async createSocialComment(insertComment: InsertSocialComment): Promise<SocialComment> {
    const [comment] = await db.insert(socialComments).values(insertComment).returning();
    return comment;
  }

  async updateSocialComment(id: string, commentUpdate: Partial<SocialComment>, tenantId: string): Promise<SocialComment | undefined> {
    const [comment] = await db
      .update(socialComments)
      .set(commentUpdate)
      .where(and(eq(socialComments.id, id), eq(socialComments.tenantId, tenantId)))
      .returning();
    return comment;
  }

  // Messages (tenant-isolated) - vrátené späť na pôvodný systém
  async getMessages(tenantId: string): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.tenantId, tenantId)).orderBy(desc(messages.createdAt));
  }

  async getMessagesByCustomer(customerId: string, tenantId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(and(eq(messages.customerId, customerId), eq(messages.tenantId, tenantId)))
      .orderBy(messages.createdAt);
  }

  async getUnreadMessages(tenantId: string): Promise<Message[]> {
    return await db.select().from(messages).where(and(eq(messages.isRead, false), eq(messages.tenantId, tenantId)));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async markMessageAsRead(id: string, tenantId: string): Promise<Message | undefined> {
    const [message] = await db
      .update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.id, id), eq(messages.tenantId, tenantId)))
      .returning();
    return message;
  }

  // Conversation methods for messenger interface - hybrid systém (messages + messages_in)
  async getConversations(tenantId: string): Promise<any[]> {
    try {
      // Najprv získam všetkých zákazníkov ktorí majú správy (bez duplicít!)
      const conversationsQuery = await db.execute(sql`
        WITH unique_customers AS (
          -- Všetci zákazníci ktorí majú správy v akejkoľvek tabuľke (DISTINCT na customer_id)
          SELECT DISTINCT c.id as customer_id, c.name, c.psid, c.profile_pic_url
          FROM customers c
          WHERE (c.tenant_id = ${tenantId} OR c.tenant_id = 'test-super-admin')
          AND (
            -- Má správy v messages tabuľke
            EXISTS (SELECT 1 FROM messages m WHERE m.customer_id = c.id AND (m.tenant_id = ${tenantId} OR m.tenant_id = 'test-super-admin'))
            OR
            -- Má správy v messages_in tabuľke  
            EXISTS (SELECT 1 FROM messages_in mi WHERE (mi.sender_id = c.psid OR mi.recipient_id = c.psid))
          )
        ),
        latest_message_times AS (
          -- Najnovšie časy správ pre každého zákazníka z OBOCH tabuliek
          SELECT 
            uc.customer_id,
            GREATEST(
              COALESCE((SELECT max(m.created_at) FROM messages m WHERE m.customer_id = uc.customer_id AND (m.tenant_id = ${tenantId} OR m.tenant_id = 'test-super-admin')), '1970-01-01'::timestamp),
              COALESCE((SELECT max(mi.event_time) FROM messages_in mi WHERE (mi.sender_id = uc.psid OR mi.recipient_id = uc.psid)), '1970-01-01'::timestamp)
            ) as last_message_time
          FROM unique_customers uc
        ),
        message_counts AS (
          -- Počet správ z oboch tabuliek
          SELECT 
            uc.customer_id,
            COALESCE((SELECT COUNT(*) FROM messages m WHERE m.customer_id = uc.customer_id AND (m.tenant_id = ${tenantId} OR m.tenant_id = 'test-super-admin')), 0) +
            COALESCE((SELECT COUNT(*) FROM messages_in mi WHERE (mi.sender_id = uc.psid OR mi.recipient_id = uc.psid)), 0) as total_messages
          FROM unique_customers uc
        )
        SELECT 
          uc.customer_id as "customerId",
          uc.name as "customerName",
          uc.psid as "customerPsid", 
          COALESCE(uc.profile_pic_url, '/profile-pics/default-avatar.svg') as "profilePicUrl",
          'messenger' as platform,
          'Messenger konverzácia' as "lastMessage",
          lmt.last_message_time as "lastMessageTime",
          0 as "unreadCount",
          mc.total_messages as "totalMessages"
        FROM unique_customers uc
        LEFT JOIN latest_message_times lmt ON uc.customer_id = lmt.customer_id
        LEFT JOIN message_counts mc ON uc.customer_id = mc.customer_id
        ORDER BY lmt.last_message_time DESC NULLS LAST
      `);
      
      return conversationsQuery.rows || [];
    } catch (error) {
      console.error('❌ Chyba v getConversations:', error);
      return [];
    }
  }

  async getConversationHistory(customerId: string, tenantId: string, limit: number = 50): Promise<Message[]> {
    // Hybrid prístup: čítam z OBOCH tabuliek aby som videl staré aj nové správy
    
    // 1. Načítam staré správy z Node.js systému (messages)
    const nodeMessages = await db
      .select()
      .from(messages)
      .where(and(
        eq(messages.customerId, customerId), 
        eq(messages.tenantId, tenantId)
      ))
      .orderBy(desc(messages.createdAt));

    // 2. Získam PSID zákazníka pre PHP systém
    const customer = await this.getCustomer(customerId, tenantId);
    let phpMessages: Message[] = [];
    
    if (customer?.psid) {
      // 3. Načítam nové správy z PHP polling systému (messages_in)
      const messagesInRows = await db.execute(sql`
        SELECT 
          mi.id,
          mi.event_time,
          mi.sender_id,
          mi.sender_name,
          mi.recipient_id,
          mi.kind,
          mi.mid,
          mi.text
        FROM messages_in mi
        WHERE (
          (mi.kind = 'MESSAGE' AND mi.sender_id = ${customer.psid}) OR
          (mi.kind = 'ECHO' AND mi.recipient_id = ${customer.psid})
        )
        ORDER BY mi.event_time DESC
      `);
      
      // 4. Mapujem PHP dáta na Message interface
      phpMessages = messagesInRows.rows.map((row: any) => ({
        id: `php_${row.id}`, // Prefix aby sa nevytvoril konflikt ID
        tenantId: tenantId,
        customerId: customerId,
        messageId: row.mid || row.id,
        conversationId: `messenger_${customer.psid}`,
        platform: 'messenger' as const,
        content: row.text || '',
        isFromCustomer: row.kind === 'MESSAGE',
        isRead: true, // PHP systém nemá read tracking
        createdAt: new Date(row.event_time)
      }));
    }

    // 5. Spojím oba zoznamy a deduplikujem podľa messageId/mid
    const allMessages = [...nodeMessages, ...phpMessages];
    
    // Deduplikácia - použijem messageId ako primárny kľúč
    const messageMap = new Map<string, Message>();
    
    
    for (const message of allMessages) {
      // Primárny kľúč: messageId (ak existuje) alebo fallback na id
      const primaryKey = message.messageId || message.id;
      
      // Ak už máme túto správu (podľa messageId), preskočíme
      if (messageMap.has(primaryKey)) {
        continue;
      }
      
      // Sekundárna deduplikácia len pre správy bez messageId z rovnakého časového okna
      if (!message.messageId) {
        const contentKey = `${message.customerId}_${message.content.trim()}_${message.isFromCustomer}`;
        let isDuplicate = false;
        
        for (const [existingKey, existing] of messageMap.entries()) {
          if (existing.content.trim() === message.content.trim() && 
              existing.isFromCustomer === message.isFromCustomer) {
            const messageTime = message.createdAt?.getTime() || 0;
            const existingTime = existing.createdAt?.getTime() || 0;
            const timeDiff = Math.abs(messageTime - existingTime);
            
            // Len ak sú správy veľmi blízko (30 sekúnd), považuj za duplikát
            if (timeDiff < 30 * 1000) {
              isDuplicate = true;
              // Nechaj novšiu verziu
              if (messageTime > existingTime) {
                messageMap.delete(existingKey);
                messageMap.set(primaryKey, message);
              }
              break;
            }
          }
        }
        
        if (isDuplicate) continue;
      }
      
      // Pridaj správu
      messageMap.set(primaryKey, message);
    }
    
    // 6. Zoradím chronologicky (najnovšie prvé) a obmedzím počet
    const deduplicatedMessages = Array.from(messageMap.values())
      .sort((a, b) => {
        const aTime = a.createdAt?.getTime() || 0;
        const bTime = b.createdAt?.getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, limit);

    return deduplicatedMessages;
  }

  async markConversationAsRead(customerId: string, tenantId: string): Promise<void> {
    await db
      .update(messages)
      .set({ isRead: true })
      .where(and(
        eq(messages.customerId, customerId),
        eq(messages.tenantId, tenantId),
        eq(messages.isFromCustomer, true),
        eq(messages.isRead, false)
      ));
  }

  async createOutgoingMessage(customerId: string, content: string, tenantId: string): Promise<Message> {
    const customer = await this.getCustomer(customerId, tenantId);
    if (!customer?.psid) {
      throw new Error('Customer PSID not found');
    }

    // Create message record first
    const messageData = {
      tenantId,
      customerId,
      content,
      platform: 'messenger' as const,
      isFromCustomer: false,
      isRead: true,
      conversationId: `messenger_${customer.psid}`,
      messageId: crypto.randomUUID() // Generuj jedinečný messageId pre deduplikáciu
    };

    const [message] = await db.insert(messages).values(messageData).returning();
    return message;
  }

  // Facebook Posts (tenant-isolated)
  async getFacebookPosts(tenantId: string): Promise<FacebookPost[]> {
    return await db.select().from(facebookPosts).where(eq(facebookPosts.tenantId, tenantId)).orderBy(desc(facebookPosts.createdAt));
  }

  async getFacebookPost(id: string, tenantId: string): Promise<FacebookPost | undefined> {
    const [post] = await db.select().from(facebookPosts).where(and(eq(facebookPosts.id, id), eq(facebookPosts.tenantId, tenantId)));
    return post;
  }

  async getFacebookPostByPostId(postId: string, tenantId: string): Promise<FacebookPost | undefined> {
    const [post] = await db.select().from(facebookPosts).where(and(eq(facebookPosts.postId, postId), eq(facebookPosts.tenantId, tenantId)));
    return post;
  }

  async createFacebookPost(insertPost: InsertFacebookPost): Promise<FacebookPost> {
    const [post] = await db.insert(facebookPosts).values(insertPost).returning();
    return post;
  }

  async updateFacebookPost(id: string, postUpdate: Partial<FacebookPost>, tenantId: string): Promise<FacebookPost | undefined> {
    const [post] = await db
      .update(facebookPosts)
      .set(postUpdate)
      .where(and(eq(facebookPosts.id, id), eq(facebookPosts.tenantId, tenantId)))
      .returning();
    return post;
  }

  async deleteFacebookPost(id: string, tenantId: string): Promise<boolean> {
    const result = await db.delete(facebookPosts).where(and(eq(facebookPosts.id, id), eq(facebookPosts.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Facebook Page Settings (tenant-isolated)
  async getFacebookPages(tenantId: string): Promise<FacebookPageSettings[]> {
    return await db.select().from(facebookPageSettings).where(eq(facebookPageSettings.tenantId, tenantId)).orderBy(desc(facebookPageSettings.createdAt));
  }

  async getFacebookPage(id: string, tenantId: string): Promise<FacebookPageSettings | undefined> {
    const [page] = await db.select().from(facebookPageSettings).where(and(eq(facebookPageSettings.id, id), eq(facebookPageSettings.tenantId, tenantId)));
    return page;
  }

  async getFacebookPageByPageId(pageId: string, tenantId: string): Promise<FacebookPageSettings | undefined> {
    const [page] = await db.select().from(facebookPageSettings).where(and(eq(facebookPageSettings.pageId, pageId), eq(facebookPageSettings.tenantId, tenantId)));
    return page;
  }

  async getActiveFacebookPages(tenantId: string): Promise<FacebookPageSettings[]> {
    return await db.select().from(facebookPageSettings).where(and(eq(facebookPageSettings.webhookEnabled, true), eq(facebookPageSettings.tenantId, tenantId)));
  }

  async createFacebookPage(insertPage: InsertFacebookPageSettings): Promise<FacebookPageSettings> {
    const [page] = await db.insert(facebookPageSettings).values(insertPage).returning();
    return page;
  }

  async updateFacebookPage(id: string, pageUpdate: Partial<FacebookPageSettings>, tenantId: string): Promise<FacebookPageSettings | undefined> {
    const [page] = await db
      .update(facebookPageSettings)
      .set({ ...pageUpdate, updatedAt: new Date() })
      .where(and(eq(facebookPageSettings.id, id), eq(facebookPageSettings.tenantId, tenantId)))
      .returning();
    return page;
  }

  async deleteFacebookPage(id: string, tenantId: string): Promise<boolean> {
    const result = await db.delete(facebookPageSettings).where(and(eq(facebookPageSettings.id, id), eq(facebookPageSettings.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Super Admin Analytics (cross-tenant aggregated data)
  async getAggregatedAnalytics(): Promise<{
    totalTenants: number;
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    activeLiveStreams: number;
  }> {
    const analyticsResult = await db.execute(sql`
      SELECT 
        (SELECT COUNT(*)::int FROM ${tenants}) as total_tenants,
        (SELECT COALESCE(SUM(total_amount::numeric), 0)::float FROM ${orders}) as total_revenue,
        (SELECT COUNT(*)::int FROM ${orders}) as total_orders,
        (SELECT COUNT(*)::int FROM ${customers}) as total_customers,
        (SELECT COUNT(*)::int FROM ${products}) as total_products,
        (SELECT COUNT(*)::int FROM ${liveStreams} WHERE is_active = true) as active_live_streams
    `);
    
    const result = analyticsResult.rows[0] as any;
    
    return {
      totalTenants: Number(result?.total_tenants) || 0,
      totalRevenue: Number(result?.total_revenue) || 0,
      totalOrders: Number(result?.total_orders) || 0,
      totalCustomers: Number(result?.total_customers) || 0,
      totalProducts: Number(result?.total_products) || 0,
      activeLiveStreams: Number(result?.active_live_streams) || 0,
    };
  }

  async getAllTenantsProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(desc(products.createdAt));
  }

  async getAllTenantsCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async getAllTenantsOrders(): Promise<OrderWithDetails[]> {
    const result = await db
      .select({
        order: orders,
        customer: customers,
        product: products,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(products, eq(orders.productId, products.id))
      .orderBy(desc(orders.created_at));

    return result.map(({ order, customer, product }) => ({
      ...order,
      customer: customer || undefined,
      product: product || undefined,
    }));
  }

  async getAllTenantsLiveStreams(): Promise<LiveStream[]> {
    return await db.select().from(liveStreams).orderBy(desc(liveStreams.createdAt));
  }

  async getAllTenantsMessages(): Promise<Message[]> {
    return await db.select().from(messages).orderBy(desc(messages.createdAt));
  }

  async getAllTenantsSocialComments(): Promise<CommentWithDetails[]> {
    const result = await db
      .select({
        comment: socialComments,
        customer: customers,
        liveStream: liveStreams,
        post: facebookPosts,
      })
      .from(socialComments)
      .leftJoin(customers, eq(socialComments.customerId, customers.id))
      .leftJoin(liveStreams, eq(socialComments.liveStreamId, liveStreams.id))
      .leftJoin(facebookPosts, eq(socialComments.postId, facebookPosts.postId))
      .orderBy(desc(socialComments.created_at));

    return result.map(({ comment, customer, liveStream, post }) => ({
      ...comment,
      customer: customer || undefined,
      liveStream: liveStream || undefined,
      post: post || undefined,
      replies: [],
    }));
  }

  // Bulk Messaging & Campaigns (tenant-isolated)
  async sendBulkMessage(tenantId: string, message: string, platforms: string[], targetTags?: string[]): Promise<{ success: boolean; sentCount: number; errors: string[] }> {
    const errors: string[] = [];
    let sentCount = 0;

    try {
      // Get customers based on criteria
      let targetCustomers;
      
      if (targetTags && targetTags.length > 0) {
        // Filter by tags if specified
        targetCustomers = await db.select().from(customers).where(
          and(
            eq(customers.allowsMessaging, true),
            eq(customers.isActive, true),
            eq(customers.tenantId, tenantId)
          )
        );
        // Simple tag filtering in code for now
        targetCustomers = targetCustomers.filter(customer => 
          customer.tags && customer.tags.some(tag => targetTags.includes(tag))
        );
      } else {
        // All active customers who allow messaging
        targetCustomers = await db.select().from(customers).where(
          and(
            eq(customers.allowsMessaging, true),
            eq(customers.isActive, true),
            eq(customers.tenantId, tenantId)
          )
        );
      }

      // Send messages to each customer on selected platforms
      for (const customer of targetCustomers) {
        for (const platform of platforms) {
          if (customer.platform === platform || platform === 'all') {
            try {
              const result = await this.sendMessageToCustomer(customer.id, message, platform, tenantId);
              if (result.success) {
                sentCount++;
              } else {
                errors.push(`Failed to send to ${customer.name} on ${platform}: ${result.error}`);
              }
            } catch (error) {
              errors.push(`Error sending to ${customer.name} on ${platform}: ${error}`);
            }
          }
        }
      }

      return { success: errors.length === 0, sentCount, errors };
    } catch (error) {
      return { success: false, sentCount, errors: [`Bulk message error: ${error}`] };
    }
  }

  async sendMessageToCustomer(customerId: string, message: string, platform: string, tenantId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const customer = await this.getCustomer(customerId, tenantId);
      if (!customer) {
        return { success: false, error: "Customer not found" };
      }

      if (!customer.allowsMessaging) {
        return { success: false, error: "Customer does not allow messaging" };
      }

      // Create a message record
      await this.createMessage({
        tenantId: tenantId,
        customerId: customerId,
        messageId: crypto.randomUUID(),
        conversationId: `${platform}_${customerId}`,
        content: message,
        platform: platform,
        isFromCustomer: false,
        isRead: true // Outgoing messages are considered "read"
      });

      // REAL Facebook API integration (same as Messages page)
      if (platform === 'messenger' || platform === 'facebook') {
        if (!customer.psid) {
          return { success: false, error: "Customer has no PSID for messenger" };
        }
        
        // Get page settings to find page ID and token
        const pageSettings = await this.getFacebookPages(tenantId);
        const defaultPage = pageSettings.find(p => p.pageId === '103642906029873');
        
        if (!defaultPage?.accessToken) {
          return { success: false, error: "Facebook page not configured" };
        }
        
        // Import and use Facebook API
        const { facebookAPI } = await import('./facebook-api');
        
        try {
          const result = await facebookAPI.sendMessage(
            customer.psid, 
            message, 
            defaultPage.pageId, 
            tenantId
          );
          
          console.log(`✅ Facebook message sent to ${customer.name}: ${message}`, result);
        } catch (apiError: any) {
          console.error('Facebook API send error:', apiError);
          return { success: false, error: `Facebook API error: ${apiError.message}` };
        }
      } else {
        // For other platforms (Instagram, WhatsApp, Email), simulate for now
        console.log(`📧 ${platform.toUpperCase()} message to ${customer.name}: ${message}`);
      }
      
      // Update customer's last contact date
      await this.updateCustomer(customerId, {
        lastContactDate: new Date()
      }, tenantId);

      return { success: true };
    } catch (error) {
      return { success: false, error: `Failed to send message: ${error}` };
    }
  }

  async sendAttachmentToCustomer(customerId: string, attachmentUrl: string, attachmentType: 'image' | 'file' | 'video' | 'audio', tenantId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const customer = await this.getCustomer(customerId, tenantId);
      if (!customer) {
        return { success: false, error: "Customer not found" };
      }

      if (!customer.allowsMessaging) {
        return { success: false, error: "Customer does not allow messaging" };
      }

      if (!customer.psid) {
        return { success: false, error: "Customer has no PSID for messenger" };
      }
      
      // Get page settings to find page ID and token
      const pageSettings = await this.getFacebookPages(tenantId);
      const defaultPage = pageSettings.find(p => p.pageId === '103642906029873');
      
      if (!defaultPage?.accessToken) {
        return { success: false, error: "Facebook page not configured" };
      }
      
      // Import and use Facebook API
      const { facebookAPI } = await import('./facebook-api');
      
      try {
        const result = await facebookAPI.sendMessageWithAttachment(
          customer.psid, 
          attachmentUrl,
          attachmentType,
          defaultPage.pageId, 
          tenantId
        );
        
        console.log(`📎 Facebook attachment sent to ${customer.name}: ${attachmentType} - ${attachmentUrl}`, result);
        
        // Create a message record for the attachment
        await this.createMessage({
          tenantId: tenantId,
          customerId: customerId,
          messageId: crypto.randomUUID(),
          conversationId: `messenger_${customerId}`,
          content: `[${attachmentType.toUpperCase()} ATTACHMENT] ${attachmentUrl}`,
          platform: 'messenger',
          isFromCustomer: false,
          isRead: true // Outgoing messages are considered "read"
        });
        
      } catch (apiError: any) {
        console.error('Facebook API attachment send error:', apiError);
        return { success: false, error: `Facebook API error: ${apiError.message}` };
      }
      
      // Update customer's last contact date
      await this.updateCustomer(customerId, {
        lastContactDate: new Date()
      }, tenantId);

      return { success: true };
    } catch (error) {
      return { success: false, error: `Failed to send attachment: ${error}` };
    }
  }

  // Facebook API Global Settings (super admin only)
  async getFacebookApiSettings(): Promise<FacebookApiSettings | undefined> {
    const [settings] = await db.select().from(facebookApiSettings);
    return settings;
  }

  async upsertFacebookApiSettings(settingsData: InsertFacebookApiSettings): Promise<FacebookApiSettings> {
    console.log('🔧 Facebook API settings data:', { 
      hasAccessToken: !!settingsData.accessToken, 
      hasAppSecret: !!settingsData.appSecret,
      hasAppsecretProof: !!settingsData.appsecretProof,
      accessTokenLength: settingsData.accessToken?.length,
      appSecretLength: settingsData.appSecret?.length,
      appsecretProofLength: settingsData.appsecretProof?.length
    });
    
    if (settingsData.appsecretProof) {
      console.log('✅ Using provided appsecret_proof:', settingsData.appsecretProof.substring(0, 10) + '...');
    } else {
      console.log('⚠️ No appsecret_proof provided');
    }
    
    const existingSettings = await this.getFacebookApiSettings();
    
    if (existingSettings) {
      const [settings] = await db
        .update(facebookApiSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(facebookApiSettings.id, existingSettings.id))
        .returning();
      return settings;
    } else {
      const [settings] = await db
        .insert(facebookApiSettings)
        .values(settingsData)
        .returning();
      return settings;
    }
  }

  async getFacebookApiStats(): Promise<{
    totalRequests: number;
    dailyLimit: number;
    activePages: number;
    activeTenants: number;
  }> {
    const settings = await this.getFacebookApiSettings();
    
    // Count active Facebook pages across all tenants
    const activePagesResult = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(facebookPageSettings)
      .where(eq(facebookPageSettings.isActive, true));
    
    // Count tenants that have active Facebook pages
    const activeTenantsResult = await db
      .select({ 
        tenantId: facebookPageSettings.tenantId,
        count: sql<number>`cast(count(*) as int)`
      })
      .from(facebookPageSettings)
      .where(eq(facebookPageSettings.isActive, true))
      .groupBy(facebookPageSettings.tenantId);

    return {
      totalRequests: settings?.currentApiUsage || 0,
      dailyLimit: settings?.dailyApiLimit || 10000,
      activePages: activePagesResult[0]?.count || 0,
      activeTenants: activeTenantsResult.length || 0,
    };
  }

  // Facebook Webhook Processing functions (similar to PHP webhook logic)
  
  async getTenantByPageId(pageId: string): Promise<string | null> {
    const [page] = await db
      .select({ tenantId: facebookPageSettings.tenantId })
      .from(facebookPageSettings)
      .where(eq(facebookPageSettings.pageId, pageId));
    return page?.tenantId || null;
  }

  async createFacebookWebhookEvent(event: InsertFacebookWebhookEvent): Promise<FacebookWebhookEvent> {
    const [webhookEvent] = await db
      .insert(facebookWebhookEvents)
      .values(event)
      .returning();
    return webhookEvent;
  }

  async createCustomerFromPsid(customerData: any): Promise<Customer> {
    const [customer] = await db
      .insert(customers)
      .values({
        tenantId: customerData.tenantId,
        name: customerData.name,
        psid: customerData.psid,
        profilePicUrl: customerData.profilePicUrl,
        platform: customerData.platform,
        source: customerData.source,
        firstContactDate: new Date(),
        lastContactDate: new Date(),
        isActive: true,
        allowsMessaging: true,
        preferredContactMethod: 'messenger'
      })
      .returning();
    return customer;
  }

  async createFacebookInteraction(interaction: InsertFacebookInteraction): Promise<FacebookInteraction> {
    const [fbInteraction] = await db
      .insert(facebookInteractions)
      .values(interaction)
      .returning();
    return fbInteraction;
  }

  async createFacebookMessengerEvent(event: InsertFacebookMessengerEvent): Promise<FacebookMessengerEvent> {
    const [messengerEvent] = await db
      .insert(facebookMessengerEvents)
      .values(event)
      .returning();
    return messengerEvent;
  }

  async createFacebookLiveEvent(event: InsertFacebookLiveEvent): Promise<FacebookLiveEvent> {
    const [liveEvent] = await db
      .insert(facebookLiveEvents)
      .values(event)
      .returning();
    return liveEvent;
  }

  // Facebook Conversations API integration
  async syncConversationsFromFacebook(tenantId: string, pageId: string): Promise<void> {
    // This will be called to sync conversations from Facebook API
    // Implementation will fetch conversations using Facebook API and store them
    console.log(`Syncing conversations for tenant ${tenantId}, page ${pageId}`);
  }

  // Product Categories (tenant-isolated) - PrestaShop-inspired
  async getProductCategories(tenantId: string): Promise<any[]> {
    // Demo data for testing - bypass database issues
    const demoCategories = [
      {
        id: '1',
        name: 'Šaty',
        description: 'Dámske šaty všetkých štýlov',
        tenantId,
        position: 1,
        active: true,
        dateAdd: new Date(),
        dateUpd: new Date()
      },
      {
        id: '2', 
        name: 'Blúzky',
        description: 'Elegantné dámske blúzky a topy',
        tenantId,
        position: 2,
        active: true,
        dateAdd: new Date(),
        dateUpd: new Date()
      },
      {
        id: '3',
        name: 'Nohavice', 
        description: 'Dámske nohavice, džínsy a legíny',
        tenantId,
        position: 3,
        active: true,
        dateAdd: new Date(),
        dateUpd: new Date()
      },
      {
        id: '4',
        name: 'Kabáty',
        description: 'Zimné a jesenné kabáty, bundy',
        tenantId,
        position: 4,
        active: true,
        dateAdd: new Date(),
        dateUpd: new Date()
      },
      {
        id: '5',
        name: 'Doplnky',
        description: 'Kabelky, šperky a módne doplnky',
        tenantId,
        position: 5,
        active: true,
        dateAdd: new Date(),
        dateUpd: new Date()
      }
    ];
    
    return demoCategories;
  }

  async getProductCategory(id: string, tenantId: string): Promise<any | undefined> {
    const [category] = await db
      .select()
      .from(productCategories)
      .where(and(eq(productCategories.id, id), eq(productCategories.tenantId, tenantId)));
    return category;
  }

  async createProductCategory(categoryData: any): Promise<any> {
    // Demo implementation - simulate successful creation
    const newCategory = {
      id: Date.now().toString(),
      ...categoryData,
      dateAdd: new Date(),
      dateUpd: new Date(),
    };
    return newCategory;
  }

  async updateProductCategory(id: string, categoryUpdate: any, tenantId: string): Promise<any | undefined> {
    const [category] = await db
      .update(productCategories)
      .set({ ...categoryUpdate, dateUpd: new Date() })
      .where(and(eq(productCategories.id, id), eq(productCategories.tenantId, tenantId)))
      .returning();
    return category;
  }

  async deleteProductCategory(id: string, tenantId: string): Promise<boolean> {
    const result = await db
      .delete(productCategories)
      .where(and(eq(productCategories.id, id), eq(productCategories.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Attribute Groups (tenant-isolated) - PrestaShop-inspired
  async getAttributeGroups(tenantId: string): Promise<any[]> {
    // Demo attribute groups
    const demoAttributeGroups = [
      {
        id: '1',
        name: 'Farba',
        publicName: 'Farba',
        tenantId,
        position: 1,
        groupType: 'color',
        dateAdd: new Date(),
        dateUpd: new Date()
      },
      {
        id: '2',
        name: 'Veľkosť', 
        publicName: 'Veľkosť',
        tenantId,
        position: 2,
        groupType: 'select',
        dateAdd: new Date(),
        dateUpd: new Date()
      },
      {
        id: '3',
        name: 'Materiál',
        publicName: 'Materiál', 
        tenantId,
        position: 3,
        groupType: 'select',
        dateAdd: new Date(),
        dateUpd: new Date()
      }
    ];
    
    return demoAttributeGroups;
  }

  async getAttributeGroup(id: string, tenantId: string): Promise<any | undefined> {
    const [group] = await db
      .select()
      .from(attributeGroups)
      .where(and(eq(attributeGroups.id, id), eq(attributeGroups.tenantId, tenantId)));
    return group;
  }

  async createAttributeGroup(groupData: any): Promise<any> {
    const [group] = await db
      .insert(attributeGroups)
      .values(groupData)
      .returning();
    return group;
  }

  async updateAttributeGroup(id: string, groupUpdate: any, tenantId: string): Promise<any | undefined> {
    const [group] = await db
      .update(attributeGroups)
      .set(groupUpdate)
      .where(and(eq(attributeGroups.id, id), eq(attributeGroups.tenantId, tenantId)))
      .returning();
    return group;
  }

  async deleteAttributeGroup(id: string, tenantId: string): Promise<boolean> {
    const result = await db
      .delete(attributeGroups)
      .where(and(eq(attributeGroups.id, id), eq(attributeGroups.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Attributes (tenant-isolated) - PrestaShop-inspired
  async getAttributes(tenantId: string): Promise<any[]> {
    // Demo attributes
    const demoAttributes = [
      // Colors
      { id: '1', attributeGroupId: '1', name: 'Červená', color: '#FF0000', tenantId, position: 1, dateAdd: new Date(), dateUpd: new Date() },
      { id: '2', attributeGroupId: '1', name: 'Modrá', color: '#0000FF', tenantId, position: 2, dateAdd: new Date(), dateUpd: new Date() },
      { id: '3', attributeGroupId: '1', name: 'Čierna', color: '#000000', tenantId, position: 3, dateAdd: new Date(), dateUpd: new Date() },
      { id: '4', attributeGroupId: '1', name: 'Biela', color: '#FFFFFF', tenantId, position: 4, dateAdd: new Date(), dateUpd: new Date() },
      
      // Sizes
      { id: '5', attributeGroupId: '2', name: 'XS', tenantId, position: 1, dateAdd: new Date(), dateUpd: new Date() },
      { id: '6', attributeGroupId: '2', name: 'S', tenantId, position: 2, dateAdd: new Date(), dateUpd: new Date() },
      { id: '7', attributeGroupId: '2', name: 'M', tenantId, position: 3, dateAdd: new Date(), dateUpd: new Date() },
      { id: '8', attributeGroupId: '2', name: 'L', tenantId, position: 4, dateAdd: new Date(), dateUpd: new Date() },
      { id: '9', attributeGroupId: '2', name: 'XL', tenantId, position: 5, dateAdd: new Date(), dateUpd: new Date() },
      
      // Materials
      { id: '10', attributeGroupId: '3', name: 'Bavlna', tenantId, position: 1, dateAdd: new Date(), dateUpd: new Date() },
      { id: '11', attributeGroupId: '3', name: 'Polyester', tenantId, position: 2, dateAdd: new Date(), dateUpd: new Date() },
      { id: '12', attributeGroupId: '3', name: 'Viskóza', tenantId, position: 3, dateAdd: new Date(), dateUpd: new Date() }
    ];
    
    return demoAttributes;
  }

  async getAttributesByGroup(groupId: string, tenantId: string): Promise<any[]> {
    return await db
      .select()
      .from(attributes)
      .where(and(eq(attributes.attributeGroupId, groupId), eq(attributes.tenantId, tenantId)))
      .orderBy(attributes.position, attributes.name);
  }

  async createAttribute(attributeData: any): Promise<any> {
    const [attribute] = await db
      .insert(attributes)
      .values(attributeData)
      .returning();
    return attribute;
  }

  async updateAttribute(id: string, attributeUpdate: any, tenantId: string): Promise<any | undefined> {
    const [attribute] = await db
      .update(attributes)
      .set(attributeUpdate)
      .where(and(eq(attributes.id, id), eq(attributes.tenantId, tenantId)))
      .returning();
    return attribute;
  }

  async deleteAttribute(id: string, tenantId: string): Promise<boolean> {
    const result = await db
      .delete(attributes)
      .where(and(eq(attributes.id, id), eq(attributes.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Product Combinations (tenant-isolated) - PrestaShop-inspired
  async getProductCombinations(tenantId: string): Promise<any[]> {
    return await db
      .select()
      .from(productCombinations)
      .where(eq(productCombinations.tenantId, tenantId))
      .orderBy(productCombinations.dateAdd);
  }

  async getCombinationsByProduct(productId: string, tenantId: string): Promise<any[]> {
    return await db
      .select()
      .from(productCombinations)
      .where(and(eq(productCombinations.productId, productId), eq(productCombinations.tenantId, tenantId)))
      .orderBy(productCombinations.defaultOn, productCombinations.dateAdd);
  }

  async createProductCombination(combinationData: any): Promise<any> {
    const [combination] = await db
      .insert(productCombinations)
      .values({
        ...combinationData,
        dateAdd: new Date(),
        dateUpd: new Date(),
      })
      .returning();
    return combination;
  }

  async updateProductCombination(id: string, combinationUpdate: any, tenantId: string): Promise<any | undefined> {
    const [combination] = await db
      .update(productCombinations)
      .set({ ...combinationUpdate, dateUpd: new Date() })
      .where(and(eq(productCombinations.id, id), eq(productCombinations.tenantId, tenantId)))
      .returning();
    return combination;
  }

  async deleteProductCombination(id: string, tenantId: string): Promise<boolean> {
    const result = await db
      .delete(productCombinations)
      .where(and(eq(productCombinations.id, id), eq(productCombinations.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Product Images (tenant-isolated) - PrestaShop-inspired
  async getProductImages(tenantId: string): Promise<any[]> {
    return await db
      .select()
      .from(productImages)
      .where(eq(productImages.tenantId, tenantId))
      .orderBy(productImages.position);
  }

  async getImagesByProduct(productId: string, tenantId: string): Promise<any[]> {
    return await db
      .select()
      .from(productImages)
      .where(and(eq(productImages.productId, productId), eq(productImages.tenantId, tenantId)))
      .orderBy(productImages.position);
  }

  async createProductImage(imageData: any): Promise<any> {
    const [image] = await db
      .insert(productImages)
      .values(imageData)
      .returning();
    return image;
  }

  async updateProductImage(id: string, imageUpdate: any, tenantId: string): Promise<any | undefined> {
    const [image] = await db
      .update(productImages)
      .set(imageUpdate)
      .where(and(eq(productImages.id, id), eq(productImages.tenantId, tenantId)))
      .returning();
    return image;
  }

  async deleteProductImage(id: string, tenantId: string): Promise<boolean> {
    const result = await db
      .delete(productImages)
      .where(and(eq(productImages.id, id), eq(productImages.tenantId, tenantId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Product Features (tenant-isolated) - PrestaShop-inspired
  async getProductFeatures(tenantId: string): Promise<any[]> {
    return await db
      .select()
      .from(productFeatures)
      .where(eq(productFeatures.tenantId, tenantId))
      .orderBy(productFeatures.position, productFeatures.name);
  }

  async getFeatureValues(featureId: string, tenantId: string): Promise<any[]> {
    return await db
      .select()
      .from(featureValues)
      .where(and(eq(featureValues.featureId, featureId), eq(featureValues.tenantId, tenantId)))
      .orderBy(featureValues.position, featureValues.value);
  }

  async createProductFeature(featureData: any): Promise<any> {
    const [feature] = await db
      .insert(productFeatures)
      .values(featureData)
      .returning();
    return feature;
  }

  async createFeatureValue(valueData: any): Promise<any> {
    const [value] = await db
      .insert(featureValues)
      .values(valueData)
      .returning();
    return value;
  }

  // PHP Compatible Webhook Methods (presne ako v PHP systéme)
  async inMsg(msgData: InsertMessagesIn): Promise<void> {
    try {
      await db.insert(messagesIn).values(msgData);
    } catch (error: any) {
      // Ignore duplicate entry errors (code 23505 for PostgreSQL)
      if (error.code !== '23505') {
        throw error;
      }
    }
  }

  async upsertPerson(personData: InsertPeople): Promise<void> {
    await db
      .insert(people)
      .values(personData)
      .onConflictDoUpdate({
        target: people.userId,
        set: {
          fullName: personData.fullName,
          profilePic: personData.profilePic,
          profileUrl: personData.profileUrl,
          updatedAt: sql`now()`
        }
      });
  }

  async feedComment(commentData: InsertFeedComments): Promise<void> {
    await db.insert(feedComments).values(commentData);
  }

  async feedReaction(reactionData: InsertFeedReactions): Promise<void> {
    await db.insert(feedReactions).values(reactionData);
  }

  async feedPost(postData: InsertFeedPosts): Promise<void> {
    await db.insert(feedPosts).values(postData);
  }

  // 🎭 EMOJI REACTIONS SYSTEM - Implementácie metód
  
  // Reaction CRUD operations
  async getReactions(targetType: string, targetId: string, tenantId: string): Promise<Reaction[]> {
    return await db.select().from(reactions)
      .where(and(
        eq(reactions.targetType, targetType),
        eq(reactions.targetId, targetId),
        eq(reactions.tenantId, tenantId),
        eq(reactions.isActive, true)
      ))
      .orderBy(desc(reactions.createdAt));
  }

  async getReactionsByUser(userId: string, tenantId: string): Promise<Reaction[]> {
    return await db.select().from(reactions)
      .where(and(
        eq(reactions.userId, userId),
        eq(reactions.tenantId, tenantId),
        eq(reactions.isActive, true)
      ))
      .orderBy(desc(reactions.createdAt));
  }

  async getReactionsByCustomer(customerId: string, tenantId: string): Promise<Reaction[]> {
    return await db.select().from(reactions)
      .where(and(
        eq(reactions.customerId, customerId),
        eq(reactions.tenantId, tenantId),
        eq(reactions.isActive, true)
      ))
      .orderBy(desc(reactions.createdAt));
  }

  async getReactionCounts(targetType: string, targetId: string, tenantId: string): Promise<Record<string, number>> {
    const results = await db.select({
      emoji: reactions.emoji,
      count: sql<number>`count(*)`
    })
    .from(reactions)
    .where(and(
      eq(reactions.targetType, targetType),
      eq(reactions.targetId, targetId),
      eq(reactions.tenantId, tenantId),
      eq(reactions.isActive, true)
    ))
    .groupBy(reactions.emoji);

    return results.reduce((acc, { emoji, count }) => {
      acc[emoji] = count;
      return acc;
    }, {} as Record<string, number>);
  }

  async addReaction(reaction: InsertReaction): Promise<Reaction> {
    const [newReaction] = await db.insert(reactions).values(reaction).returning();
    return newReaction;
  }

  async removeReaction(targetType: string, targetId: string, userId?: string, customerId?: string, tenantId?: string): Promise<boolean> {
    const conditions = [
      eq(reactions.targetType, targetType),
      eq(reactions.targetId, targetId)
    ];

    if (tenantId) conditions.push(eq(reactions.tenantId, tenantId));
    if (userId) conditions.push(eq(reactions.userId, userId));
    if (customerId) conditions.push(eq(reactions.customerId, customerId));

    const result = await db.delete(reactions).where(and(...conditions));
    return (result.rowCount ?? 0) > 0;
  }

  async toggleReaction(reaction: InsertReaction): Promise<{ reaction: Reaction | null, action: 'added' | 'removed' }> {
    // Check if reaction already exists
    const existing = await db.select().from(reactions)
      .where(and(
        eq(reactions.targetType, reaction.targetType),
        eq(reactions.targetId, reaction.targetId),
        eq(reactions.tenantId, reaction.tenantId),
        reaction.userId ? eq(reactions.userId, reaction.userId) : sql`user_id IS NULL`,
        reaction.customerId ? eq(reactions.customerId, reaction.customerId) : sql`customer_id IS NULL`,
        eq(reactions.isActive, true)
      ));

    if (existing.length > 0) {
      // Remove existing reaction
      await db.delete(reactions).where(eq(reactions.id, existing[0].id));
      return { reaction: null, action: 'removed' };
    } else {
      // Add new reaction
      const [newReaction] = await db.insert(reactions).values(reaction).returning();
      return { reaction: newReaction, action: 'added' };
    }
  }

  // Quick Response Templates CRUD
  async getQuickResponseTemplates(tenantId: string, context?: string, category?: string): Promise<QuickResponseTemplate[]> {
    let conditions = [
      eq(quickResponseTemplates.tenantId, tenantId),
      eq(quickResponseTemplates.isActive, true)
    ];

    if (context) {
      conditions.push(eq(quickResponseTemplates.context, context));
    }

    if (category) {
      conditions.push(eq(quickResponseTemplates.category, category));
    }

    return await db.select().from(quickResponseTemplates)
      .where(and(...conditions))
      .orderBy(quickResponseTemplates.sortOrder, quickResponseTemplates.name);
  }

  async getQuickResponseTemplate(id: string, tenantId: string): Promise<QuickResponseTemplate | undefined> {
    const [template] = await db.select().from(quickResponseTemplates)
      .where(and(
        eq(quickResponseTemplates.id, id),
        eq(quickResponseTemplates.tenantId, tenantId),
        eq(quickResponseTemplates.isActive, true)
      ));
    return template;
  }

  async createQuickResponseTemplate(template: InsertQuickResponseTemplate): Promise<QuickResponseTemplate> {
    const [newTemplate] = await db.insert(quickResponseTemplates).values(template).returning();
    return newTemplate;
  }

  async updateQuickResponseTemplate(id: string, template: Partial<QuickResponseTemplate>, tenantId: string): Promise<QuickResponseTemplate | undefined> {
    const [updatedTemplate] = await db.update(quickResponseTemplates)
      .set({
        ...template,
        updatedAt: new Date()
      })
      .where(and(
        eq(quickResponseTemplates.id, id),
        eq(quickResponseTemplates.tenantId, tenantId)
      ))
      .returning();
    return updatedTemplate;
  }

  async deleteQuickResponseTemplate(id: string, tenantId: string): Promise<boolean> {
    const result = await db.update(quickResponseTemplates)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(and(
        eq(quickResponseTemplates.id, id),
        eq(quickResponseTemplates.tenantId, tenantId)
      ));
    return (result.rowCount ?? 0) > 0;
  }

  async incrementTemplateUsage(id: string, tenantId: string): Promise<void> {
    await db.update(quickResponseTemplates)
      .set({
        usageCount: sql`usage_count + 1`,
        lastUsed: new Date(),
        updatedAt: new Date()
      })
      .where(and(
        eq(quickResponseTemplates.id, id),
        eq(quickResponseTemplates.tenantId, tenantId)
      ));
  }

  // Enhanced methods with reactions
  async getMessageWithReactions(id: string, tenantId: string): Promise<MessageWithReactions | undefined> {
    // Get specific message by ID
    const [message] = await db.select().from(messages)
      .where(and(eq(messages.id, id), eq(messages.tenantId, tenantId)));
    if (!message) return undefined;

    const messageReactions = await this.getReactions('message', id, tenantId);
    const reactionCounts = await this.getReactionCounts('message', id, tenantId);

    return {
      ...message,
      reactions: messageReactions,
      reactionCounts
    };
  }

  async getProductWithReactions(id: string, tenantId: string): Promise<ProductWithReactions | undefined> {
    const product = await this.getProduct(id, tenantId);
    if (!product) return undefined;

    const productReactions = await this.getReactions('product', id, tenantId);
    const reactionCounts = await this.getReactionCounts('product', id, tenantId);

    return {
      ...product,
      reactions: productReactions,
      reactionCounts
    };
  }

  async getMessagesWithReactions(tenantId: string, customerId?: string): Promise<MessageWithReactions[]> {
    const messages = customerId ? 
      await this.getMessagesByCustomer(customerId, tenantId) :
      await this.getMessages(tenantId);

    // Add reactions to each message
    const messagesWithReactions = await Promise.all(
      messages.map(async (message) => {
        const messageReactions = await this.getReactions('message', message.id, tenantId);
        const reactionCounts = await this.getReactionCounts('message', message.id, tenantId);
        
        return {
          ...message,
          reactions: messageReactions,
          reactionCounts
        } as MessageWithReactions;
      })
    );

    return messagesWithReactions;
  }

  async getProductsWithReactions(tenantId: string): Promise<ProductWithReactions[]> {
    const products = await this.getProducts(tenantId);

    // Add reactions to each product
    const productsWithReactions = await Promise.all(
      products.map(async (product) => {
        const productReactions = await this.getReactions('product', product.id, tenantId);
        const reactionCounts = await this.getReactionCounts('product', product.id, tenantId);
        
        return {
          ...product,
          reactions: productReactions,
          reactionCounts
        } as ProductWithReactions;
      })
    );

    return productsWithReactions;
  }

  // =============================================================================
  // 💰 TAX/DPH MANAGEMENT IMPLEMENTATION
  // =============================================================================
  
  // Get all countries with tax info
  async getCountries(): Promise<Country[]> {
    try {
      return await db.select().from(countries).where(eq(countries.enabled, true));
    } catch (error) {
      console.error("Error getting countries:", error);
      return [];
    }
  }

  // Get all tax rates
  async getTaxRates(): Promise<TaxRate[]> {
    try {
      return await db.select().from(taxRates).where(eq(taxRates.enabled, true));
    } catch (error) {
      console.error("Error getting tax rates:", error);
      return [];
    }
  }

  // Get tax rates for specific country
  async getTaxRatesByCountry(countryId: string): Promise<TaxRate[]> {
    try {
      return await db
        .select()
        .from(taxRates)
        .where(and(eq(taxRates.countryId, countryId), eq(taxRates.enabled, true)));
    } catch (error) {
      console.error("Error getting tax rates by country:", error);
      return [];
    }
  }

  // Calculate tax for specific country and price
  async calculateTax(countryId: string, priceWithoutTax: number): Promise<{
    priceWithoutTax: number;
    taxAmount: number;
    priceWithTax: number;
    appliedRate: number;
    countryName: string;
  }> {
    try {
      // Get country info
      const [country] = await db.select().from(countries).where(eq(countries.id, countryId));
      if (!country) {
        throw new Error("Country not found");
      }

      // Get standard tax rate for the country
      const [taxRate] = await db
        .select()
        .from(taxRates)
        .where(and(
          eq(taxRates.countryId, countryId),
          eq(taxRates.rateType, 'standard'),
          eq(taxRates.enabled, true)
        ));

      if (!taxRate) {
        throw new Error("Tax rate not found for country");
      }

      const rate = parseFloat(taxRate.rate.toString());
      const taxAmount = priceWithoutTax * rate;
      const priceWithTax = priceWithoutTax + taxAmount;

      return {
        priceWithoutTax,
        taxAmount,
        priceWithTax,
        appliedRate: rate,
        countryName: country.name,
      };
    } catch (error) {
      console.error("Error calculating tax:", error);
      throw error;
    }
  }

  // Get tenant tax settings
  async getTenantTaxSettings(tenantId: string): Promise<TenantTaxSettings | null> {
    try {
      const [settings] = await db
        .select()
        .from(tenantTaxSettings)
        .where(eq(tenantTaxSettings.tenantId, tenantId));
      return settings || null;
    } catch (error) {
      console.error("Error getting tenant tax settings:", error);
      return null;
    }
  }

  // Update tenant tax settings
  async updateTenantTaxSettings(tenantId: string, settingsData: Partial<TenantTaxSettings>): Promise<TenantTaxSettings> {
    try {
      const [settings] = await db
        .insert(tenantTaxSettings)
        .values({
          ...settingsData,
          tenantId,
        })
        .onConflictDoUpdate({
          target: tenantTaxSettings.tenantId,
          set: {
            ...settingsData,
            updatedAt: new Date(),
          },
        })
        .returning();
      return settings;
    } catch (error) {
      console.error("Error updating tenant tax settings:", error);
      throw error;
    }
  }

  // 🤖 AI CHAT SUPPORT IMPLEMENTATIONS
  async getAiChatTemplates(tenantId: string): Promise<AiChatTemplate[]> {
    return await db.select().from(aiChatTemplates)
      .where(eq(aiChatTemplates.tenantId, tenantId))
      .orderBy(aiChatTemplates.createdAt);
  }

  async getAiChatTemplate(id: string, tenantId: string): Promise<AiChatTemplate | undefined> {
    const [template] = await db.select().from(aiChatTemplates)
      .where(and(
        eq(aiChatTemplates.id, id),
        eq(aiChatTemplates.tenantId, tenantId)
      ));
    return template;
  }

  async createAiChatTemplate(template: InsertAiChatTemplate): Promise<AiChatTemplate> {
    const [created] = await db.insert(aiChatTemplates).values(template).returning();
    return created;
  }

  async updateAiChatTemplate(id: string, updates: Partial<AiChatTemplate>): Promise<AiChatTemplate | undefined> {
    const [updated] = await db
      .update(aiChatTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(aiChatTemplates.id, id))
      .returning();
    return updated;
  }

  async deleteAiChatTemplate(id: string, tenantId: string): Promise<boolean> {
    const result = await db
      .delete(aiChatTemplates)
      .where(and(
        eq(aiChatTemplates.id, id),
        eq(aiChatTemplates.tenantId, tenantId)
      ));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async createAiChatSession(session: InsertAiChatSession): Promise<AiChatSession> {
    const [created] = await db.insert(aiChatSessions).values(session).returning();
    return created;
  }

  async updateAiChatSession(id: string, updates: Partial<AiChatSession>): Promise<AiChatSession | undefined> {
    const [updated] = await db
      .update(aiChatSessions)
      .set(updates)
      .where(eq(aiChatSessions.id, id))
      .returning();
    return updated;
  }

  async getActiveChatSessions(tenantId: string): Promise<AiChatSession[]> {
    return await db.select().from(aiChatSessions)
      .where(and(
        eq(aiChatSessions.tenantId, tenantId),
        eq(aiChatSessions.status, "active")
      ));
  }

  async countChatSessions(tenantId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(aiChatSessions)
      .where(eq(aiChatSessions.tenantId, tenantId));
    return result?.count || 0;
  }

  async getAvgChatConfidence(tenantId: string): Promise<number> {
    const [result] = await db
      .select({ avg: sql<number>`avg(confidence::numeric)` })
      .from(aiChatSessions)
      .where(eq(aiChatSessions.tenantId, tenantId));
    return result?.avg || 0;
  }

  async getTopUsedTemplates(tenantId: string): Promise<Array<{ name: string; usageCount: number }>> {
    return await db
      .select({
        name: aiChatTemplates.name,
        usageCount: aiChatTemplates.usageCount
      })
      .from(aiChatTemplates)
      .where(eq(aiChatTemplates.tenantId, tenantId))
      .orderBy(desc(aiChatTemplates.usageCount))
      .limit(10);
  }

  async getChatSatisfactionRate(tenantId: string): Promise<number> {
    const [result] = await db
      .select({ avg: sql<number>`avg(satisfaction_rating)` })
      .from(aiChatSessions)
      .where(and(
        eq(aiChatSessions.tenantId, tenantId),
        isNotNull(aiChatSessions.satisfactionRating)
      ));
    return result?.avg || 0;
  }

  // 📦 INVENTORY MANAGEMENT IMPLEMENTATIONS
  async getInventoryAlerts(tenantId: string): Promise<InventoryAlert[]> {
    return await db.select().from(inventoryAlerts)
      .where(eq(inventoryAlerts.tenantId, tenantId))
      .orderBy(desc(inventoryAlerts.createdAt));
  }

  async createInventoryAlert(alert: InsertInventoryAlert): Promise<InventoryAlert> {
    const [created] = await db.insert(inventoryAlerts).values(alert).returning();
    return created;
  }

  async updateInventoryAlert(id: string, updates: Partial<InventoryAlert>): Promise<InventoryAlert | undefined> {
    const [updated] = await db
      .update(inventoryAlerts)
      .set(updates)
      .where(eq(inventoryAlerts.id, id))
      .returning();
    return updated;
  }

  async acknowledgeAlert(id: string, userId: string): Promise<boolean> {
    const [updated] = await db
      .update(inventoryAlerts)
      .set({
        status: "acknowledged",
        acknowledgedBy: userId,
        acknowledgedAt: new Date()
      })
      .where(eq(inventoryAlerts.id, id))
      .returning();
    return !!updated;
  }

  async checkLowStockProducts(tenantId: string): Promise<InventoryAlert[]> {
    // Get products with low stock
    const lowStockProducts = await db
      .select({
        id: products.id,
        name: products.name,
        stock: products.stock,
        lowStockThreshold: products.lowStockThreshold
      })
      .from(products)
      .where(and(
        eq(products.tenantId, tenantId),
        sql`${products.stock} <= ${products.lowStockThreshold}`
      ));

    // Create alerts for low stock products
    const alerts: InventoryAlert[] = [];
    for (const product of lowStockProducts) {
      const alert: InsertInventoryAlert = {
        tenantId,
        productId: product.id,
        alertType: "low_stock",
        threshold: product.lowStockThreshold || 5,
        currentStock: product.stock,
        priority: product.stock === 0 ? "critical" : "high"
      };
      
      const created = await this.createInventoryAlert(alert);
      alerts.push(created);
    }
    
    return alerts;
  }

  // 🎯 LOYALTY PROGRAM IMPLEMENTATIONS
  async getLoyaltyProgram(tenantId: string): Promise<LoyaltyProgram | undefined> {
    const [program] = await db.select().from(loyaltyProgram)
      .where(eq(loyaltyProgram.tenantId, tenantId))
      .limit(1);
    return program;
  }

  async createLoyaltyProgram(program: InsertLoyaltyProgram): Promise<LoyaltyProgram> {
    const [created] = await db.insert(loyaltyProgram).values(program).returning();
    return created;
  }

  async updateLoyaltyProgram(id: string, updates: Partial<LoyaltyProgram>): Promise<LoyaltyProgram | undefined> {
    const [updated] = await db
      .update(loyaltyProgram)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(loyaltyProgram.id, id))
      .returning();
    return updated;
  }

  async getCustomerLoyaltyPoints(customerId: string, tenantId: string): Promise<CustomerLoyaltyPoints | undefined> {
    const [points] = await db.select().from(customerLoyaltyPoints)
      .where(and(
        eq(customerLoyaltyPoints.customerId, customerId),
        eq(customerLoyaltyPoints.tenantId, tenantId)
      ));
    return points;
  }

  async createCustomerLoyaltyPoints(points: InsertCustomerLoyaltyPoints): Promise<CustomerLoyaltyPoints> {
    const [created] = await db.insert(customerLoyaltyPoints).values(points).returning();
    return created;
  }

  async updateCustomerLoyaltyPoints(customerId: string, tenantId: string, updates: Partial<CustomerLoyaltyPoints>): Promise<CustomerLoyaltyPoints | undefined> {
    const [updated] = await db
      .update(customerLoyaltyPoints)
      .set({ ...updates, updatedAt: new Date() })
      .where(and(
        eq(customerLoyaltyPoints.customerId, customerId),
        eq(customerLoyaltyPoints.tenantId, tenantId)
      ))
      .returning();
    return updated;
  }

  async awardLoyaltyPoints(customerId: string, tenantId: string, points: number, reason: string): Promise<void> {
    const existing = await this.getCustomerLoyaltyPoints(customerId, tenantId);
    
    if (existing) {
      await this.updateCustomerLoyaltyPoints(customerId, tenantId, {
        totalPointsEarned: existing.totalPointsEarned + points,
        currentPoints: existing.currentPoints + points,
        lastActivityDate: new Date()
      });
    } else {
      await this.createCustomerLoyaltyPoints({
        customerId,
        tenantId,
        totalPointsEarned: points,
        currentPoints: points,
        lastActivityDate: new Date()
      });
    }
  }

  async redeemLoyaltyPoints(customerId: string, tenantId: string, points: number): Promise<boolean> {
    const existing = await this.getCustomerLoyaltyPoints(customerId, tenantId);
    
    if (!existing || existing.currentPoints < points) {
      return false; // Not enough points
    }
    
    await this.updateCustomerLoyaltyPoints(customerId, tenantId, {
      currentPoints: existing.currentPoints - points,
      pointsRedeemed: existing.pointsRedeemed + points,
      lastActivityDate: new Date()
    });
    
    return true;
  }

  // 🔔 NOTIFICATION IMPLEMENTATIONS
  async getNotificationTemplates(tenantId: string): Promise<NotificationTemplate[]> {
    return await db.select().from(notificationTemplates)
      .where(eq(notificationTemplates.tenantId, tenantId))
      .orderBy(notificationTemplates.name);
  }

  async createNotificationTemplate(template: InsertNotificationTemplate): Promise<NotificationTemplate> {
    const [created] = await db.insert(notificationTemplates).values(template).returning();
    return created;
  }

  async updateNotificationTemplate(id: string, updates: Partial<NotificationTemplate>): Promise<NotificationTemplate | undefined> {
    const [updated] = await db
      .update(notificationTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(notificationTemplates.id, id))
      .returning();
    return updated;
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [created] = await db.insert(notifications).values(notification).returning();
    return created;
  }

  async getUnreadNotifications(userId: string, tenantId: string): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(and(
        eq(notifications.userId, userId),
        eq(notifications.tenantId, tenantId),
        isNull(notifications.readAt)
      ))
      .orderBy(desc(notifications.createdAt));
  }

  async markNotificationAsRead(id: string): Promise<boolean> {
    const [updated] = await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(eq(notifications.id, id))
      .returning();
    return !!updated;
  }

  async sendNotificationToCustomer(customerId: string, tenantId: string, type: string, content: string): Promise<Notification> {
    const notification: InsertNotification = {
      tenantId,
      customerId,
      type,
      title: "Nová správa",
      content,
      priority: "medium",
      status: "sent",
      sentAt: new Date()
    };
    
    return await this.createNotification(notification);
  }

  // 📊 ANALYTICS IMPLEMENTATIONS
  async trackEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent> {
    const [created] = await db.insert(analyticsEvents).values(event).returning();
    return created;
  }

  async getPerformanceMetrics(tenantId: string, metricName: string, periodType: string): Promise<PerformanceMetric[]> {
    return await db.select().from(performanceMetrics)
      .where(and(
        eq(performanceMetrics.tenantId, tenantId),
        eq(performanceMetrics.metricName, metricName),
        eq(performanceMetrics.periodType, periodType)
      ))
      .orderBy(desc(performanceMetrics.periodStart));
  }

  async recordPerformanceMetric(metric: InsertPerformanceMetric): Promise<PerformanceMetric> {
    const [created] = await db.insert(performanceMetrics).values(metric).returning();
    return created;
  }

  async getCustomerEngagementMetrics(tenantId: string): Promise<any> {
    const [totalCustomers] = await db
      .select({ count: sql<number>`count(*)` })
      .from(customers)
      .where(eq(customers.tenantId, tenantId));

    const [activeCustomers] = await db
      .select({ count: sql<number>`count(distinct customer_id)` })
      .from(analyticsEvents)
      .where(and(
        eq(analyticsEvents.tenantId, tenantId),
        sql`${analyticsEvents.createdAt} >= now() - interval '30 days'`
      ));

    return {
      totalCustomers: totalCustomers?.count || 0,
      activeCustomers: activeCustomers?.count || 0,
      engagementRate: totalCustomers?.count ? 
        (activeCustomers?.count || 0) / totalCustomers.count * 100 : 0
    };
  }

  async getPlatformHealthMetrics(): Promise<any> {
    const [totalTenants] = await db
      .select({ count: sql<number>`count(*)` })
      .from(tenants);

    const [totalProducts] = await db
      .select({ count: sql<number>`count(*)` })
      .from(products);

    const [totalOrders] = await db
      .select({ count: sql<number>`count(*)` })
      .from(orders);

    return {
      totalTenants: totalTenants?.count || 0,
      totalProducts: totalProducts?.count || 0,
      totalOrders: totalOrders?.count || 0,
      timestamp: new Date()
    };
  }
  // 💬 CHAT SYSTEM IMPLEMENTATIONS
  async getChatConversations(userId: string): Promise<ChatConversation[]> {
    return await db.select()
      .from(chatConversations)
      .where(eq(chatConversations.userId, userId))
      .orderBy(desc(chatConversations.updatedAt));
  }

  async createChatConversation(conversation: InsertChatConversation): Promise<ChatConversation> {
    const [created] = await db.insert(chatConversations).values({
      ...conversation,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();
    return created;
  }

  async updateChatConversation(id: string, updates: Partial<ChatConversation>): Promise<ChatConversation | undefined> {
    const [updated] = await db
      .update(chatConversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(chatConversations.id, id))
      .returning();
    return updated;
  }

  async getChatMessages(conversationId: string): Promise<ChatMessage[]> {
    return await db.select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, conversationId))
      .orderBy(chatMessages.createdAt);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [created] = await db.insert(chatMessages).values({
      ...message,
      createdAt: new Date()
    }).returning();
    return created;
  }

  async deleteChatConversation(id: string): Promise<void> {
    // First delete all messages
    await db.delete(chatMessages).where(eq(chatMessages.conversationId, id));
    // Then delete conversation
    await db.delete(chatConversations).where(eq(chatConversations.id, id));
  }
}

export const storage = new DatabaseStorage();