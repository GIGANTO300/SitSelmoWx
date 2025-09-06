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

// Gamification Tables - Achievement System
export const achievements = pgTable("achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Achievement details
  code: text("code").notNull().unique(), // FIRST_PURCHASE, EXPLORER_10, TRENDSETTER
  name: text("name").notNull(), // "Prvý nákup", "Prieskumník", "Trendsetter"
  description: text("description").notNull(),
  icon: text("icon").notNull(), // emoji or icon name: "🏆", "🌟", "💎"
  
  // Achievement type and rarity
  category: text("category").notNull(), // discovery, purchase, social, streak, special
  rarity: text("rarity").notNull().default("common"), // common, rare, epic, legendary
  
  // Points and rewards
  points: integer("points").notNull().default(10),
  xpReward: integer("xp_reward").notNull().default(100),
  
  // Requirements
  requirements: jsonb("requirements").notNull(), // {type: "product_views", count: 10}
  
  // Status
  active: boolean("active").notNull().default(true),
  hidden: boolean("hidden").notNull().default(false), // Hidden until unlocked
  
  createdAt: timestamp("created_at").defaultNow(),
});

// User achievements - tracking unlocked achievements
export const userAchievements = pgTable("user_achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  achievementId: varchar("achievement_id").references(() => achievements.id).notNull(),
  
  // Progress tracking
  progress: integer("progress").notNull().default(0),
  progressMax: integer("progress_max").notNull().default(1),
  completed: boolean("completed").notNull().default(false),
  
  // Dates
  unlockedAt: timestamp("unlocked_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User gamification profile
export const userGamificationProfiles = pgTable("user_gamification_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull().unique(),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Level and XP
  level: integer("level").notNull().default(1),
  currentXp: integer("current_xp").notNull().default(0),
  totalXp: integer("total_xp").notNull().default(0),
  
  // Points and currency
  totalPoints: integer("total_points").notNull().default(0),
  availablePoints: integer("available_points").notNull().default(0),
  
  // Statistics
  totalAchievements: integer("total_achievements").notNull().default(0),
  productsDiscovered: integer("products_discovered").notNull().default(0),
  categoriesExplored: integer("categories_explored").notNull().default(0),
  daysStreak: integer("days_streak").notNull().default(0),
  lastActivityDate: timestamp("last_activity_date"),
  
  // Badges and titles
  currentTitle: text("current_title").default("Nováčik"),
  currentBadge: text("current_badge"),
  
  // Preferences
  showPublicProfile: boolean("show_public_profile").notNull().default(true),
  receiveNotifications: boolean("receive_notifications").notNull().default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Discovery activities - track user interactions
export const discoveryActivities = pgTable("discovery_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Activity type
  activityType: text("activity_type").notNull(), // view, like, share, purchase, review, wishlist
  
  // Related entities
  productId: varchar("product_id").references(() => products.id),
  categoryId: varchar("category_id").references(() => productCategories.id),
  
  // Points and XP earned
  pointsEarned: integer("points_earned").notNull().default(0),
  xpEarned: integer("xp_earned").notNull().default(0),
  
  // Activity metadata
  metadata: jsonb("metadata"), // {duration: 30, source: "discovery_feed", tags: ["new", "trending"]}
  
  // Timestamp
  createdAt: timestamp("created_at").defaultNow(),
});

// Daily challenges
export const dailyChallenges = pgTable("daily_challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  
  // Challenge details
  title: text("title").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  
  // Requirements
  challengeType: text("challenge_type").notNull(), // view_products, explore_category, share_product
  targetCount: integer("target_count").notNull().default(1),
  targetCategory: varchar("target_category"), // Optional category restriction
  
  // Rewards
  pointReward: integer("point_reward").notNull().default(50),
  xpReward: integer("xp_reward").notNull().default(100),
  
  // Dates
  activeDate: timestamp("active_date").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// User daily challenge progress
export const userDailyChallenges = pgTable("user_daily_challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  challengeId: varchar("challenge_id").references(() => dailyChallenges.id).notNull(),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Progress
  currentProgress: integer("current_progress").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  claimedReward: boolean("claimed_reward").notNull().default(false),
  
  // Dates
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Leaderboard
export const leaderboard = pgTable("leaderboard", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  
  // Period tracking
  periodType: text("period_type").notNull(), // daily, weekly, monthly, all_time
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  
  // Scores
  totalPoints: integer("total_points").notNull().default(0),
  totalXp: integer("total_xp").notNull().default(0),
  achievementCount: integer("achievement_count").notNull().default(0),
  
  // Ranking
  rank: integer("rank"),
  previousRank: integer("previous_rank"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Product Images - galéria obrázkov
export const productImages = pgTable("product_images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").references(() => products.id).notNull(),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  imageUrl: text("image_url").notNull(),
  caption: text("caption"),
  position: integer("position").notNull().default(0),
  isMain: boolean("is_main").notNull().default(false),
  
  // Dimensions
  width: integer("width"),
  height: integer("height"),
  
  dateAdd: timestamp("date_add").defaultNow(),
});

// Product Combinations (Červená/XL, Modrá/M) - PrestaShop style
export const productCombinations = pgTable("product_combinations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  
  reference: text("reference"), // Combination specific SKU
  ean13: text("ean13"),
  upc: text("upc"),
  
  // Pricing
  wholesalePrice: decimal("wholesale_price", { precision: 10, scale: 2 }),
  price: decimal("price", { precision: 10, scale: 2 }), // Additional price
  ecotax: decimal("ecotax", { precision: 10, scale: 2 }).default("0.00"),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }),
  
  // Stock
  quantity: integer("quantity").notNull().default(0),
  minimalQuantity: integer("minimal_quantity").notNull().default(1),
  lowStockLevel: integer("low_stock_level"),
  lowStockAlert: boolean("low_stock_alert").notNull().default(false),
  
  // Weight
  weight: decimal("weight", { precision: 10, scale: 6 }).default("0.000000"),
  
  // Default combination
  defaultOn: boolean("default_on").notNull().default(false),
  
  // Availability
  availableDate: timestamp("available_date"),
  
  // Live commerce
  liveCode: text("live_code"), // Special code for this combination
  livePrice: decimal("live_price", { precision: 10, scale: 2 }),
});

// Product Combination Attributes (link table)
export const productCombinationAttributes = pgTable("product_combination_attributes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  combinationId: varchar("combination_id").references(() => productCombinations.id).notNull(),
  attributeId: varchar("attribute_id").references(() => attributes.id).notNull(),
});

