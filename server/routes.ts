import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertFacebookPageSettingsSchema } from "@shared/schema";
import { 
  insertProductSchema, 
  insertCustomerSchema, 
  insertOrderSchema,
  insertLiveStreamSchema,
  insertSocialCommentSchema,
  insertMessageSchema,
  insertFacebookPostSchema
} from "@shared/schema";
import { facebookAPI } from "./facebook-api";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Products
  app.get("/api/products", async (req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.post("/api/products", async (req, res) => {
    try {
      const productData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(productData);
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid product data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.put("/api/products/:id", async (req, res) => {
    try {
      const updateData = req.body;
      const product = await storage.updateProduct(req.params.id, updateData);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteProduct(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Customers
  app.get("/api/customers", async (req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.get("/api/customers/:id", async (req, res) => {
    try {
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch customer" });
    }
  });

  app.post("/api/customers", async (req, res) => {
    try {
      const customerData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(customerData);
      res.status(201).json(customer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid customer data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create customer" });
    }
  });

  app.put("/api/customers/:id", async (req, res) => {
    try {
      const updateData = req.body;
      const customer = await storage.updateCustomer(req.params.id, updateData);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(500).json({ message: "Failed to update customer" });
    }
  });

  // Individual customer messaging
  app.post("/api/customers/:id/message", async (req, res) => {
    try {
      const { message, platform } = req.body;
      
      if (!message || !platform) {
        return res.status(400).json({ message: "Message and platform are required" });
      }

      const result = await storage.sendMessageToCustomer(req.params.id, message, platform);
      
      if (!result.success) {
        return res.status(400).json({ message: result.error });
      }

      res.json({ message: "Message sent successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Bulk messaging
  app.post("/api/customers/bulk-message", async (req, res) => {
    try {
      const { message, platforms, targetTags } = req.body;
      
      if (!message || !platforms || platforms.length === 0) {
        return res.status(400).json({ message: "Message and at least one platform are required" });
      }

      const result = await storage.sendBulkMessage(message, platforms, targetTags);
      
      res.json({
        message: result.success ? "Bulk message sent successfully" : "Bulk message completed with some errors",
        sentCount: result.sentCount,
        errors: result.errors,
        success: result.success
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to send bulk message" });
    }
  });

  // Orders
  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      const orderData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(orderData);
      res.status(201).json(order);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid order data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.put("/api/orders/:id", async (req, res) => {
    try {
      const updateData = req.body;
      const order = await storage.updateOrder(req.params.id, updateData);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  // Live Streams
  app.get("/api/live-streams", async (req, res) => {
    try {
      const streams = await storage.getLiveStreams();
      res.json(streams);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch live streams" });
    }
  });

  app.get("/api/live-streams/active", async (req, res) => {
    try {
      const streams = await storage.getActiveLiveStreams();
      res.json(streams);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch active live streams" });
    }
  });

  app.post("/api/live-streams", async (req, res) => {
    try {
      const streamData = insertLiveStreamSchema.parse(req.body);
      const stream = await storage.createLiveStream(streamData);
      res.status(201).json(stream);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid live stream data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create live stream" });
    }
  });

  app.put("/api/live-streams/:id", async (req, res) => {
    try {
      const updateData = req.body;
      const stream = await storage.updateLiveStream(req.params.id, updateData);
      if (!stream) {
        return res.status(404).json({ message: "Live stream not found" });
      }
      res.json(stream);
    } catch (error) {
      res.status(500).json({ message: "Failed to update live stream" });
    }
  });

  // Social Comments
  app.get("/api/social-comments", async (req, res) => {
    try {
      const comments = await storage.getSocialComments();
      res.json(comments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch social comments" });
    }
  });

  app.get("/api/social-comments/unconverted", async (req, res) => {
    try {
      const comments = await storage.getUnconvertedComments();
      res.json(comments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unconverted comments" });
    }
  });

  app.post("/api/social-comments", async (req, res) => {
    try {
      const commentData = insertSocialCommentSchema.parse(req.body);
      const comment = await storage.createSocialComment(commentData);
      res.status(201).json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid comment data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  app.put("/api/social-comments/:id", async (req, res) => {
    try {
      const updateData = req.body;
      const comment = await storage.updateSocialComment(req.params.id, updateData);
      if (!comment) {
        return res.status(404).json({ message: "Comment not found" });
      }
      res.json(comment);
    } catch (error) {
      res.status(500).json({ message: "Failed to update comment" });
    }
  });

  // Messages
  app.get("/api/messages", async (req, res) => {
    try {
      const messages = await storage.getMessages();
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.get("/api/messages/unread", async (req, res) => {
    try {
      const messages = await storage.getUnreadMessages();
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unread messages" });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  app.put("/api/messages/:id/read", async (req, res) => {
    try {
      const message = await storage.markMessageAsRead(req.params.id);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      res.status(500).json({ message: "Failed to mark message as read" });
    }
  });

  // Analytics endpoints
  app.get("/api/analytics/dashboard", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      const products = await storage.getProducts();
      const customers = await storage.getCustomers();
      const activeStreams = await storage.getActiveLiveStreams();

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todayOrders = orders.filter(order => 
        order.createdAt && order.createdAt >= today
      );

      const totalRevenue = todayOrders.reduce((sum, order) => 
        sum + parseFloat(order.totalAmount), 0
      );

      const activeOrdersCount = orders.filter(order => 
        order.status === 'pending' || order.status === 'processing'
      ).length;

      const totalViewers = activeStreams.reduce((sum, stream) => 
        sum + stream.viewerCount, 0
      );

      const conversionRate = orders.length > 0 ? 
        (orders.filter(order => order.status === 'delivered').length / orders.length) * 100 : 0;

      res.json({
        revenue: totalRevenue.toFixed(2),
        activeOrders: activeOrdersCount,
        liveViewers: totalViewers,
        conversionRate: conversionRate.toFixed(1)
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch analytics data" });
    }
  });

  // Facebook Pages API endpoints
  app.get('/api/facebook/pages', async (req, res) => {
    try {
      const pages = await storage.getFacebookPages();
      res.json(pages);
    } catch (error) {
      console.error('Error fetching Facebook pages:', error);
      res.status(500).json({ message: 'Failed to fetch Facebook pages' });
    }
  });

  app.post('/api/facebook/pages', async (req, res) => {
    try {
      const result = insertFacebookPageSettingsSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: 'Invalid data', errors: result.error.errors });
      }
      
      // Check if page already exists
      const existingPage = await storage.getFacebookPageByPageId(result.data.pageId);
      if (existingPage) {
        return res.status(409).json({ message: 'Facebook page already exists' });
      }
      
      const page = await storage.createFacebookPage(result.data);
      res.status(201).json(page);
    } catch (error) {
      console.error('Error creating Facebook page:', error);
      res.status(500).json({ message: 'Failed to create Facebook page' });
    }
  });

  app.put('/api/facebook/pages/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updatedPage = await storage.updateFacebookPage(id, req.body);
      if (!updatedPage) {
        return res.status(404).json({ message: 'Facebook page not found' });
      }
      res.json(updatedPage);
    } catch (error) {
      console.error('Error updating Facebook page:', error);
      res.status(500).json({ message: 'Failed to update Facebook page' });
    }
  });

  app.delete('/api/facebook/pages/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteFacebookPage(id);
      if (!success) {
        return res.status(404).json({ message: 'Facebook page not found' });
      }
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting Facebook page:', error);
      res.status(500).json({ message: 'Failed to delete Facebook page' });
    }
  });

  // Facebook Posts API endpoints
  app.get('/api/facebook/posts', async (req, res) => {
    try {
      const posts = await storage.getFacebookPosts();
      res.json(posts);
    } catch (error) {
      console.error('Error fetching Facebook posts:', error);
      res.status(500).json({ message: 'Failed to fetch Facebook posts' });
    }
  });

  app.post('/api/facebook/posts', async (req, res) => {
    try {
      const { pageId, message, link, picture, scheduledFor } = req.body;
      
      // Create post on Facebook
      const fbPost = await facebookAPI.createPost(pageId, {
        message,
        link,
        picture,
        scheduled_publish_time: scheduledFor ? new Date(scheduledFor).getTime() / 1000 : undefined,
      });
      
      // Save to database
      const post = await storage.createFacebookPost({
        postId: fbPost.id,
        message,
        imageUrl: picture,
        link,
        status: scheduledFor ? 'scheduled' : 'published',
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
      });
      
      res.status(201).json(post);
    } catch (error) {
      console.error('Error creating Facebook post:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to create Facebook post' });
    }
  });

  app.get('/api/facebook/posts/:pageId/sync', async (req, res) => {
    try {
      const { pageId } = req.params;
      
      // Fetch posts from Facebook
      const fbPosts = await facebookAPI.getPosts(pageId, 50);
      
      // Sync with database
      const syncedPosts = [];
      for (const fbPost of fbPosts) {
        let post = await storage.getFacebookPostByPostId(fbPost.id);
        
        if (!post) {
          // Create new post record
          post = await storage.createFacebookPost({
            postId: fbPost.id,
            message: fbPost.message,
            imageUrl: fbPost.picture || fbPost.full_picture,
            status: 'published',
            likes: fbPost.likes?.summary?.total_count || 0,
            comments: fbPost.comments?.summary?.total_count || 0,
            shares: fbPost.shares?.count || 0,
          });
        } else {
          // Update existing post
          post = await storage.updateFacebookPost(post.id, {
            likes: fbPost.likes?.summary?.total_count || 0,
            comments: fbPost.comments?.summary?.total_count || 0,
            shares: fbPost.shares?.count || 0,
          });
        }
        
        if (post) syncedPosts.push(post);
      }
      
      res.json({ synced: syncedPosts.length, posts: syncedPosts });
    } catch (error) {
      console.error('Error syncing Facebook posts:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to sync Facebook posts' });
    }
  });

  // Facebook Comments API endpoints
  app.get('/api/facebook/comments/:postId', async (req, res) => {
    try {
      const { postId } = req.params;
      const comments = await storage.getCommentsByPost(postId);
      res.json(comments);
    } catch (error) {
      console.error('Error fetching comments:', error);
      res.status(500).json({ message: 'Failed to fetch comments' });
    }
  });

  app.post('/api/facebook/comments/:commentId/reply', async (req, res) => {
    try {
      const { commentId } = req.params;
      const { message } = req.body;
      
      const reply = await facebookAPI.replyToComment(commentId, message);
      
      res.json({ success: true, replyId: reply.id });
    } catch (error) {
      console.error('Error replying to comment:', error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to reply to comment' });
    }
  });

  // Facebook Webhook endpoints
  app.get('/api/facebook/webhook', async (req, res) => {
    try {
      const { 'hub.mode': mode, 'hub.challenge': challenge, 'hub.verify_token': token } = req.query;
      
      if (mode === 'subscribe') {
        const verifiedChallenge = await facebookAPI.verifyWebhook(token as string, challenge as string);
        if (verifiedChallenge) {
          res.send(verifiedChallenge);
        } else {
          res.status(403).json({ message: 'Invalid verify token' });
        }
      } else {
        res.status(400).json({ message: 'Invalid webhook mode' });
      }
    } catch (error) {
      console.error('Error verifying webhook:', error);
      res.status(500).json({ message: 'Webhook verification failed' });
    }
  });

  app.post('/api/facebook/webhook', async (req, res) => {
    try {
      const signature = req.headers['x-hub-signature-256'] as string;
      await facebookAPI.processWebhook(req.body, signature);
      res.json({ success: true });
    } catch (error) {
      console.error('Error processing webhook:', error);
      res.status(500).json({ message: 'Webhook processing failed' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
