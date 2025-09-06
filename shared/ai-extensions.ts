import { pgTable, varchar, text, timestamp, boolean, integer, decimal } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants, customers, products, users } from "./schema";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// 🤖 AI CHAT SUPPORT SYSTEM
export const aiChatTemplates = pgTable("ai_chat_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Template details
  name: text("name").notNull(),
  keywords: text("keywords").array().notNull(), // Trigger words ["cena", "doručenie", "platba"]
  response: text("response").notNull(),
  isActive: boolean("is_active").default(true),
  
  // AI Configuration
  aiModel: text("ai_model").default("gpt-3.5"), // gpt-3.5, gpt-4, claude
  temperature: decimal("temperature", { precision: 3, scale: 2 }).default("0.7"),
  maxTokens: integer("max_tokens").default(150),
  
  // Analytics
  usageCount: integer("usage_count").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const aiChatSessions = pgTable("ai_chat_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id).notNull(),
  
  // Session details
  status: text("status").notNull().default("active"), // active, resolved, escalated
  confidence: decimal("confidence", { precision: 5, scale: 4 }), // AI confidence 0-1
  language: text("language").default("sk"),
  
  // Analytics
  messageCount: integer("message_count").default(0),
  avgResponseTime: integer("avg_response_time"), // milliseconds
  satisfactionRating: integer("satisfaction_rating"), // 1-5 stars
  
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

// 📦 SMART INVENTORY MANAGEMENT  
export const inventoryAlerts = pgTable("inventory_alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  
  // Alert configuration
  alertType: text("alert_type").notNull(), // low_stock, out_of_stock, reorder_point
  threshold: integer("threshold").notNull(),
  currentStock: integer("current_stock").notNull(),
  
  // Status
  status: text("status").default("active"), // active, acknowledged, resolved
  priority: text("priority").default("medium"), // low, medium, high, critical
  
  // Actions taken
  actionTaken: text("action_taken"), // reorder_sent, supplier_contacted, etc.
  acknowledgedBy: varchar("acknowledged_by").references(() => users.id),
  acknowledgedAt: timestamp("acknowledged_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

// 🎯 CUSTOMER LOYALTY PROGRAM
export const loyaltyProgram = pgTable("loyalty_program", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Program configuration
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  
  // Points system
  pointsPerEuro: decimal("points_per_euro", { precision: 5, scale: 2 }).default("1.00"),
  minimumPointsRedemption: integer("minimum_points_redemption").default(100),
  pointExpirationDays: integer("point_expiration_days").default(365),
  
  // Bonus multipliers
  birthdayMultiplier: decimal("birthday_multiplier", { precision: 3, scale: 2 }).default("2.00"),
  referralBonus: integer("referral_bonus").default(50),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const customerLoyaltyPoints = pgTable("customer_loyalty_points", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id).notNull(),
  
  // Points balance
  totalPointsEarned: integer("total_points_earned").default(0),
  currentPoints: integer("current_points").default(0),
  pointsRedeemed: integer("points_redeemed").default(0),
  
  // Tier system
  tierLevel: text("tier_level").default("bronze"), // bronze, silver, gold, platinum
  tierMultiplier: decimal("tier_multiplier", { precision: 3, scale: 2 }).default("1.00"),
  nextTierPoints: integer("next_tier_points"),
  
  lastActivityDate: timestamp("last_activity_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 🔔 REAL-TIME NOTIFICATIONS SYSTEM
export const notificationTemplates = pgTable("notification_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Template details
  name: text("name").notNull(),
  type: text("type").notNull(), // email, sms, push, in_app
  subject: text("subject"),
  content: text("content").notNull(),
  
  // Triggers
  triggerEvent: text("trigger_event").notNull(), // new_order, low_stock, payment_failed, etc.
  isActive: boolean("is_active").default(true),
  
  // Personalization
  variables: text("variables").array(), // ["{customerName}", "{productName}", "{orderTotal}"]
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id),
  customerId: varchar("customer_id").references(() => customers.id),
  
  // Notification details
  type: text("type").notNull(), // email, sms, push, in_app
  title: text("title").notNull(),
  content: text("content").notNull(),
  priority: text("priority").default("medium"), // low, medium, high, urgent
  
  // Delivery
  status: text("status").default("pending"), // pending, sent, delivered, failed, read
  sentAt: timestamp("sent_at"),
  readAt: timestamp("read_at"),
  failureReason: text("failure_reason"),
  
  // Metadata
  relatedEntity: text("related_entity"), // order, product, customer
  relatedEntityId: varchar("related_entity_id"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// 📊 ADVANCED ANALYTICS TABLES
export const analyticsEvents = pgTable("analytics_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Event details
  eventType: text("event_type").notNull(), // page_view, product_click, add_to_cart, purchase
  entityType: text("entity_type"), // product, customer, order
  entityId: varchar("entity_id"),
  
  // Context
  sessionId: varchar("session_id"),
  userId: varchar("user_id").references(() => users.id),
  customerId: varchar("customer_id").references(() => customers.id),
  
  // Metadata
  properties: text("properties"), // JSON string
  source: text("source"), // web, mobile, api
  userAgent: text("user_agent"),
  ipAddress: text("ip_address"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const performanceMetrics = pgTable("performance_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  
  // Metrics
  metricName: text("metric_name").notNull(), // revenue, conversion_rate, avg_order_value
  value: decimal("value", { precision: 10, scale: 4 }).notNull(),
  unit: text("unit"), // eur, percentage, count
  
  // Time period
  periodType: text("period_type").notNull(), // hour, day, week, month
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  
  // Segmentation
  segment: text("segment"), // all, new_customers, returning_customers
  productCategory: text("product_category"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Export schemas
export const insertAiChatTemplateSchema = createInsertSchema(aiChatTemplates).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAiChatSessionSchema = createInsertSchema(aiChatSessions).omit({ id: true, createdAt: true });
export const insertInventoryAlertSchema = createInsertSchema(inventoryAlerts).omit({ id: true, createdAt: true });
export const insertLoyaltyProgramSchema = createInsertSchema(loyaltyProgram).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCustomerLoyaltyPointsSchema = createInsertSchema(customerLoyaltyPoints).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNotificationTemplateSchema = createInsertSchema(notificationTemplates).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });
export const insertAnalyticsEventSchema = createInsertSchema(analyticsEvents).omit({ id: true, createdAt: true });
export const insertPerformanceMetricSchema = createInsertSchema(performanceMetrics).omit({ id: true, createdAt: true });

// Export types
export type AiChatTemplate = typeof aiChatTemplates.$inferSelect;
export type InsertAiChatTemplate = z.infer<typeof insertAiChatTemplateSchema>;

export type AiChatSession = typeof aiChatSessions.$inferSelect;
export type InsertAiChatSession = z.infer<typeof insertAiChatSessionSchema>;

export type InventoryAlert = typeof inventoryAlerts.$inferSelect;
export type InsertInventoryAlert = z.infer<typeof insertInventoryAlertSchema>;

export type LoyaltyProgram = typeof loyaltyProgram.$inferSelect;
export type InsertLoyaltyProgram = z.infer<typeof insertLoyaltyProgramSchema>;

export type CustomerLoyaltyPoints = typeof customerLoyaltyPoints.$inferSelect;
export type InsertCustomerLoyaltyPoints = z.infer<typeof insertCustomerLoyaltyPointsSchema>;

export type NotificationTemplate = typeof notificationTemplates.$inferSelect;
export type InsertNotificationTemplate = z.infer<typeof insertNotificationTemplateSchema>;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsEvent = z.infer<typeof insertAnalyticsEventSchema>;

export type PerformanceMetric = typeof performanceMetrics.$inferSelect;
export type InsertPerformanceMetric = z.infer<typeof insertPerformanceMetricSchema>;