// Customers table 
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Basic info
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  
  // Communication preferences
  preferredChannel: text("preferred_channel").default("facebook"), // facebook, instagram, email, phone
  facebookId: text("facebook_id").unique(),
  instagramId: text("instagram_id"),
  tiktokId: text("tiktok_id"),
  
  // Legacy compatibility fields for database-storage.ts
  psid: text("psid"), // Facebook Page-Scoped ID
  profilePicUrl: text("profile_pic_url"), // Profile picture URL
  socialHandle: text("social_handle"), // Social media handle
  platform: text("platform"), // Primary social platform
  source: text("source"), // Lead source
  allowsMessaging: boolean("allows_messaging").default(true), // Can send messages
  isActive: boolean("is_active").default(true), // Customer is active
  lastContactDate: timestamp("last_contact_date"), // Last contact date
  
  // Address
  address: text("address"),
  city: text("city"),
  postalCode: text("postal_code"),
  country: text("country").default("SK"),
  
  // Tags and segmentation
  tags: text("tags").array().default([]), // VIP, frequent_buyer, influencer
  segment: text("segment"), // new, regular, vip, inactive
  
  // Metadata
  notes: text("notes"),
  birthDate: timestamp("birth_date"),
  lastPurchaseDate: timestamp("last_purchase_date"),
  totalSpent: decimal("total_spent", { precision: 10, scale: 2 }).default("0.00"),
  orderCount: integer("order_count").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Live streams table 
