import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  
  // Role system for multi-tenant
  role: text("role").notNull().default("tenant_admin"), // super_admin, tenant_admin
  tenantId: varchar("tenant_id").references(() => tenants.id), // null for super_admin, set for tenant_admin
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Session storage table - mandatory for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Tenants table - companies that rent our system
export const tenants = pgTable("tenants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Company info
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  
  // Company registration numbers (Slovak/Czech business)
  ico: text("ico"), // IČO - Identifikačné číslo organizácie
  dic: text("dic"), // DIČ - Daňové identifikačné číslo  
  icdph: text("icdph"), // IČ DPH - Identifikačné číslo pre DPH
  
  // Address
  address: text("address"),
  city: text("city"),
  postalCode: text("postal_code"),
  country: text("country").default("SK"),
  
  // Business details
  businessType: text("business_type"), // retail, ecommerce, services, etc.
  website: text("website"),
  description: text("description"),
  
  // Status
  status: text("status").notNull().default("active"), // active, suspended, cancelled
  plan: text("plan").notNull().default("standard"), // standard (30€/month)
  
  // Settings
  allowsMessaging: boolean("allows_messaging").default(true),
  maxCustomers: integer("max_customers").default(-1), // -1 = unlimited
  maxMessages: integer("max_messages").default(-1), // -1 = unlimited
  
  // Billing
  currency: text("currency").default("EUR"),
  monthlyPrice: decimal("monthly_price", { precision: 10, scale: 2 }).default("30.00"),
  nextBillingDate: timestamp("next_billing_date"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Subscriptions/billing table
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Subscription details
  plan: text("plan").notNull().default("standard"),
  status: text("status").notNull().default("active"), // active, past_due, cancelled, suspended
  
  // Pricing
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("EUR"),
  
  // Billing cycle
  billingPeriod: text("billing_period").notNull().default("monthly"), // monthly, yearly
  currentPeriodStart: timestamp("current_period_start").notNull(),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  
  // Payment details
  paymentStatus: text("payment_status").notNull().default("pending"), // pending, paid, failed, overdue
  paymentMethod: text("payment_method"), // comgate, sum_up, manual
  lastPaymentDate: timestamp("last_payment_date"),
  nextPaymentDate: timestamp("next_payment_date"),
  
  // Trial
  trialStart: timestamp("trial_start"),
  trialEnd: timestamp("trial_end"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Products system - PrestaShop style
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Basic product info
  name: text("name").notNull(),
  description: text("description"),
  shortDescription: text("short_description"),
  reference: text("reference"), // SKU/Code
  ean13: text("ean13"), // Barcode
  upc: text("upc"), // Universal Product Code
  
  // Pricing
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  wholesalePrice: decimal("wholesale_price", { precision: 10, scale: 2 }),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }),
  
  // Status and visibility
  active: boolean("active").notNull().default(true),
  available: boolean("available").notNull().default(true),
  showPrice: boolean("show_price").notNull().default(true),
  onlineOnly: boolean("online_only").notNull().default(false),
  
  // Stock (base product, combinations override this)
  stockQuantity: integer("stock_quantity").notNull().default(0),
  minimalQuantity: integer("minimal_quantity").notNull().default(1),
  
  // Weight and dimensions
  weight: decimal("weight", { precision: 10, scale: 6 }).default("0.000000"),
  width: decimal("width", { precision: 10, scale: 6 }).default("0.000000"),
  height: decimal("height", { precision: 10, scale: 6 }).default("0.000000"),
  depth: decimal("depth", { precision: 10, scale: 6 }).default("0.000000"),
  
  // SEO
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  linkRewrite: text("link_rewrite"), // URL slug
  
  // Live commerce specific
  liveCode: text("live_code"), // Special code for live streams
  livePrice: decimal("live_price", { precision: 10, scale: 2 }), // Special live price
  livePromo: text("live_promo"), // Promo text for live streams
  
  // Images and media
  images: text("images").array().default([]), // Array of image URLs
  mainImageIndex: integer("main_image_index").default(0), // Index of main image in images array
  
  // Dates
  dateAdd: timestamp("date_add").defaultNow(),
  dateUpd: timestamp("date_upd").defaultNow(),
  availableDate: timestamp("available_date"),
});

