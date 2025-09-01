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

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  stock: integer("stock").notNull().default(0),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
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
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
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
  mid: text("mid").unique(),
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