export const liveStreams = pgTable("live_streams", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Stream info
  title: text("title").notNull(),
  description: text("description"),
  platform: text("platform").notNull(), // facebook, instagram, tiktok, multi
  streamUrl: text("stream_url"),
  streamKey: text("stream_key"),
  
  // Status
  status: text("status").notNull().default("scheduled"), // scheduled, live, ended, cancelled
  isActive: boolean("is_active").default(false), // For database-storage.ts compatibility
  viewerCount: integer("viewer_count").default(0),
  peakViewers: integer("peak_viewers").default(0),
  
  // Engagement metrics
  totalComments: integer("total_comments").default(0),
  totalReactions: integer("total_reactions").default(0),
  totalShares: integer("total_shares").default(0),
  
  // Sales metrics
  totalOrders: integer("total_orders").default(0),
  totalRevenue: decimal("total_revenue", { precision: 10, scale: 2 }).default("0.00"),
  conversionRate: decimal("conversion_rate", { precision: 5, scale: 2 }).default("0.00"),
  
  // Timing
  scheduledAt: timestamp("scheduled_at"),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  duration: integer("duration"), // in seconds
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Stream Products - products featured in streams
export const streamProducts = pgTable("stream_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  streamId: varchar("stream_id").references(() => liveStreams.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  
  // Display order
  position: integer("position").notNull().default(0),
  
  // Special pricing
  streamPrice: decimal("stream_price", { precision: 10, scale: 2 }),
  streamDiscount: decimal("stream_discount", { precision: 5, scale: 2 }),
  
  // Performance metrics
  viewCount: integer("view_count").default(0),
  clickCount: integer("click_count").default(0),
  orderCount: integer("order_count").default(0),
  revenue: decimal("revenue", { precision: 10, scale: 2 }).default("0.00"),
  
  // Timing
  featuredAt: timestamp("featured_at"),
  featuredDuration: integer("featured_duration"), // in seconds
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Social Comments - from live streams
export const socialComments = pgTable("social_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  streamId: varchar("stream_id").references(() => liveStreams.id),
  liveStreamId: varchar("live_stream_id").references(() => liveStreams.id), // Legacy compatibility
  customerId: varchar("customer_id").references(() => customers.id),
  postId: text("post_id"), // Facebook post ID
  
  // Comment data
  platform: text("platform").notNull(), // facebook, instagram, tiktok
  platformCommentId: text("platform_comment_id").unique(),
  message: text("message").notNull(),
  authorName: text("author_name").notNull(),
  authorId: text("author_id"),
  authorImageUrl: text("author_image_url"),
  
  // Engagement
  isQuestion: boolean("is_question").default(false),
  isOrder: boolean("is_order").default(false),
  isConverted: boolean("is_converted").default(false), // For database-storage.ts compatibility
  sentiment: text("sentiment"), // positive, negative, neutral
  
  // Response
  responseMessage: text("response_message"),
  respondedAt: timestamp("responded_at"),
  respondedBy: varchar("responded_by"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Orders table
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id),
  streamId: varchar("stream_id").references(() => liveStreams.id),
  productId: varchar("product_id").references(() => products.id), // For quick single-product orders
  
  // Order details
  orderNumber: text("order_number").unique(),
  status: text("status").notNull().default("pending"), // pending, processing, shipped, delivered, cancelled
  
  // Amounts
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  shipping: decimal("shipping", { precision: 10, scale: 2 }).default("0.00"),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0.00"),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0.00"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  
  // Payment
  paymentMethod: text("payment_method"), // cod, card, bank_transfer
  paymentStatus: text("payment_status").default("pending"), // pending, paid, failed, refunded
  
  // Delivery
  deliveryMethod: text("delivery_method"), // courier, pickup, post
  deliveryAddress: text("delivery_address"),
  deliveryCity: text("delivery_city"),
  deliveryPostalCode: text("delivery_postal_code"),
  deliveryCountry: text("delivery_country").default("SK"),
  
  // Tracking
  trackingNumber: text("tracking_number"),
  trackingUrl: text("tracking_url"),
  
  // Notes
  customerNote: text("customer_note"),
  internalNote: text("internal_note"),
  
  // Dates
  shippedAt: timestamp("shipped_at"),
  deliveredAt: timestamp("delivered_at"),
  cancelledAt: timestamp("cancelled_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Order Items
export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  orderId: varchar("order_id").references(() => orders.id).notNull(),
  productId: varchar("product_id").references(() => products.id),
  combinationId: varchar("combination_id").references(() => productCombinations.id),
  
  // Product details (stored for history)
  productName: text("product_name").notNull(),
  productReference: text("product_reference"),
  attributes: text("attributes"), // "Farba: Červená, Veľkosť: XL"
  
  // Pricing
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull(),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0.00"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  
  // Status
  status: text("status").default("pending"), // pending, prepared, shipped, delivered, returned
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Messages table - customer communications  
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id).notNull(),
  streamId: varchar("stream_id").references(() => liveStreams.id),
  orderId: varchar("order_id").references(() => orders.id),
  
  // Message details
  direction: text("direction").notNull(), // inbound, outbound
  channel: text("channel").notNull(), // facebook, instagram, email, sms
  content: text("content").notNull(),
  messageId: text("message_id"), // Platform message ID for compatibility
  isFromCustomer: boolean("is_from_customer").default(false), // Message direction flag
  conversationId: text("conversation_id"), // Facebook conversation ID for compatibility
  
  // Status
  status: text("status").default("sent"), // draft, sent, delivered, read, failed
  isRead: boolean("is_read").default(false), // For database-storage.ts compatibility
  isAutoReply: boolean("is_auto_reply").default(false),
  
  // Metadata from platforms
  platformMessageId: text("platform_message_id").unique(),
  platformThreadId: text("platform_thread_id"),
  attachments: jsonb("attachments"), // URLs of images, videos, etc
  
  // Sentiment and tags
  sentiment: text("sentiment"), // positive, negative, neutral, question, complaint
  tags: text("tags").array().default([]), // order_inquiry, complaint, praise
  
  // Response tracking
  respondedAt: timestamp("responded_at"),
  respondedBy: varchar("responded_by"),
  responseTime: integer("response_time"), // in seconds
  
  createdAt: timestamp("created_at").defaultNow(),
});

// --- NEW: PHP COMPATIBLE TABLES ---
// These tables provide backward compatibility with PHP system

// Messages_in - compatible with existing PHP webhook system
export const messagesIn = pgTable("messages_in", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sender: text("sender").notNull(),
  recipient: text("recipient").notNull(),
  timestamp: text("timestamp").notNull(),
  text: text("text"),
  messageId: text("message_id"),
  attachments: jsonb("attachments"),
  isEcho: boolean("is_echo").default(false),
  quickReply: jsonb("quick_reply"),
  replyTo: jsonb("reply_to"),
  referral: jsonb("referral"),
  createdAt: timestamp("created_at").defaultNow(),
});