// Product Categories - hierarchical like PrestaShop
export const productCategories = pgTable("product_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  parentId: varchar("parent_id"), // Self-referencing for hierarchy
  
  // Category info
  name: text("name").notNull(),
  description: text("description"),
  linkRewrite: text("link_rewrite"), // URL slug
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  
  // Hierarchy and ordering
  levelDepth: integer("level_depth").notNull().default(0),
  nleft: integer("nleft").notNull().default(1),
  nright: integer("nright").notNull().default(2),
  position: integer("position").notNull().default(0),
  
  // Status
  active: boolean("active").notNull().default(true),
  
  // Image
  imageUrl: text("image_url"),
  
  dateAdd: timestamp("date_add").defaultNow(),
  dateUpd: timestamp("date_upd").defaultNow(),
});

// Product to Category associations (M:N)
export const productCategoryAssociations = pgTable("product_category_associations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  categoryId: varchar("category_id").references(() => productCategories.id).notNull(),
  position: integer("position").notNull().default(0),
});

// Attribute Groups (Farba, Veľkosť, Materiál)
export const attributeGroups = pgTable("attribute_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  name: text("name").notNull(),
  publicName: text("public_name").notNull(), // Display name
  isColorGroup: boolean("is_color_group").notNull().default(false),
  groupType: text("group_type").notNull().default("select"), // select, radio, color
  position: integer("position").notNull().default(0),
});

// Attributes (Červená, XL, Bavlna)
export const attributes = pgTable("attributes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  attributeGroupId: varchar("attribute_group_id").references(() => attributeGroups.id).notNull(),
  
  name: text("name").notNull(),
  color: text("color"), // Hex color for color attributes
  position: integer("position").notNull().default(0),
});

// Product Images - galéria obrázkov
export const productImages = pgTable("product_images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  
  imageUrl: text("image_url").notNull(),
  altText: text("alt_text"),
  position: integer("position").notNull().default(0),
  cover: boolean("cover").notNull().default(false), // Cover image
  
  dateAdd: timestamp("date_add").defaultNow(),
});

// Product Videos - videá k produktom
export const productVideos = pgTable("product_videos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  
  videoUrl: text("video_url").notNull(),
  videoType: text("video_type").notNull().default("youtube"), // youtube, vimeo, mp4
  title: text("title"),
  description: text("description"),
  position: integer("position").notNull().default(0),
  
  dateAdd: timestamp("date_add").defaultNow(),
});

// Product Combinations (varianty produktov)
export const productCombinations = pgTable("product_combinations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  
  // Combination specific info
  reference: text("reference"), // Unique SKU for this combination
  supplierReference: text("supplier_reference"),
  ean13: text("ean13"),
  upc: text("upc"),
  
  // Pricing (can override product price)
  priceImpact: decimal("price_impact", { precision: 10, scale: 2 }).notNull().default("0.00"),
  wholesalePriceImpact: decimal("wholesale_price_impact", { precision: 10, scale: 2 }).notNull().default("0.00"),
  unitPriceImpact: decimal("unit_price_impact", { precision: 10, scale: 2 }).notNull().default("0.00"),
  
  // Stock
  stockQuantity: integer("stock_quantity").notNull().default(0),
  minimalQuantity: integer("minimal_quantity").notNull().default(1),
  
  // Weight impact
  weightImpact: decimal("weight_impact", { precision: 10, scale: 6 }).notNull().default("0.000000"),
  
  // Status
  defaultOn: boolean("default_on").notNull().default(false),
  available: boolean("available").notNull().default(true),
  
  // Live commerce
  liveCode: text("live_code"), // Special code for this combination
  livePrice: decimal("live_price", { precision: 10, scale: 2 }), // Override live price
  
  dateAdd: timestamp("date_add").defaultNow(),
  dateUpd: timestamp("date_upd").defaultNow(),
});

// Combination to Attribute associations (Farba: Červená + Veľkosť: XL)
export const combinationAttributeValues = pgTable("combination_attribute_values", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  combinationId: varchar("combination_id").references(() => productCombinations.id).notNull(),
  attributeId: varchar("attribute_id").references(() => attributes.id).notNull(),
});

// Cart functionality - košík pre zákazníkov
export const carts = pgTable("carts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id),
  sessionId: text("session_id"), // For anonymous users
  
  // Cart status
  status: text("status").notNull().default("active"), // active, abandoned, converted
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Cart Items - položky v košíku
export const cartItems = pgTable("cart_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  cartId: varchar("cart_id").references(() => carts.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  combinationId: varchar("combination_id").references(() => productCombinations.id), // Null for base product
  
  // Quantities and pricing
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  
  // Product snapshot (case product gets deleted)
  productName: text("product_name").notNull(),
  productReference: text("product_reference"),
  
  dateAdd: timestamp("date_add").defaultNow(),
});

