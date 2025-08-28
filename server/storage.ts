import { 
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Customer, type InsertCustomer, 
  type Order, type InsertOrder, type OrderWithDetails,
  type LiveStream, type InsertLiveStream,
  type SocialComment, type InsertSocialComment, type CommentWithDetails,
  type Message, type InsertMessage
} from "@shared/schema";
import { randomUUID } from "crypto";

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
  createSocialComment(comment: InsertSocialComment): Promise<SocialComment>;
  updateSocialComment(id: string, comment: Partial<SocialComment>): Promise<SocialComment | undefined>;

  // Messages
  getMessages(): Promise<Message[]>;
  getMessagesByCustomer(customerId: string): Promise<Message[]>;
  getUnreadMessages(): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: string): Promise<Message | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private products: Map<string, Product> = new Map();
  private customers: Map<string, Customer> = new Map();
  private orders: Map<string, Order> = new Map();
  private liveStreams: Map<string, LiveStream> = new Map();
  private socialComments: Map<string, SocialComment> = new Map();
  private messages: Map<string, Message> = new Map();

  constructor() {
    this.seedData();
  }

  private seedData() {
    // Seed some initial products
    const products = [
      {
        id: randomUUID(),
        code: "dress01",
        name: "Summer Floral Dress",
        description: "Elegant floral pattern dress perfect for summer occasions",
        price: "129.00",
        stock: 24,
        imageUrl: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=300",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        code: "shoes02",
        name: "White Canvas Sneakers",
        description: "Classic white sneakers for everyday comfort",
        price: "89.00",
        stock: 3,
        imageUrl: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=300",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        code: "jacket03",
        name: "Denim Jacket",
        description: "Classic denim jacket with modern fit",
        price: "189.00",
        stock: 12,
        imageUrl: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=300",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        code: "bag04",
        name: "Leather Handbag",
        description: "Premium leather handbag for professionals",
        price: "249.00",
        stock: 18,
        imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&h=300",
        createdAt: new Date(),
      },
    ];

    products.forEach(product => this.products.set(product.id, product));

    // Seed some customers
    const customers = [
      {
        id: randomUUID(),
        name: "Emma Wilson",
        email: "emma@example.com",
        phone: null,
        psid: null,
        profilePicUrl: null,
        socialHandle: "@emma_w",
        platform: "facebook",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Mike Chen",
        email: "mike@example.com",
        phone: null,
        psid: null,
        profilePicUrl: null,
        socialHandle: "@mike_chen",
        platform: "instagram",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Sarah Johnson",
        email: "sarah@example.com",
        phone: null,
        psid: null,
        profilePicUrl: null,
        socialHandle: "@sarah_j",
        platform: "facebook",
        createdAt: new Date(),
      },
    ];

    customers.forEach(customer => this.customers.set(customer.id, customer));

    // Seed some live streams
    const liveStreams = [
      {
        id: randomUUID(),
        platform: "facebook",
        title: "Summer Fashion Live",
        isActive: true,
        viewerCount: 147,
        orderCount: 8,
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        platform: "instagram",
        title: "Weekend Styles",
        isActive: true,
        viewerCount: 87,
        orderCount: 4,
        createdAt: new Date(),
      },
    ];

    liveStreams.forEach(stream => this.liveStreams.set(stream.id, stream));
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async getProductByCode(code: string): Promise<Product | undefined> {
    return Array.from(this.products.values()).find(product => product.code === code);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = { 
      ...insertProduct,
      id, 
      description: insertProduct.description ?? null,
      imageUrl: insertProduct.imageUrl ?? null,
      stock: insertProduct.stock ?? 0,
      createdAt: new Date() 
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, productUpdate: Partial<Product>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    
    const updated = { ...product, ...productUpdate };
    this.products.set(id, updated);
    return updated;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  // Customers
  async getCustomers(): Promise<Customer[]> {
    return Array.from(this.customers.values());
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    return this.customers.get(id);
  }

  async getCustomerBySocialHandle(handle: string, platform: string): Promise<Customer | undefined> {
    return Array.from(this.customers.values()).find(
      customer => customer.socialHandle === handle && customer.platform === platform
    );
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const id = randomUUID();
    const customer: Customer = { 
      ...insertCustomer,
      id,
      email: insertCustomer.email ?? null,
      phone: insertCustomer.phone ?? null,
      socialHandle: insertCustomer.socialHandle ?? null,
      platform: insertCustomer.platform ?? null,
      psid: insertCustomer.psid ?? null,
      profilePicUrl: insertCustomer.profilePicUrl ?? null,
      createdAt: new Date() 
    };
    this.customers.set(id, customer);
    return customer;
  }

  async updateCustomer(id: string, customerUpdate: Partial<Customer>): Promise<Customer | undefined> {
    const customer = this.customers.get(id);
    if (!customer) return undefined;
    
    const updated = { ...customer, ...customerUpdate };
    this.customers.set(id, updated);
    return updated;
  }

  // Orders
  async getOrders(): Promise<OrderWithDetails[]> {
    const orders = Array.from(this.orders.values());
    return orders.map(order => ({
      ...order,
      customer: order.customerId ? this.customers.get(order.customerId) : undefined,
      product: order.productId ? this.products.get(order.productId) : undefined,
    }));
  }

  async getOrder(id: string): Promise<OrderWithDetails | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    
    return {
      ...order,
      customer: order.customerId ? this.customers.get(order.customerId) : undefined,
      product: order.productId ? this.products.get(order.productId) : undefined,
    };
  }

  async getOrdersByCustomer(customerId: string): Promise<OrderWithDetails[]> {
    const orders = Array.from(this.orders.values()).filter(order => order.customerId === customerId);
    return orders.map(order => ({
      ...order,
      customer: this.customers.get(customerId),
      product: order.productId ? this.products.get(order.productId) : undefined,
    }));
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const orderNumber = `ORD-${Date.now()}`;
    const order: Order = { 
      ...insertOrder,
      id, 
      orderNumber,
      status: insertOrder.status ?? "pending",
      paymentStatus: insertOrder.paymentStatus ?? "pending",
      quantity: insertOrder.quantity ?? 1,
      customerId: insertOrder.customerId ?? null,
      productId: insertOrder.productId ?? null,
      platform: insertOrder.platform ?? null,
      paymentMethod: insertOrder.paymentMethod ?? null,
      shippingAddress: insertOrder.shippingAddress ?? null,
      trackingNumber: insertOrder.trackingNumber ?? null,
      notes: insertOrder.notes ?? null,
      createdAt: new Date() 
    };
    this.orders.set(id, order);
    return order;
  }

  async updateOrder(id: string, orderUpdate: Partial<Order>): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    
    const updated = { ...order, ...orderUpdate };
    this.orders.set(id, updated);
    return updated;
  }

  // Live Streams
  async getLiveStreams(): Promise<LiveStream[]> {
    return Array.from(this.liveStreams.values());
  }

  async getActiveLiveStreams(): Promise<LiveStream[]> {
    return Array.from(this.liveStreams.values()).filter(stream => stream.isActive);
  }

  async getLiveStream(id: string): Promise<LiveStream | undefined> {
    return this.liveStreams.get(id);
  }

  async createLiveStream(insertStream: InsertLiveStream): Promise<LiveStream> {
    const id = randomUUID();
    const stream: LiveStream = { 
      ...insertStream,
      id,
      isActive: insertStream.isActive ?? false,
      viewerCount: insertStream.viewerCount ?? 0,
      orderCount: insertStream.orderCount ?? 0,
      createdAt: new Date() 
    };
    this.liveStreams.set(id, stream);
    return stream;
  }

  async updateLiveStream(id: string, streamUpdate: Partial<LiveStream>): Promise<LiveStream | undefined> {
    const stream = this.liveStreams.get(id);
    if (!stream) return undefined;
    
    const updated = { ...stream, ...streamUpdate };
    this.liveStreams.set(id, updated);
    return updated;
  }

  // Social Comments
  async getSocialComments(): Promise<CommentWithDetails[]> {
    const comments = Array.from(this.socialComments.values());
    return comments.map(comment => ({
      ...comment,
      customer: comment.customerId ? this.customers.get(comment.customerId) : undefined,
      liveStream: comment.liveStreamId ? this.liveStreams.get(comment.liveStreamId) : undefined,
    }));
  }

  async getUnconvertedComments(): Promise<CommentWithDetails[]> {
    const comments = Array.from(this.socialComments.values()).filter(comment => !comment.isConverted);
    return comments.map(comment => ({
      ...comment,
      customer: comment.customerId ? this.customers.get(comment.customerId) : undefined,
      liveStream: comment.liveStreamId ? this.liveStreams.get(comment.liveStreamId) : undefined,
    }));
  }

  async createSocialComment(insertComment: InsertSocialComment): Promise<SocialComment> {
    const id = randomUUID();
    const comment: SocialComment = { 
      ...insertComment,
      id,
      customerId: insertComment.customerId ?? null,
      liveStreamId: insertComment.liveStreamId ?? null,
      isConverted: insertComment.isConverted ?? false,
      postId: insertComment.postId ?? null,
      commentId: insertComment.commentId ?? null,
      parentCommentId: insertComment.parentCommentId ?? null,
      orderId: insertComment.orderId ?? null,
      createdAt: new Date() 
    };
    this.socialComments.set(id, comment);
    return comment;
  }

  async updateSocialComment(id: string, commentUpdate: Partial<SocialComment>): Promise<SocialComment | undefined> {
    const comment = this.socialComments.get(id);
    if (!comment) return undefined;
    
    const updated = { ...comment, ...commentUpdate };
    this.socialComments.set(id, updated);
    return updated;
  }

  // Messages
  async getMessages(): Promise<Message[]> {
    return Array.from(this.messages.values());
  }

  async getMessagesByCustomer(customerId: string): Promise<Message[]> {
    return Array.from(this.messages.values()).filter(message => message.customerId === customerId);
  }

  async getUnreadMessages(): Promise<Message[]> {
    return Array.from(this.messages.values()).filter(message => !message.isRead);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = { 
      ...insertMessage,
      id,
      customerId: insertMessage.customerId ?? null,
      isFromCustomer: insertMessage.isFromCustomer ?? true,
      messageId: insertMessage.messageId ?? null,
      conversationId: insertMessage.conversationId ?? null,
      isRead: insertMessage.isRead ?? false,
      createdAt: new Date() 
    };
    this.messages.set(id, message);
    return message;
  }

  async markMessageAsRead(id: string): Promise<Message | undefined> {
    const message = this.messages.get(id);
    if (!message) return undefined;
    
    const updated = { ...message, isRead: true };
    this.messages.set(id, updated);
    return updated;
  }
}

// Import DatabaseStorage instead of MemStorage
import { storage as dbStorage } from "./database-storage";
export const storage = dbStorage;