// People - stores information about Facebook/IG users
export const people = pgTable("people", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fbId: text("fb_id").unique().notNull(), // Facebook/Instagram ID
  name: text("name"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profilePic: text("profile_pic"),
  locale: text("locale"),
  timezone: integer("timezone"),
  gender: text("gender"),
  isPaymentEnabled: boolean("is_payment_enabled").default(false),
  lastActiveAt: timestamp("last_active_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Feed_comments - comments from FB/IG posts
export const feedComments = pgTable("feed_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: text("post_id").notNull(), 
  commentId: text("comment_id").unique().notNull(),
  parentId: text("parent_id"), // for replies to comments
  fromId: text("from_id").notNull(), // user who commented
  fromName: text("from_name"),
  message: text("message").notNull(),
  createdTime: timestamp("created_time").notNull(),
  likeCount: integer("like_count").default(0),
  isHidden: boolean("is_hidden").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Feed_reactions - reactions to posts/comments
export const feedReactions = pgTable("feed_reactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: text("post_id"),
  commentId: text("comment_id"),
  fromId: text("from_id").notNull(),
  fromName: text("from_name"),
  type: text("type").notNull(), // like, love, wow, haha, sad, angry, care
  createdTime: timestamp("created_time").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Feed_posts - FB/IG posts
export const feedPosts = pgTable("feed_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: text("post_id").unique().notNull(),
  pageId: text("page_id").notNull(),
  message: text("message"),
  createdTime: timestamp("created_time").notNull(),
  updatedTime: timestamp("updated_time"),
  permalink: text("permalink"),
  postType: text("post_type"), // photo, video, link, status
  isLive: boolean("is_live").default(false),
  attachments: jsonb("attachments"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook webhook events - logs all webhook events
export const facebookWebhookEvents = pgTable("facebook_webhook_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventType: text("event_type").notNull(), // messages, messaging_postbacks, feed, etc
  senderId: text("sender_id"),
  recipientId: text("recipient_id"),
  timestamp: timestamp("timestamp"),
  payload: jsonb("payload").notNull(), // raw webhook data
  processed: boolean("processed").default(false),
  processedAt: timestamp("processed_at"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook interactions tracking 
export const facebookInteractions = pgTable("facebook_interactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  customerId: varchar("customer_id").references(() => customers.id),
  
  platform: text("platform").notNull(), // facebook, instagram
  interactionType: text("interaction_type").notNull(), // comment, message, reaction
  
  // Content
  content: text("content"),
  sentiment: text("sentiment"), // positive, negative, neutral
  
  // IDs for deduplication
  platformUserId: text("platform_user_id"),
  platformContentId: text("platform_content_id"),
  platformParentId: text("platform_parent_id"),
  
  // Metadata  
  metadata: jsonb("metadata"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Carts - shopping carts during live streams
export const carts = pgTable("carts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id),
  sessionId: text("session_id"),
  
  // Status
  status: text("status").notNull().default("active"), // active, abandoned, converted
  
  // Totals
  itemCount: integer("item_count").notNull().default(0),
  total: decimal("total", { precision: 10, scale: 2 }).notNull().default("0.00"),
  
  // Conversion
  convertedToOrderId: varchar("converted_to_order_id").references(() => orders.id),
  abandonedAt: timestamp("abandoned_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Cart items
export const cartItems = pgTable("cart_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cartId: varchar("cart_id").references(() => carts.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  combinationId: varchar("combination_id").references(() => productCombinations.id),
  
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  
  // Live stream context
  addedFromStreamId: varchar("added_from_stream_id").references(() => liveStreams.id),
  
  dateAdd: timestamp("date_add").defaultNow(),
});

// 🎯 EMOJI REAKCIE - Tabuľka pre emoji reakcie
export const reactions = pgTable("reactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Typ reakcie a cieľová entita
  targetType: text("target_type").notNull(), // "product", "message", "order", "stream"
  targetId: varchar("target_id").notNull(), // ID cieľovej entity
  
  // Kto reagoval
  userId: varchar("user_id").references(() => users.id),
  customerId: varchar("customer_id").references(() => customers.id),
  sessionId: text("session_id"), // Pre anonymné reakcie
  
  // Emoji reakcia
  emoji: text("emoji").notNull(), // "❤️", "👍", "😍", "🔥", "⭐"
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
});

// Quick Response Templates - šablóny odpovedí
export const quickResponseTemplates = pgTable("quick_response_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Template info
  name: text("name").notNull(),
  category: text("category").notNull(), // greeting, order_status, faq, promo
  content: text("content").notNull(),
  
  // Usage stats
  useCount: integer("use_count").default(0),
  lastUsedAt: timestamp("last_used_at"),
  
  // Status
  active: boolean("active").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Facebook Pages - tracking pages we manage
export const facebookPages = pgTable("facebook_pages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  pageId: text("page_id").unique().notNull(),
  pageName: text("page_name").notNull(),
  pageAccessToken: text("page_access_token"),
  pageCategory: text("page_category"),
  
  // Permissions
  permissions: text("permissions").array().default([]),
  
  // Status
  active: boolean("active").default(true),
  webhookEnabled: boolean("webhook_enabled").default(false), // For database-storage.ts compatibility
  lastSyncedAt: timestamp("last_synced_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Facebook Messenger Events - detailed tracking
export const facebookMessengerEvents = pgTable("facebook_messenger_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  pageId: text("page_id").notNull(),
  
  eventType: text("event_type").notNull(), // message, postback, referral, read, delivery
  senderId: text("sender_id").notNull(),
  recipientId: text("recipient_id").notNull(),
  
  // Message content
  messageId: text("message_id"),
  messageText: text("message_text"),
  attachments: jsonb("attachments"),
  quickReply: jsonb("quick_reply"),
  
  // Postback data
  postbackPayload: text("postback_payload"),
  referralData: jsonb("referral_data"),
  
  // Status
  isProcessed: boolean("is_processed").default(false),
  processedAt: timestamp("processed_at"),
  
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook Posts - storing post data
export const facebookPosts = pgTable("facebook_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  postId: text("post_id").unique().notNull(),
  pageId: text("page_id").notNull(),
  message: text("message"),
  permalink: text("permalink"),
  postType: text("post_type"), // photo, video, link, status
  
  createdTime: timestamp("created_time").notNull(),
  updatedTime: timestamp("updated_time"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Facebook Page Settings - per tenant page settings
export const facebookPageSettings = pgTable("facebook_page_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  pageId: text("page_id").notNull(),
  pageName: text("page_name"),
  pageAccessToken: text("page_access_token"),
  
  webhookEnabled: boolean("webhook_enabled").default(true),
  autoReplyEnabled: boolean("auto_reply_enabled").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Facebook API Settings - global settings (super admin only)
export const facebookApiSettings = pgTable("facebook_api_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  appId: text("app_id"),
  appSecret: text("app_secret"),
  accessToken: text("access_token"),
  appsecretProof: text("appsecret_proof"),
  
  webhookVerifyToken: text("webhook_verify_token"),
  webhookUrl: text("webhook_url"),
  
  isActive: boolean("is_active").default(false),
  enableSecureMode: boolean("enable_secure_mode").default(false),
  instagramMessagingEnabled: boolean("instagram_messaging_enabled").default(false),
  
  dailyRequestLimit: integer("daily_request_limit").default(200000),
  currentDayRequests: integer("current_day_requests").default(0),
  lastResetDate: timestamp("last_reset_date"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Facebook Live Events  - live stream specific events
export const facebookLiveEvents = pgTable("facebook_live_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  streamId: varchar("stream_id").references(() => liveStreams.id),
  
  eventType: text("event_type").notNull(), // live_started, live_ended, viewer_joined, comment, reaction
  pageId: text("page_id").notNull(),
  videoId: text("video_id"),
  
  // Event data
  viewerCount: integer("viewer_count"),
  commentText: text("comment_text"),
  reactionType: text("reaction_type"),
  userId: text("user_id"),
  userName: text("user_name"),
  
  // Metadata
  metadata: jsonb("metadata"),
  
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// SCHEMAS AND TYPES

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// AI Chat System Tables
export const chatConversations = pgTable("chat_conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  title: text("title").notNull(),
  systemPrompt: text("system_prompt"),
  isArchived: boolean("is_archived").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => chatConversations.id),
  role: text("role").notNull(), // 'user', 'assistant', 'system'
  content: text("content").notNull(),
  metadata: jsonb("metadata"), // For storing additional data like function calls, file attachments, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatFiles = pgTable("chat_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => chatConversations.id),
  messageId: varchar("message_id").references(() => chatMessages.id),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  filePath: text("file_path").notNull(),
  fileSize: integer("file_size"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

// Types for AI Chat System
export type ChatConversation = typeof chatConversations.$inferSelect;
export type InsertChatConversation = typeof chatConversations.$inferInsert;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = typeof chatMessages.$inferInsert;
export type ChatFile = typeof chatFiles.$inferSelect;
export type InsertChatFile = typeof chatFiles.$inferInsert;

// =============================================================================
// TAX/DPH SYSTEM - KOMPLEXNÝ SYSTÉM PODĽA PRESTASHOP
// =============================================================================

// Tax Zones (EU, non-EU, domestic, etc.)
export const taxZones = pgTable("tax_zones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // "Európska únia", "Slovenská republika", "Tretie krajiny"
  code: text("code").notNull().unique(), // "EU", "SK", "ROW"
  enabled: boolean("enabled").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Countries with tax info
export const countries = pgTable("countries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // "Slovenská republika"
  isoCode: text("iso_code").unique().notNull(), // "SK"
  isoCode3: text("iso_code_3").unique().notNull(), // "SVK"
  numericCode: integer("numeric_code"), // 703
  
  // Tax zone assignment  
  taxZoneId: varchar("tax_zone_id").references(() => taxZones.id),
  
  // Default tax behavior
  defaultTaxRuleGroupId: varchar("default_tax_rule_group_id"),
  
  // Display
  flag: text("flag_emoji"), // 🇸🇰
  phonePrefix: text("phone_prefix"), // +421
  currency: text("currency_code").default("EUR"), // EUR, USD, CZK...
  
  enabled: boolean("enabled").default(true),
  displayInFrontend: boolean("display_in_frontend").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tax Rates (20%, 10%, 5%, 0%) - PRESTASHOP COMPATIBLE
export const taxRates = pgTable("tax_rates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // "DPH štandardná sadzba SK", "VAT standard rate DE"
  rate: decimal("rate", { precision: 5, scale: 4 }).notNull(), // 0.2000 = 20%
  
  // Country assignment
  countryId: varchar("country_id").references(() => countries.id).notNull(),
  
  // Type of tax rate
  rateType: text("rate_type").notNull(), // "standard", "reduced", "super_reduced", "zero", "exempt"
  
  // Validity period
  validFrom: timestamp("valid_from").defaultNow(),
  validTo: timestamp("valid_to"), // null = indefinite
  
  enabled: boolean("enabled").default(true),
  
  // PrestaShop compatible soft delete
  deleted: boolean("deleted").notNull().default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tax Rule Groups (collections of tax rules) - PRESTASHOP COMPATIBLE
export const taxRuleGroups = pgTable("tax_rule_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id), // Multi-tenant support
  
  name: text("name").notNull(), // "EU VAT Rules", "SK DPH Rules", "Food Products Tax"
  description: text("description"),
  
  // Default behavior
  enabled: boolean("enabled").default(true),
  isDefault: boolean("is_default").default(false),
  
  // PrestaShop compatible soft delete
  deleted: boolean("deleted").notNull().default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tax Rules (specific rules for country/state/zip) - PRESTASHOP COMPATIBLE
export const taxRules = pgTable("tax_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taxRuleGroupId: varchar("tax_rule_group_id").references(() => taxRuleGroups.id).notNull(),
  
  // Geographic scope
  countryId: varchar("country_id").references(() => countries.id).notNull(),
  stateCode: text("state_code"), // For US states, German Länder, etc.
  zipCodeRange: text("zip_code_range"), // "10000-19999", "90210", etc.
  
  // Tax rate to apply
  taxRateId: varchar("tax_rate_id").references(() => taxRates.id).notNull(),
  
  // Priority (higher number = higher priority)
  priority: integer("priority").default(0),
  
  // Product category exceptions
  productCategoryExceptions: text("product_category_exceptions").array().default([]),
  
  enabled: boolean("enabled").default(true),
  
  // PrestaShop compatible soft delete
  deleted: boolean("deleted").notNull().default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tax Categories for products - PRESTASHOP COMPATIBLE
export const taxCategories = pgTable("tax_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  
  name: text("name").notNull(), // "Books", "Food", "Electronics", "Services"
  description: text("description"),
  
  // Default tax rule group for this category
  defaultTaxRuleGroupId: varchar("default_tax_rule_group_id").references(() => taxRuleGroups.id),
  
  enabled: boolean("enabled").default(true),
  
  // PrestaShop compatible soft delete
  deleted: boolean("deleted").notNull().default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Store tax configuration per tenant
export const tenantTaxSettings = pgTable("tenant_tax_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).unique().notNull(),
  
  // Default country for tax calculation
  defaultCountryId: varchar("default_country_id").references(() => countries.id).notNull(),
  
  // Tax display preferences  
  priceDisplayMethod: text("price_display_method").default("with_tax"), // "with_tax", "without_tax", "both"
  taxDisplayMethod: text("tax_display_method").default("excluding"), // "including", "excluding", "both"
  
  // Rounding
  roundType: text("round_type").default("line"), // "line", "total"
  roundMode: text("round_mode").default("round_half_up"), // "round_half_up", "round_half_down", "round_up", "round_down"
  
  // B2B/B2C
  enableB2BMode: boolean("enable_b2b_mode").default(false),
  
  // EU specifics
  enableEuVatNumber: boolean("enable_eu_vat_number").default(false),
  euVatNumber: text("eu_vat_number"), // Company VAT number
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Product tax assignment
export const productTaxes = pgTable("product_taxes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").references(() => products.id).notNull(),
  taxCategoryId: varchar("tax_category_id").references(() => taxCategories.id),
  taxRuleGroupId: varchar("tax_rule_group_id").references(() => taxRuleGroups.id),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Type exports for tax system
export type TaxZone = typeof taxZones.$inferSelect;
export type Country = typeof countries.$inferSelect;
export type TaxRate = typeof taxRates.$inferSelect;
export type TaxRuleGroup = typeof taxRuleGroups.$inferSelect;
export type TaxRule = typeof taxRules.$inferSelect;
export type TaxCategory = typeof taxCategories.$inferSelect;
export type TenantTaxSettings = typeof tenantTaxSettings.$inferSelect;
export type ProductTax = typeof productTaxes.$inferSelect;

export type InsertTaxZone = typeof taxZones.$inferInsert;
export type InsertCountry = typeof countries.$inferInsert;
export type InsertTaxRate = typeof taxRates.$inferInsert;
export type InsertTaxRuleGroup = typeof taxRuleGroups.$inferInsert;
export type InsertTaxRule = typeof taxRules.$inferInsert;
export type InsertTaxCategory = typeof taxCategories.$inferInsert;
export type InsertTenantTaxSettings = typeof tenantTaxSettings.$inferInsert;
export type InsertProductTax = typeof productTaxes.$inferInsert;

// Insert schemas
export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, dateAdd: true, dateUpd: true });
export const insertProductCategorySchema = createInsertSchema(productCategories).omit({ id: true, dateAdd: true, dateUpd: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLiveStreamSchema = createInsertSchema(liveStreams).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });
export const insertSocialCommentSchema = createInsertSchema(socialComments).omit({ id: true, createdAt: true });
export const insertStreamProductSchema = createInsertSchema(streamProducts).omit({ id: true, createdAt: true });
export const insertFacebookWebhookEventSchema = createInsertSchema(facebookWebhookEvents).omit({ id: true, createdAt: true });
export const insertFacebookInteractionSchema = createInsertSchema(facebookInteractions).omit({ id: true, createdAt: true });
export const insertFacebookPageSchema = createInsertSchema(facebookPages).omit({ id: true, createdAt: true, updatedAt: true });
export const insertFacebookPostSchema = createInsertSchema(facebookPosts).omit({ id: true, createdAt: true });
export const insertFacebookPageSettingsSchema = createInsertSchema(facebookPageSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertFacebookApiSettingsSchema = createInsertSchema(facebookApiSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertReactionSchema = createInsertSchema(reactions).omit({ id: true, createdAt: true });
export const insertQuickResponseTemplateSchema = createInsertSchema(quickResponseTemplates).omit({ id: true, createdAt: true, updatedAt: true });

// Basic types
export type Tenant = typeof tenants.$inferSelect;
export type InsertTenant = z.infer<typeof insertTenantSchema>;

// Missing critical types for database-storage.ts compatibility
export type InsertUser = typeof users.$inferInsert;
export type OrderWithDetails = Order & {
  customer?: Customer;
  product?: Product;
};
export type CommentWithDetails = SocialComment & {
  customer?: Customer;
  liveStream?: LiveStream;
  post?: FacebookPost;
  replies?: CommentWithDetails[];
};

// Missing Facebook types for database-storage.ts
export type FacebookPost = typeof facebookPosts.$inferSelect;
export type InsertFacebookPost = typeof facebookPosts.$inferInsert;
export type FacebookPageSettings = typeof facebookPageSettings.$inferSelect;
export type InsertFacebookPageSettings = typeof facebookPageSettings.$inferInsert;
export type FacebookApiSettings = typeof facebookApiSettings.$inferSelect;
export type InsertFacebookApiSettings = typeof facebookApiSettings.$inferInsert;

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export type ProductCategory = typeof productCategories.$inferSelect;
export type InsertProductCategory = z.infer<typeof insertProductCategorySchema>;

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type LiveStream = typeof liveStreams.$inferSelect;
export type InsertLiveStream = z.infer<typeof insertLiveStreamSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type SocialComment = typeof socialComments.$inferSelect;
export type InsertSocialComment = z.infer<typeof insertSocialCommentSchema>;

export type StreamProduct = typeof streamProducts.$inferSelect;
export type InsertStreamProduct = z.infer<typeof insertStreamProductSchema>;

export type FacebookPage = typeof facebookPages.$inferSelect;
export type InsertFacebookPage = z.infer<typeof insertFacebookPageSchema>;

// Duplicate Facebook types removed - defined above at line 1077-1082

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

// Facebook event schemas
export const insertFacebookMessengerEventSchema = createInsertSchema(facebookMessengerEvents).omit({ id: true, createdAt: true });
export const insertFacebookLiveEventSchema = createInsertSchema(facebookLiveEvents).omit({ id: true, createdAt: true });

export type FacebookWebhookEvent = typeof facebookWebhookEvents.$inferSelect;
export type InsertFacebookWebhookEvent = typeof facebookWebhookEvents.$inferInsert;

export type FacebookInteraction = typeof facebookInteractions.$inferSelect;
export type InsertFacebookInteraction = typeof facebookInteractions.$inferInsert;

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
  value: text("value").notNull(), // "Červená", "XL", "Bavlna"
  colorCode: varchar("color_code", { length: 7 }), // "#FF0000" pre farby
  sortOrder: integer("sort_order").default(0),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const productVariants = pgTable("product_variants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  sku: varchar("sku", { length: 100 }).notNull().unique(),
  
  // Price & Stock
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  compareAtPrice: decimal("compare_at_price", { precision: 10, scale: 2 }),
  stock: integer("stock").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").default(5),
  
  // Physical properties
  weight: decimal("weight", { precision: 10, scale: 3 }),
  barcode: varchar("barcode", { length: 50 }),
  
  // Images
  imageUrl: text("image_url"),
  
  // Status
  isActive: boolean("is_active").notNull().default(true),
  isDefault: boolean("is_default").notNull().default(false),
  
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const productVariantAttributes = pgTable("product_variant_attributes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  variantId: varchar("variant_id").notNull().references(() => productVariants.id),
  attributeId: varchar("attribute_id").notNull().references(() => productAttributes.id),
  attributeValueId: varchar("attribute_value_id").notNull().references(() => productAttributeValues.id),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for variants
export const insertProductAttributeSchema = createInsertSchema(productAttributes).omit({ id: true, createdAt: true });
export const insertProductAttributeValueSchema = createInsertSchema(productAttributeValues).omit({ id: true, createdAt: true });
export const insertProductVariantSchema = createInsertSchema(productVariants).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProductVariantAttributeSchema = createInsertSchema(productVariantAttributes).omit({ id: true, createdAt: true });

// Types for variants
export type ProductAttribute = typeof productAttributes.$inferSelect;
export type InsertProductAttribute = z.infer<typeof insertProductAttributeSchema>;

export type ProductAttributeValue = typeof productAttributeValues.$inferSelect;
export type InsertProductAttributeValue = z.infer<typeof insertProductAttributeValueSchema>;

export type ProductVariant = typeof productVariants.$inferSelect;
export type InsertProductVariant = z.infer<typeof insertProductVariantSchema>;

export type ProductVariantAttribute = typeof productVariantAttributes.$inferSelect;
export type InsertProductVariantAttribute = z.infer<typeof insertProductVariantAttributeSchema>;

// Gamification types
export type Achievement = typeof achievements.$inferSelect;
export type InsertAchievement = typeof achievements.$inferInsert;

export type UserAchievement = typeof userAchievements.$inferSelect;
export type InsertUserAchievement = typeof userAchievements.$inferInsert;

export type UserGamificationProfile = typeof userGamificationProfiles.$inferSelect;
export type InsertUserGamificationProfile = typeof userGamificationProfiles.$inferInsert;

export type DiscoveryActivity = typeof discoveryActivities.$inferSelect;
export type InsertDiscoveryActivity = typeof discoveryActivities.$inferInsert;

export type DailyChallenge = typeof dailyChallenges.$inferSelect;
export type InsertDailyChallenge = typeof dailyChallenges.$inferInsert;

export type UserDailyChallenge = typeof userDailyChallenges.$inferSelect;
export type InsertUserDailyChallenge = typeof userDailyChallenges.$inferInsert;

export type LeaderboardEntry = typeof leaderboard.$inferSelect;
export type InsertLeaderboardEntry = typeof leaderboard.$inferInsert;