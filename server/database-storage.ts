import { 
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Customer, type InsertCustomer, 
  type Order, type InsertOrder, type OrderWithDetails,
  type LiveStream, type InsertLiveStream,
  type SocialComment, type InsertSocialComment, type CommentWithDetails,
  type Message, type InsertMessage,
  type FacebookPost, type InsertFacebookPost,
  type FacebookPageSettings, type InsertFacebookPageSettings,
  users, products, customers, orders, liveStreams, socialComments, messages, facebookPosts, facebookPageSettings
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductByCode(code: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<Product>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;

  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  getCustomerBySocialHandle(handle: string, platform: string): Promise<Customer | undefined>;
  getCustomerByPsid(psid: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<Customer>): Promise<Customer | undefined>;

  // Orders
  getOrders(): Promise<OrderWithDetails[]>;
  getOrder(id: string): Promise<OrderWithDetails | undefined>;
  getOrdersByCustomer(customerId: string): Promise<OrderWithDetails[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<Order>): Promise<Order | undefined>;

  // Live Streams
  getLiveStreams(): Promise<LiveStream[]>;
  getActiveLiveStreams(): Promise<LiveStream[]>;
  getLiveStream(id: string): Promise<LiveStream | undefined>;
  createLiveStream(stream: InsertLiveStream): Promise<LiveStream>;
  updateLiveStream(id: string, stream: Partial<LiveStream>): Promise<LiveStream | undefined>;

  // Social Comments
  getSocialComments(): Promise<CommentWithDetails[]>;
  getUnconvertedComments(): Promise<CommentWithDetails[]>;
  getCommentsByPost(postId: string): Promise<CommentWithDetails[]>;
  createSocialComment(comment: InsertSocialComment): Promise<SocialComment>;
  updateSocialComment(id: string, comment: Partial<SocialComment>): Promise<SocialComment | undefined>;

  // Messages
  getMessages(): Promise<Message[]>;
  getMessagesByCustomer(customerId: string): Promise<Message[]>;
  getUnreadMessages(): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: string): Promise<Message | undefined>;

  // Facebook Posts
  getFacebookPosts(): Promise<FacebookPost[]>;
  getFacebookPost(id: string): Promise<FacebookPost | undefined>;
  getFacebookPostByPostId(postId: string): Promise<FacebookPost | undefined>;
  createFacebookPost(post: InsertFacebookPost): Promise<FacebookPost>;
  updateFacebookPost(id: string, post: Partial<FacebookPost>): Promise<FacebookPost | undefined>;
  deleteFacebookPost(id: string): Promise<boolean>;

  // Facebook Page Settings
  getFacebookPages(): Promise<FacebookPageSettings[]>;
  getFacebookPage(id: string): Promise<FacebookPageSettings | undefined>;
  getFacebookPageByPageId(pageId: string): Promise<FacebookPageSettings | undefined>;
  getActiveFacebookPages(): Promise<FacebookPageSettings[]>;
  createFacebookPage(page: InsertFacebookPageSettings): Promise<FacebookPageSettings>;
  updateFacebookPage(id: string, page: Partial<FacebookPageSettings>): Promise<FacebookPageSettings | undefined>;
  deleteFacebookPage(id: string): Promise<boolean>;

  // Bulk Messaging & Campaigns
  sendBulkMessage(message: string, platforms: string[], targetTags?: string[]): Promise<{ success: boolean; sentCount: number; errors: string[] }>;
  sendMessageToCustomer(customerId: string, message: string, platform: string): Promise<{ success: boolean; error?: string }>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(desc(products.createdAt));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async getProductByCode(code: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.code, code));
    return product;
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(insertProduct).returning();
    return product;
  }

  async updateProduct(id: string, productUpdate: Partial<Product>): Promise<Product | undefined> {
    const [product] = await db
      .update(products)
      .set(productUpdate)
      .where(eq(products.id, id))
      .returning();
    return product;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Customers
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async getCustomerBySocialHandle(handle: string, platform: string): Promise<Customer | undefined> {
    const [customer] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.socialHandle, handle), eq(customers.platform, platform)));
    return customer;
  }

  async getCustomerByPsid(psid: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.psid, psid));
    return customer;
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(insertCustomer).returning();
    return customer;
  }

  async updateCustomer(id: string, customerUpdate: Partial<Customer>): Promise<Customer | undefined> {
    const [customer] = await db
      .update(customers)
      .set(customerUpdate)
      .where(eq(customers.id, id))
      .returning();
    return customer;
  }

  // Orders
  async getOrders(): Promise<OrderWithDetails[]> {
    const result = await db
      .select({
        order: orders,
        customer: customers,
        product: products,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(products, eq(orders.productId, products.id))
      .orderBy(desc(orders.createdAt));

    return result.map(({ order, customer, product }) => ({
      ...order,
      customer: customer || undefined,
      product: product || undefined,
    }));
  }

  async getOrder(id: string): Promise<OrderWithDetails | undefined> {
    const result = await db
      .select({
        order: orders,
        customer: customers,
        product: products,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(products, eq(orders.productId, products.id))
      .where(eq(orders.id, id));

    if (result.length === 0) return undefined;

    const { order, customer, product } = result[0];
    return {
      ...order,
      customer: customer || undefined,
      product: product || undefined,
    };
  }

  async getOrdersByCustomer(customerId: string): Promise<OrderWithDetails[]> {
    const result = await db
      .select({
        order: orders,
        customer: customers,
        product: products,
      })
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(products, eq(orders.productId, products.id))
      .where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.createdAt));

    return result.map(({ order, customer, product }) => ({
      ...order,
      customer: customer || undefined,
      product: product || undefined,
    }));
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const orderNumber = `ORD-${Date.now()}`;
    const [order] = await db
      .insert(orders)
      .values({ ...insertOrder, orderNumber })
      .returning();
    return order;
  }

  async updateOrder(id: string, orderUpdate: Partial<Order>): Promise<Order | undefined> {
    const [order] = await db
      .update(orders)
      .set(orderUpdate)
      .where(eq(orders.id, id))
      .returning();
    return order;
  }

  // Live Streams
  async getLiveStreams(): Promise<LiveStream[]> {
    return await db.select().from(liveStreams).orderBy(desc(liveStreams.createdAt));
  }

  async getActiveLiveStreams(): Promise<LiveStream[]> {
    return await db.select().from(liveStreams).where(eq(liveStreams.isActive, true));
  }

  async getLiveStream(id: string): Promise<LiveStream | undefined> {
    const [stream] = await db.select().from(liveStreams).where(eq(liveStreams.id, id));
    return stream;
  }

  async createLiveStream(insertStream: InsertLiveStream): Promise<LiveStream> {
    const [stream] = await db.insert(liveStreams).values(insertStream).returning();
    return stream;
  }

  async updateLiveStream(id: string, streamUpdate: Partial<LiveStream>): Promise<LiveStream | undefined> {
    const [stream] = await db
      .update(liveStreams)
      .set(streamUpdate)
      .where(eq(liveStreams.id, id))
      .returning();
    return stream;
  }

  // Social Comments
  async getSocialComments(): Promise<CommentWithDetails[]> {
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
      .orderBy(desc(socialComments.createdAt));

    return result.map(({ comment, customer, liveStream, post }) => ({
      ...comment,
      customer: customer || undefined,
      liveStream: liveStream || undefined,
      post: post || undefined,
      replies: [], // TODO: Implement replies
    }));
  }

  async getUnconvertedComments(): Promise<CommentWithDetails[]> {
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
      .where(eq(socialComments.isConverted, false))
      .orderBy(desc(socialComments.createdAt));

    return result.map(({ comment, customer, liveStream, post }) => ({
      ...comment,
      customer: customer || undefined,
      liveStream: liveStream || undefined,
      post: post || undefined,
      replies: [],
    }));
  }

  async getCommentsByPost(postId: string): Promise<CommentWithDetails[]> {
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
      .orderBy(desc(socialComments.createdAt));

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

  async updateSocialComment(id: string, commentUpdate: Partial<SocialComment>): Promise<SocialComment | undefined> {
    const [comment] = await db
      .update(socialComments)
      .set(commentUpdate)
      .where(eq(socialComments.id, id))
      .returning();
    return comment;
  }

  // Messages
  async getMessages(): Promise<Message[]> {
    return await db.select().from(messages).orderBy(desc(messages.createdAt));
  }

  async getMessagesByCustomer(customerId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.customerId, customerId))
      .orderBy(messages.createdAt);
  }

  async getUnreadMessages(): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.isRead, false));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async markMessageAsRead(id: string): Promise<Message | undefined> {
    const [message] = await db
      .update(messages)
      .set({ isRead: true })
      .where(eq(messages.id, id))
      .returning();
    return message;
  }

  // Facebook Posts
  async getFacebookPosts(): Promise<FacebookPost[]> {
    return await db.select().from(facebookPosts).orderBy(desc(facebookPosts.createdAt));
  }

  async getFacebookPost(id: string): Promise<FacebookPost | undefined> {
    const [post] = await db.select().from(facebookPosts).where(eq(facebookPosts.id, id));
    return post;
  }

  async getFacebookPostByPostId(postId: string): Promise<FacebookPost | undefined> {
    const [post] = await db.select().from(facebookPosts).where(eq(facebookPosts.postId, postId));
    return post;
  }

  async createFacebookPost(insertPost: InsertFacebookPost): Promise<FacebookPost> {
    const [post] = await db.insert(facebookPosts).values(insertPost).returning();
    return post;
  }

  async updateFacebookPost(id: string, postUpdate: Partial<FacebookPost>): Promise<FacebookPost | undefined> {
    const [post] = await db
      .update(facebookPosts)
      .set(postUpdate)
      .where(eq(facebookPosts.id, id))
      .returning();
    return post;
  }

  async deleteFacebookPost(id: string): Promise<boolean> {
    const result = await db.delete(facebookPosts).where(eq(facebookPosts.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Facebook Page Settings
  async getFacebookPages(): Promise<FacebookPageSettings[]> {
    return await db.select().from(facebookPageSettings).orderBy(desc(facebookPageSettings.createdAt));
  }

  async getFacebookPage(id: string): Promise<FacebookPageSettings | undefined> {
    const [page] = await db.select().from(facebookPageSettings).where(eq(facebookPageSettings.id, id));
    return page;
  }

  async getFacebookPageByPageId(pageId: string): Promise<FacebookPageSettings | undefined> {
    const [page] = await db.select().from(facebookPageSettings).where(eq(facebookPageSettings.pageId, pageId));
    return page;
  }

  async getActiveFacebookPages(): Promise<FacebookPageSettings[]> {
    return await db.select().from(facebookPageSettings).where(eq(facebookPageSettings.isActive, true));
  }

  async createFacebookPage(insertPage: InsertFacebookPageSettings): Promise<FacebookPageSettings> {
    const [page] = await db.insert(facebookPageSettings).values(insertPage).returning();
    return page;
  }

  async updateFacebookPage(id: string, pageUpdate: Partial<FacebookPageSettings>): Promise<FacebookPageSettings | undefined> {
    const [page] = await db
      .update(facebookPageSettings)
      .set({ ...pageUpdate, updatedAt: new Date() })
      .where(eq(facebookPageSettings.id, id))
      .returning();
    return page;
  }

  async deleteFacebookPage(id: string): Promise<boolean> {
    const result = await db.delete(facebookPageSettings).where(eq(facebookPageSettings.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Bulk Messaging & Campaigns
  async sendBulkMessage(message: string, platforms: string[], targetTags?: string[]): Promise<{ success: boolean; sentCount: number; errors: string[] }> {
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
            eq(customers.isActive, true)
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
            eq(customers.isActive, true)
          )
        );
      }

      // Send messages to each customer on selected platforms
      for (const customer of targetCustomers) {
        for (const platform of platforms) {
          if (customer.platform === platform || platform === 'all') {
            try {
              const result = await this.sendMessageToCustomer(customer.id, message, platform);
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

  async sendMessageToCustomer(customerId: string, message: string, platform: string): Promise<{ success: boolean; error?: string }> {
    try {
      const customer = await this.getCustomer(customerId);
      if (!customer) {
        return { success: false, error: "Customer not found" };
      }

      if (!customer.allowsMessaging) {
        return { success: false, error: "Customer does not allow messaging" };
      }

      // Create a message record
      await this.createMessage({
        customerId: customerId,
        content: message,
        platform: platform,
        isFromCustomer: false
      });

      // Here you would integrate with actual messaging APIs
      // For now, we'll simulate successful sending
      console.log(`Sending message to ${customer.name} on ${platform}: ${message}`);
      
      // Update customer's last contact date
      await this.updateCustomer(customerId, {
        lastContactDate: new Date()
      });

      return { success: true };
    } catch (error) {
      return { success: false, error: `Failed to send message: ${error}` };
    }
  }
}

export const storage = new DatabaseStorage();