// Product Features (značka, materiál, štýl)
export const productFeatures = pgTable("product_features", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
});

// Feature Values (Nike, Bavlna, Casual)
export const featureValues = pgTable("feature_values", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  featureId: varchar("feature_id").references(() => productFeatures.id).notNull(),
  
  value: text("value").notNull(),
  position: integer("position").notNull().default(0),
});

// Product to Feature Value associations
export const productFeatureValues = pgTable("product_feature_values", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  featureValueId: varchar("feature_value_id").references(() => featureValues.id).notNull(),
});

export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  // Basic info
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  
  // Address information
  address: text("address"),
  city: text("city"),
  postalCode: text("postal_code"),
  country: text("country").default("SK"),
  
  // Social platform info
  socialHandle: text("social_handle"),
  platform: text("platform"), // facebook, instagram, tiktok, whatsapp
  psid: text("psid"), // Facebook Page Scoped ID for messaging
  profilePicUrl: text("profile_pic_url"),
  
  // Customer tracking
  source: text("source"), // Where they came from: 'facebook_post', 'facebook_ad', 'instagram_story', 'direct', etc.
  firstContactDate: timestamp("first_contact_date").defaultNow(),
  lastContactDate: timestamp("last_contact_date"),
  totalOrders: integer("total_orders").default(0),
  totalSpent: decimal("total_spent", { precision: 10, scale: 2 }).default("0.00"),
  
  // Customer status
  isActive: boolean("is_active").default(true),
  tags: text("tags").array(), // Customer tags for segmentation
  notes: text("notes"), // Internal notes about customer
  
  // Messaging preferences
  allowsMessaging: boolean("allows_messaging").default(true),
  preferredContactMethod: text("preferred_contact_method"), // 'messenger', 'instagram', 'whatsapp', 'email'
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  orderNumber: text("order_number").notNull().unique(),
  customerId: varchar("customer_id").references(() => customers.id),
  productId: varchar("product_id").references(() => products.id),
  quantity: integer("quantity").notNull().default(1),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"), // pending, processing, shipped, delivered, cancelled
  platform: text("platform"), // facebook, instagram, tiktok, direct
  paymentStatus: text("payment_status").notNull().default("pending"), // pending, paid, failed
  paymentMethod: text("payment_method"), // stripe, bank_transfer, cod
  shippingAddress: text("shipping_address"),
  trackingNumber: text("tracking_number"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const liveStreams = pgTable("live_streams", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  platform: text("platform").notNull(), // facebook, instagram, tiktok
  title: text("title").notNull(),
  isActive: boolean("is_active").notNull().default(false),
  viewerCount: integer("viewer_count").notNull().default(0),
  orderCount: integer("order_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const socialComments = pgTable("social_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id),
  liveStreamId: varchar("live_stream_id").references(() => liveStreams.id),
  postId: varchar("post_id"), // Facebook Post ID
  commentId: text("comment_id").unique(), // Facebook Comment ID
  parentCommentId: text("parent_comment_id"), // For reply threads
  platform: text("platform").notNull(),
  content: text("content").notNull(),
  isConverted: boolean("is_converted").notNull().default(false),
  orderId: varchar("order_id").references(() => orders.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id),
  messageId: text("message_id").unique(), // Facebook Message ID
  conversationId: text("conversation_id"), // Facebook Conversation ID
  platform: text("platform").notNull(),
  content: text("content").notNull(),
  isFromCustomer: boolean("is_from_customer").notNull().default(true),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
// Facebook Posts table for timeline management
export const facebookPosts = pgTable("facebook_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  postId: text("post_id").unique().notNull(), // Facebook Post ID
  message: text("message"),
  imageUrl: text("image_url"),
  videoUrl: text("video_url"),
  link: text("link"),
  linkTitle: text("link_title"),
  linkDescription: text("link_description"),
  status: text("status").notNull().default("published"), // draft, scheduled, published
  scheduledFor: timestamp("scheduled_for"),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  shares: integer("shares").default(0),
  reach: integer("reach").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook Page Settings table (tenant-specific pages)
export const facebookPageSettings = pgTable("facebook_page_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  pageId: text("page_id").unique().notNull(),
  pageName: text("page_name").notNull(),
  accessToken: text("access_token").notNull(),
  webhookSecret: text("webhook_secret"),
  isActive: boolean("is_active").notNull().default(true),
  
  // Instagram integration for this page
  enableInstagram: boolean("enable_instagram").notNull().default(false),
  instagramAccountId: text("instagram_account_id"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Facebook API Global Settings table (super admin central configuration)
export const facebookApiSettings = pgTable("facebook_api_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Global Facebook App configuration
  appId: text("app_id").notNull(),
  appSecret: text("app_secret").notNull(),
  accessToken: text("access_token"), // Added Access Token field
  appsecretProof: text("appsecret_proof"),
  webhookVerifyToken: text("webhook_verify_token").notNull(),
  
  // Platform settings
  isActive: boolean("is_active").notNull().default(true),
  webhookUrl: text("webhook_url"), // Already exists, make it editable in UI
  enableSecureMode: boolean("enable_secure_mode").notNull().default(true),
  
  // Instagram messaging support
  enableInstagramMessaging: boolean("enable_instagram_messaging").notNull().default(false),
  instagramBusinessAccountId: text("instagram_business_account_id"),
  
  // API limits and monitoring
  dailyApiLimit: integer("daily_api_limit").default(10000),
  maxDailyRequests: integer("max_daily_requests").default(100000),
  currentApiUsage: integer("current_api_usage").default(0),
  lastUsageReset: timestamp("last_usage_reset").defaultNow(),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bulk messaging campaigns
export const messagingCampaigns = pgTable("messaging_campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  name: text("name").notNull(),
  message: text("message").notNull(),
  platforms: text("platforms").array(), // ['facebook', 'instagram', 'whatsapp']
  targetTags: text("target_tags").array(), // Customer tags to target
  status: text("status").notNull().default("draft"), // draft, sending, completed, failed
  totalRecipients: integer("total_recipients").default(0),
  sentCount: integer("sent_count").default(0),
  deliveredCount: integer("delivered_count").default(0),
  failedCount: integer("failed_count").default(0),
  scheduledFor: timestamp("scheduled_for"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Campaign recipients tracking
export const campaignRecipients = pgTable("campaign_recipients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  campaignId: varchar("campaign_id").references(() => messagingCampaigns.id),
  customerId: varchar("customer_id").references(() => customers.id),
  platform: text("platform").notNull(), // facebook, instagram, whatsapp
  status: text("status").notNull().default("pending"), // pending, sent, delivered, failed, read
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Dashboard Widget Layouts (user customizations)
export const dashboardWidgetLayouts = pgTable("dashboard_widget_layouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  layoutName: text("layout_name").default("default"),
  widgetConfig: jsonb("widget_config").notNull(), // JSON array of widget configurations
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProductSchema = createInsertSchema(products)
  .omit({ id: true, dateAdd: true, dateUpd: true })
  .extend({
    price: z.coerce.number().min(0).optional(),
    wholesalePrice: z.coerce.number().min(0).optional(),
    unitPrice: z.coerce.number().min(0).optional(),
    livePrice: z.coerce.number().min(0).optional(),
    weight: z.coerce.number().min(0).optional(),
    width: z.coerce.number().min(0).optional(),
    height: z.coerce.number().min(0).optional(),
    depth: z.coerce.number().min(0).optional(),
    stockQuantity: z.coerce.number().int().min(0).optional(),
    minimalQuantity: z.coerce.number().int().min(1).optional(),
  });
export const insertProductCategorySchema = createInsertSchema(productCategories).omit({ id: true, dateAdd: true, dateUpd: true });
export const insertProductCategoryAssociationSchema = createInsertSchema(productCategoryAssociations).omit({ id: true });
export const insertAttributeGroupSchema = createInsertSchema(attributeGroups).omit({ id: true });
export const insertAttributeSchema = createInsertSchema(attributes).omit({ id: true });
export const insertProductCombinationSchema = createInsertSchema(productCombinations).omit({ id: true, dateAdd: true, dateUpd: true });
export const insertCombinationAttributeValueSchema = createInsertSchema(combinationAttributeValues).omit({ id: true });
export const insertProductImageSchema = createInsertSchema(productImages).omit({ id: true, dateAdd: true });
export const insertProductVideoSchema = createInsertSchema(productVideos).omit({ id: true, dateAdd: true });
export const insertProductFeatureSchema = createInsertSchema(productFeatures).omit({ id: true });
export const insertFeatureValueSchema = createInsertSchema(featureValues).omit({ id: true });
export const insertProductFeatureValueSchema = createInsertSchema(productFeatureValues).omit({ id: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true });
export const insertLiveStreamSchema = createInsertSchema(liveStreams).omit({ id: true, createdAt: true });
export const insertSocialCommentSchema = createInsertSchema(socialComments).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });
export const insertFacebookPostSchema = createInsertSchema(facebookPosts).omit({ id: true, createdAt: true });
export const insertFacebookPageSettingsSchema = createInsertSchema(facebookPageSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertFacebookApiSettingsSchema = createInsertSchema(facebookApiSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMessagingCampaignSchema = createInsertSchema(messagingCampaigns).omit({ id: true, createdAt: true, completedAt: true });
export const insertCampaignRecipientSchema = createInsertSchema(campaignRecipients).omit({ id: true, createdAt: true });
export const insertDashboardWidgetLayoutSchema = createInsertSchema(dashboardWidgetLayouts).omit({ id: true, createdAt: true, updatedAt: true });


// Types first
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = typeof users.$inferInsert;

export type Tenant = typeof tenants.$inferSelect;
export type InsertTenant = z.infer<typeof insertTenantSchema>;

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export type ProductCategory = typeof productCategories.$inferSelect;
export type InsertProductCategory = z.infer<typeof insertProductCategorySchema>;

export type ProductCategoryAssociation = typeof productCategoryAssociations.$inferSelect;
export type InsertProductCategoryAssociation = z.infer<typeof insertProductCategoryAssociationSchema>;

export type AttributeGroup = typeof attributeGroups.$inferSelect;
export type InsertAttributeGroup = z.infer<typeof insertAttributeGroupSchema>;

export type Attribute = typeof attributes.$inferSelect;
export type InsertAttribute = z.infer<typeof insertAttributeSchema>;

export type ProductCombination = typeof productCombinations.$inferSelect;
export type InsertProductCombination = z.infer<typeof insertProductCombinationSchema>;

export type CombinationAttributeValue = typeof combinationAttributeValues.$inferSelect;
export type InsertCombinationAttributeValue = z.infer<typeof insertCombinationAttributeValueSchema>;

export type ProductImage = typeof productImages.$inferSelect;
export type InsertProductImage = z.infer<typeof insertProductImageSchema>;

export type ProductVideo = typeof productVideos.$inferSelect;
export type InsertProductVideo = z.infer<typeof insertProductVideoSchema>;

export type ProductFeature = typeof productFeatures.$inferSelect;
export type InsertProductFeature = z.infer<typeof insertProductFeatureSchema>;

export type FeatureValue = typeof featureValues.$inferSelect;
export type InsertFeatureValue = z.infer<typeof insertFeatureValueSchema>;

export type ProductFeatureValue = typeof productFeatureValues.$inferSelect;
export type InsertProductFeatureValue = z.infer<typeof insertProductFeatureValueSchema>;

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type LiveStream = typeof liveStreams.$inferSelect;
export type InsertLiveStream = z.infer<typeof insertLiveStreamSchema>;

export type SocialComment = typeof socialComments.$inferSelect;
export type InsertSocialComment = z.infer<typeof insertSocialCommentSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type FacebookPost = typeof facebookPosts.$inferSelect;
export type InsertFacebookPost = z.infer<typeof insertFacebookPostSchema>;

export type FacebookPageSettings = typeof facebookPageSettings.$inferSelect;
export type InsertFacebookPageSettings = z.infer<typeof insertFacebookPageSettingsSchema>;

export type FacebookApiSettings = typeof facebookApiSettings.$inferSelect;
export type InsertFacebookApiSettings = z.infer<typeof insertFacebookApiSettingsSchema>;

// Facebook Webhook Event Log - replace CSV files from PHP
export const facebookWebhookEvents = pgTable("facebook_webhook_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Event identification
  eventType: text("event_type").notNull(), // feed, live_videos, messaging
  eventTime: timestamp("event_time").notNull(),
  pageId: text("page_id").notNull(),
  
  // Raw webhook data for debugging
  rawData: jsonb("raw_data").notNull(),
  
  // Processing status
  processed: boolean("processed").default(false),
  processedAt: timestamp("processed_at"),
  errorMessage: text("error_message"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook Comments/Reactions (replaces reactions_and_comments.csv)
export const facebookInteractions = pgTable("facebook_interactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Facebook IDs
  postId: text("post_id").notNull(),
  commentId: text("comment_id"), // null for reactions
  interactionId: text("interaction_id").unique().notNull(), // Facebook interaction ID
  
  // Interaction details
  type: text("type").notNull(), // comment, like, love, angry, etc.
  message: text("message"), // null for reactions
  
  // User info from Facebook
  fromPsid: text("from_psid").notNull(),
  fromName: text("from_name").notNull(),
  fromProfilePic: text("from_profile_pic"),
  
  // Processing status
  source: text("source").notNull(), // comment, messenger
  isConverted: boolean("is_converted").default(false),
  orderId: varchar("order_id").references(() => orders.id),
  
  eventTime: timestamp("event_time").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook Messenger Events (replaces messengerpage.csv, messengeruser.csv)
export const facebookMessengerEvents = pgTable("facebook_messenger_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Facebook IDs
  messageId: text("message_id").unique(),
  senderId: text("sender_id").notNull(), // PSID
  recipientId: text("recipient_id").notNull(), // Page ID
  
  // Message content
  messageText: text("message_text"),
  messageType: text("message_type").default("text"), // text, image, file, etc.
  attachments: jsonb("attachments"), // For images, files, etc.
  
  // Direction
  isIncoming: boolean("is_incoming").notNull().default(true),
  
  // User info
  senderName: text("sender_name"),
  senderProfilePic: text("sender_profile_pic"),
  
  eventTime: timestamp("event_time").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook Live Events (replaces live.csv)
export const facebookLiveEvents = pgTable("facebook_live_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  videoId: text("video_id").notNull(),
  status: text("status").notNull(), // live, scheduled, ended
  title: text("title"),
  description: text("description"),
  
  // Metrics
  viewerCount: integer("viewer_count").default(0),
  totalViews: integer("total_views").default(0),
  
  eventTime: timestamp("event_time").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 🎭 EMOJI REACTIONS SYSTEM - Univerzálne reakcie pre správy, produkty, live streamy
export const reactions = pgTable("reactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Na čo sa reaguje
  targetType: text("target_type").notNull(), // 'message', 'product', 'live_stream', 'order', 'customer'
  targetId: varchar("target_id").notNull(), // ID cieľového objektu
  
  // Kto reaguje
  userId: varchar("user_id").references(() => users.id), // null pre reakcie zákazníkov
  customerId: varchar("customer_id").references(() => customers.id), // null pre reakcie operátorov
  
  // Aká reakcia
  emoji: text("emoji").notNull(), // '👍', '❤️', '😍', '🔥', '👎', '🤔', '💯', '😂', '😱', '💀'
  emojiName: text("emoji_name").notNull(), // 'thumbs_up', 'heart', 'heart_eyes', 'fire', 'thumbs_down', 'thinking'
  
  // Kontext
  platform: text("platform").default("dashboard"), // 'dashboard', 'messenger', 'instagram', 'whatsapp'
  context: text("context"), // 'live_commerce', 'customer_support', 'product_feedback'
  metadata: jsonb("metadata"), // Dodatočné dáta
  
  // Sledovanie
  isActive: boolean("is_active").notNull().default(true), // Pre soft delete
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => {
  return {
    // Unique constraint - jeden človek môže mať len jednu reakciu na jeden target
    uniqueReaction: index("unique_reaction_idx").on(
      table.targetType, 
      table.targetId, 
      table.userId, 
      table.customerId,
      table.tenantId
    ),
    // Index pre rýchle vyhľadávanie
    targetLookup: index("reactions_target_idx").on(table.targetType, table.targetId, table.tenantId),
    // Index pre časové dotazy
    timeIndex: index("reactions_time_idx").on(table.createdAt),
  };
});

// 🎯 QUICK RESPONSE TEMPLATES - Prednastavené emoji odpovede pre rýchlu komunikáciu
export const quickResponseTemplates = pgTable("quick_response_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Template info
  name: text("name").notNull(), // "Pozitívna odpoveď", "Ospravedlnenie", "Ďakujem"
  emoji: text("emoji").notNull(), // '👍❤️😊'
  text: text("text"), // Voliteľný text s emoji
  
  // Kategorizácia
  category: text("category").notNull(), // 'positive', 'negative', 'neutral', 'question', 'urgent'
  context: text("context").notNull(), // 'customer_support', 'live_commerce', 'general'
  platform: text("platform").array().default([]), // ['messenger', 'instagram', 'dashboard']
  
  // Nastavenia
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  
  // Použitie
  usageCount: integer("usage_count").notNull().default(0),
  lastUsed: timestamp("last_used"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// PHP Webhook Compatible Tables - Presne ako v PHP systéme
export const messagesIn = pgTable("messages_in", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventTime: timestamp("event_time").notNull(),
  pageId: text("page_id").notNull(),
  senderId: text("sender_id").notNull(),
  senderName: text("sender_name"),
  senderPic: text("sender_pic"),
  senderUrl: text("sender_url"),
  recipientId: text("recipient_id").notNull(),
  kind: text("kind").notNull(), // MESSAGE, ECHO, POSTBACK
  mid: text("mid").unique(), // 🔧 OPRAVA: Pridaný unique constraint pre ON CONFLICT
  text: text("text"),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const people = pgTable("people", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventTime: timestamp("event_time").notNull(),
  pageId: text("page_id").notNull(),
  userId: text("user_id").notNull().unique(),
  fullName: text("full_name"),
  profilePic: text("profile_pic"),
  profileUrl: text("profile_url"),
  source: text("source").notNull(), // messaging, feed
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const feedComments = pgTable("feed_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventTime: timestamp("event_time").notNull(),
  pageId: text("page_id").notNull(),
  postId: text("post_id").notNull(),
  commentId: text("comment_id").notNull().unique(),
  verb: text("verb").notNull(), // add, edit, remove
  fromId: text("from_id"),
  fromName: text("from_name"),
  message: text("message"),
  parentId: text("parent_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const feedReactions = pgTable("feed_reactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventTime: timestamp("event_time").notNull(),
  pageId: text("page_id").notNull(),
  postId: text("post_id").notNull(),
  commentId: text("comment_id"),
  verb: text("verb").notNull(), // add, remove
  fromId: text("from_id"),
  fromName: text("from_name"),
  reactionType: text("reaction_type").notNull(), // LIKE, LOVE, ANGRY, etc.
  parentId: text("parent_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const feedPosts = pgTable("feed_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventTime: timestamp("event_time").notNull(),
  pageId: text("page_id").notNull(),
  postId: text("post_id").notNull().unique(),
  verb: text("verb").notNull(), // add, edit, remove
  item: text("item"), // status, photo, video, etc.
  message: text("message"),
  fromId: text("from_id"),
  fromName: text("from_name"),
  attachmentsJson: jsonb("attachments_json"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Extended types for API responses
export type OrderWithDetails = Order & {
  customer?: Customer;
  product?: Product;
};

export type CommentWithDetails = SocialComment & {
  customer?: Customer;
  liveStream?: LiveStream;
  post?: FacebookPost;
  replies?: SocialComment[];
};

export type MessagingCampaign = typeof messagingCampaigns.$inferSelect;
export type InsertMessagingCampaign = z.infer<typeof insertMessagingCampaignSchema>;

export type CampaignRecipient = typeof campaignRecipients.$inferSelect;
export type InsertCampaignRecipient = z.infer<typeof insertCampaignRecipientSchema>;

export type DashboardWidgetLayout = typeof dashboardWidgetLayouts.$inferSelect;
export type InsertDashboardWidgetLayout = z.infer<typeof insertDashboardWidgetLayoutSchema>;

// Webhook Insert schemas (need to be after table definitions)
export const insertFacebookWebhookEventSchema = createInsertSchema(facebookWebhookEvents).omit({ id: true, createdAt: true });
export const insertFacebookInteractionSchema = createInsertSchema(facebookInteractions).omit({ id: true, createdAt: true });
export const insertFacebookMessengerEventSchema = createInsertSchema(facebookMessengerEvents).omit({ id: true, createdAt: true });
export const insertFacebookLiveEventSchema = createInsertSchema(facebookLiveEvents).omit({ id: true, createdAt: true });

// 🎭 EMOJI REACTIONS - TypeScript typy
export const insertReactionSchema = createInsertSchema(reactions).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});
export const insertQuickResponseTemplateSchema = createInsertSchema(quickResponseTemplates).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true,
  usageCount: true,
  lastUsed: true
});

export type Reaction = typeof reactions.$inferSelect;
export type InsertReaction = z.infer<typeof insertReactionSchema>;
export type QuickResponseTemplate = typeof quickResponseTemplates.$inferSelect;
export type InsertQuickResponseTemplate = z.infer<typeof insertQuickResponseTemplateSchema>;

// 🎭 Extended types pre API responses s reakciami
export type MessageWithReactions = Message & {
  reactions?: Reaction[];
  reactionCounts?: Record<string, number>;
};

export type ProductWithReactions = Product & {
  reactions?: Reaction[];
  reactionCounts?: Record<string, number>;
};

// Cart Insert Schemas  
export const insertCartSchema = createInsertSchema(carts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCartItemSchema = createInsertSchema(cartItems).omit({ id: true, dateAdd: true });

// Cart Types
export type Cart = typeof carts.$inferSelect;
export type InsertCart = z.infer<typeof insertCartSchema>;

export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;

// PHP Compatible Insert Schemas  
export const insertMessagesInSchema = createInsertSchema(messagesIn).omit({ id: true, createdAt: true });
export const insertPeopleSchema = createInsertSchema(people).omit({ id: true, createdAt: true, updatedAt: true });
export const insertFeedCommentsSchema = createInsertSchema(feedComments).omit({ id: true, createdAt: true });
export const insertFeedReactionsSchema = createInsertSchema(feedReactions).omit({ id: true, createdAt: true });
export const insertFeedPostsSchema = createInsertSchema(feedPosts).omit({ id: true, createdAt: true });

export type FacebookWebhookEvent = typeof facebookWebhookEvents.$inferSelect;
export type InsertFacebookWebhookEvent = z.infer<typeof insertFacebookWebhookEventSchema>;

export type FacebookInteraction = typeof facebookInteractions.$inferSelect;
export type InsertFacebookInteraction = z.infer<typeof insertFacebookInteractionSchema>;

export type FacebookMessengerEvent = typeof facebookMessengerEvents.$inferSelect;
export type InsertFacebookMessengerEvent = z.infer<typeof insertFacebookMessengerEventSchema>;

export type FacebookLiveEvent = typeof facebookLiveEvents.$inferSelect;
export type InsertFacebookLiveEvent = z.infer<typeof insertFacebookLiveEventSchema>;

// PHP Compatible Types
export type MessagesIn = typeof messagesIn.$inferSelect;
export type InsertMessagesIn = z.infer<typeof insertMessagesInSchema>;

export type People = typeof people.$inferSelect;
export type InsertPeople = z.infer<typeof insertPeopleSchema>;

export type FeedComments = typeof feedComments.$inferSelect;
export type InsertFeedComments = z.infer<typeof insertFeedCommentsSchema>;

export type FeedReactions = typeof feedReactions.$inferSelect;
export type InsertFeedReactions = z.infer<typeof insertFeedReactionsSchema>;

export type FeedPosts = typeof feedPosts.$inferSelect;
export type InsertFeedPosts = z.infer<typeof insertFeedPostsSchema>;

// 🎨 PRODUCT VARIANTS SYSTEM - BRUTÁLNA ÚROVEŇ!
export const productAttributes = pgTable("product_attributes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(), // "Farba", "Veľkosť", "Materiál"
  type: varchar("type", { length: 50 }).notNull().default("text"), // "color", "size", "text", "number"
  sortOrder: integer("sort_order").default(0),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const productAttributeValues = pgTable("product_attribute_values", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  attributeId: varchar("attribute_id").notNull().references(() => productAttributes.id),
  value: varchar("value", { length: 255 }).notNull(), // "Červená", "XL", "Bavlna"
  colorCode: varchar("color_code", { length: 7 }), // "#FF0000" pre farby
  sortOrder: integer("sort_order").default(0),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const productVariants = pgTable("product_variants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  name: varchar("name", { length: 255 }), // "Červená - XL"
  reference: varchar("reference", { length: 255 }), // "PROD-001-RED-XL"
  price: decimal("price", { precision: 10, scale: 2 }),
  livePrice: decimal("live_price", { precision: 10, scale: 2 }),
  stockQuantity: integer("stock_quantity").default(0),
  weight: decimal("weight", { precision: 10, scale: 6 }),
  active: boolean("active").default(true),
  isDefault: boolean("is_default").default(false), // Hlavný variant
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const productVariantAttributes = pgTable("product_variant_attributes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  variantId: varchar("variant_id").notNull().references(() => productVariants.id),
  attributeId: varchar("attribute_id").notNull().references(() => productAttributes.id),
  valueId: varchar("value_id").notNull().references(() => productAttributeValues.id),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Variant Type Definitions
export type ProductAttribute = typeof productAttributes.$inferSelect;
export type InsertProductAttribute = typeof productAttributes.$inferInsert;

export type ProductAttributeValue = typeof productAttributeValues.$inferSelect;
export type InsertProductAttributeValue = typeof productAttributeValues.$inferInsert;

export type ProductVariant = typeof productVariants.$inferSelect;
export type InsertProductVariant = typeof productVariants.$inferInsert;

export type ProductVariantAttribute = typeof productVariantAttributes.$inferSelect;
export type InsertProductVariantAttribute = typeof productVariantAttributes.$inferInsert;
