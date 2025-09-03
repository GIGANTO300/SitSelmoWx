import { storage } from "./storage";
import type { FacebookPageSettings } from "@shared/schema";

export interface FacebookGraphAPI {
  // Posts
  createPost(pageId: string, data: {
    message?: string;
    link?: string;
    picture?: string;
    scheduled_publish_time?: number;
    published?: boolean;
  }): Promise<{ id: string }>;
  
  getPosts(pageId: string, limit?: number): Promise<FacebookPost[]>;
  getPost(postId: string): Promise<FacebookPost>;
  updatePost(postId: string, data: { message?: string }): Promise<{ success: boolean }>;
  deletePost(postId: string): Promise<{ success: boolean }>;
  
  // Comments
  getPostComments(postId: string, limit?: number): Promise<FacebookComment[]>;
  replyToComment(commentId: string, message: string): Promise<{ id: string }>;
  deleteComment(commentId: string): Promise<{ success: boolean }>;
  
  // Messages
  sendMessage(recipientId: string, message: string, pageId: string): Promise<{ message_id: string }>;
  sendMessageWithAttachment(recipientId: string, attachmentUrl: string, attachmentType: 'image' | 'file' | 'video' | 'audio', pageId: string): Promise<{ message_id: string }>;
  getConversations(pageId: string): Promise<FacebookConversation[]>;
  getMessages(conversationId: string): Promise<FacebookMessage[]>;
  
  // Page info
  getPageInfo(pageId: string): Promise<FacebookPage>;
  
  // Profile info
  getUserProfile(userId: string, pageId: string): Promise<FacebookUserProfile>;
  
  // Webhooks
  verifyWebhook(token: string, challenge: string): Promise<string | null>;
  processWebhook(data: any, signature: string): Promise<void>;
}

export interface FacebookPost {
  id: string;
  message?: string;
  created_time: string;
  updated_time?: string;
  permalink_url?: string;
  picture?: string;
  full_picture?: string;
  likes?: { summary: { total_count: number } };
  comments?: { summary: { total_count: number } };
  shares?: { count: number };
}

export interface FacebookComment {
  id: string;
  message: string;
  created_time: string;
  from: {
    name: string;
    id: string;
    picture?: {
      data: {
        url: string;
      }
    }
  };
  parent?: {
    id: string;
  };
  can_reply: boolean;
  can_remove: boolean;
}

export interface FacebookMessage {
  id: string;
  message: string;
  created_time: string;
  from: {
    name: string;
    id: string;
    email?: string;
  };
  to: {
    data: Array<{
      name: string;
      id: string;
    }>
  };
  attachments?: {
    data: Array<{
      id: string;
      mime_type: string;
      name: string;
      size: number;
      file_url?: string;
      image_data?: {
        url: string;
        width: number;
        height: number;
      };
    }>
  };
}

export interface FacebookConversation {
  id: string;
  participants: {
    data: Array<{
      name: string;
      id: string;
    }>
  };
  updated_time: string;
  message_count: number;
}

export interface FacebookPage {
  id: string;
  name: string;
  picture: {
    data: {
      url: string;
    }
  };
  fan_count?: number;
  followers_count?: number;
  category?: string;
  about?: string;
}

export interface FacebookUserProfile {
  id: string;
  name: string;
  first_name?: string;
  last_name?: string;
  profile_pic?: string;
  picture?: {
    data: {
      url: string;
      width: number;
      height: number;
    }
  };
}

export class FacebookGraphClient implements FacebookGraphAPI {
  private readonly baseUrl = 'https://graph.facebook.com/v23.0';
  // Simple in-memory lock to prevent concurrent processing of same page events
  private processingLocks = new Map<string, Promise<void>>();

  private async getPageAccessToken(pageId: string, tenantId: string = 'test-super-admin'): Promise<string> {
    const page = await storage.getFacebookPageByPageId(pageId, tenantId);
    if (!page || !page.isActive) {
      throw new Error(`Facebook page ${pageId} not found or inactive`);
    }
    return page.accessToken;
  }

  private async makeRequest(endpoint: string, options: {
    method?: string;
    accessToken: string;
    data?: any;
    params?: Record<string, string>;
  }): Promise<any> {
    const { method = 'GET', accessToken, data, params = {} } = options;
    
    const url = new URL(`${this.baseUrl}${endpoint}`);
    url.searchParams.append('access_token', accessToken);
    
    // Try to get appsecret_proof, but don't fail if not available (tenant operations)
    try {
      const apiSettings = await storage.getFacebookApiSettings();
      if (apiSettings?.appsecretProof) {
        url.searchParams.append('appsecret_proof', apiSettings.appsecretProof);
        console.log('🔐 Using appsecret_proof for enhanced security');
      } else {
        console.log('ℹ️ No appsecret_proof available, proceeding without (tenant mode)');
      }
    } catch (error) {
      console.log('ℹ️ Could not load appsecret_proof, proceeding without (tenant mode)');
    }
    
    // Add query parameters
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });

    const requestOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (data && (method === 'POST' || method === 'PUT')) {
      if (data instanceof URLSearchParams) {
        requestOptions.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
        requestOptions.body = data.toString();
      } else {
        requestOptions.body = JSON.stringify(data);
      }
    }

    const response = await fetch(url.toString(), requestOptions);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Facebook API error: ${error.error?.message || response.statusText}`);
    }

    return await response.json();
  }

  // Posts
  async createPost(pageId: string, data: {
    message?: string;
    link?: string;
    picture?: string;
    scheduled_publish_time?: number;
    published?: boolean;
  }): Promise<{ id: string }> {
    const accessToken = await this.getPageAccessToken(pageId);
    
    const formData = new URLSearchParams();
    if (data.message) formData.append('message', data.message);
    if (data.link) formData.append('link', data.link);
    if (data.picture) formData.append('picture', data.picture);
    if (data.scheduled_publish_time) {
      formData.append('scheduled_publish_time', data.scheduled_publish_time.toString());
      formData.append('published', 'false');
    } else if (data.published !== undefined) {
      formData.append('published', data.published.toString());
    }

    return await this.makeRequest(`/${pageId}/feed`, {
      method: 'POST',
      accessToken,
      data: formData,
    });
  }

  async getPosts(pageId: string, limit = 25): Promise<FacebookPost[]> {
    const accessToken = await this.getPageAccessToken(pageId);
    
    const response = await this.makeRequest(`/${pageId}/posts`, {
      accessToken,
      params: {
        fields: 'id,message,created_time,updated_time,permalink_url,picture,full_picture,likes.summary(true),comments.summary(true),shares',
        limit: limit.toString(),
      },
    });

    return response.data || [];
  }

  async getPost(postId: string): Promise<FacebookPost> {
    // Extract page ID from post ID
    const pageId = postId.split('_')[0];
    const accessToken = await this.getPageAccessToken(pageId);
    
    return await this.makeRequest(`/${postId}`, {
      accessToken,
      params: {
        fields: 'id,message,created_time,updated_time,permalink_url,picture,full_picture,likes.summary(true),comments.summary(true),shares',
      },
    });
  }

  async updatePost(postId: string, data: { message?: string }): Promise<{ success: boolean }> {
    const pageId = postId.split('_')[0];
    const accessToken = await this.getPageAccessToken(pageId);
    
    const formData = new URLSearchParams();
    if (data.message) formData.append('message', data.message);

    const response = await this.makeRequest(`/${postId}`, {
      method: 'POST',
      accessToken,
      data: formData,
    });

    return response;
  }

  async deletePost(postId: string): Promise<{ success: boolean }> {
    const pageId = postId.split('_')[0];
    const accessToken = await this.getPageAccessToken(pageId);
    
    const response = await this.makeRequest(`/${postId}`, {
      method: 'DELETE',
      accessToken,
    });

    return response;
  }

  // Comments
  async getPostComments(postId: string, limit = 100): Promise<FacebookComment[]> {
    const pageId = postId.split('_')[0];
    const accessToken = await this.getPageAccessToken(pageId);
    
    const response = await this.makeRequest(`/${postId}/comments`, {
      accessToken,
      params: {
        fields: 'id,message,created_time,from{name,id,picture},parent,can_reply,can_remove',
        limit: limit.toString(),
        order: 'chronological',
      },
    });

    return response.data || [];
  }

  async replyToComment(commentId: string, message: string): Promise<{ id: string }> {
    // Get page ID from comment or parent post
    const pageId = commentId.split('_')[0];
    const accessToken = await this.getPageAccessToken(pageId);
    
    const formData = new URLSearchParams();
    formData.append('message', message);

    return await this.makeRequest(`/${commentId}/comments`, {
      method: 'POST',
      accessToken,
      data: formData,
    });
  }

  async deleteComment(commentId: string): Promise<{ success: boolean }> {
    const pageId = commentId.split('_')[0];
    const accessToken = await this.getPageAccessToken(pageId);
    
    return await this.makeRequest(`/${commentId}`, {
      method: 'DELETE',
      accessToken,
    });
  }

  // Messages  
  async sendMessage(recipientId: string, message: string, pageId: string, tenantId: string = 'test-super-admin'): Promise<{ message_id: string }> {
    const requestId = Math.random().toString(36).substring(2, 15);
    console.log(`📤 SEND REQUEST [${requestId}] Starting Facebook API call for recipient: ${recipientId}, message: "${message}"`);
    
    const accessToken = await this.getPageAccessToken(pageId, tenantId);
    
    // Get app secret to compute appsecret_proof dynamically
    console.log(`🔍 [${requestId}] Loading Facebook API settings...`);
    const apiSettings = await storage.getFacebookApiSettings();
    console.log('🔍 API Settings loaded:', { 
      hasSettings: !!apiSettings, 
      hasAppSecret: !!apiSettings?.appSecret,
      appSecretPreview: apiSettings?.appSecret ? apiSettings.appSecret.substring(0, 8) + '...' : 'MISSING'
    });
    
    // Oficiálny Facebook API formát podľa dokumentácie
    const requestUrl = `https://graph.facebook.com/v19.0/${pageId}/messages`;
    
    const formData = new URLSearchParams();
    formData.append('recipient', JSON.stringify({ id: recipientId }));
    formData.append('messaging_type', 'RESPONSE');
    formData.append('message', JSON.stringify({ text: message }));
    formData.append('access_token', accessToken);
    
    // Compute appsecret_proof dynamically for security (HMAC-SHA256 of access_token with app_secret)
    if (apiSettings?.appSecret) {
      const crypto = await import('crypto');
      const appsecretProof = crypto.createHmac('sha256', apiSettings.appSecret).update(accessToken).digest('hex');
      formData.append('appsecret_proof', appsecretProof);
      console.log('🔐 Using computed appsecret_proof for enhanced security');
    } else {
      console.log('⚠️ No app_secret found in apiSettings:', apiSettings);
    }

    console.log(`🌐 [${requestId}] Making Facebook API call...`);
    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('🚨 Facebook Send API Error Details:');
      console.error('Response Status:', response.status, response.statusText);
      console.error('Error Details:', JSON.stringify(error, null, 2));
      console.error('Request URL:', requestUrl);
      console.error('Recipient PSID:', recipientId);
      console.error('Page ID:', pageId);
      console.error('Message:', message);
      throw new Error(`Facebook API error: ${error.error?.message || 'Unknown error'}`);
    }

    const result = await response.json();
    console.log(`✅ [${requestId}] Facebook API call successful, message_id: ${result.message_id}`);
    return result;
  }

  // Send message with attachment
  async sendMessageWithAttachment(recipientId: string, attachmentUrl: string, attachmentType: 'image' | 'file' | 'video' | 'audio', pageId: string, tenantId: string = 'test-super-admin'): Promise<{ message_id: string }> {
    const accessToken = await this.getPageAccessToken(pageId, tenantId);
    
    console.log('🔍 Loading Facebook API settings for attachment...');
    const apiSettings = await storage.getFacebookApiSettings();
    
    const requestUrl = `https://graph.facebook.com/v19.0/${pageId}/messages`;
    
    const formData = new URLSearchParams();
    formData.append('recipient', JSON.stringify({ id: recipientId }));
    formData.append('messaging_type', 'RESPONSE');
    
    // Build attachment payload based on type
    let attachmentPayload;
    if (attachmentType === 'image') {
      attachmentPayload = {
        type: 'image',
        payload: {
          url: attachmentUrl,
          is_reusable: true
        }
      };
    } else if (attachmentType === 'video') {
      attachmentPayload = {
        type: 'video',
        payload: {
          url: attachmentUrl,
          is_reusable: true
        }
      };
    } else if (attachmentType === 'audio') {
      attachmentPayload = {
        type: 'audio',
        payload: {
          url: attachmentUrl,
          is_reusable: true
        }
      };
    } else {
      // file/document
      attachmentPayload = {
        type: 'file',
        payload: {
          url: attachmentUrl,
          is_reusable: true
        }
      };
    }
    
    formData.append('message', JSON.stringify({ 
      attachment: attachmentPayload 
    }));
    formData.append('access_token', accessToken);
    
    // Compute appsecret_proof for security
    if (apiSettings?.appSecret) {
      const crypto = await import('crypto');
      const appsecretProof = crypto.createHmac('sha256', apiSettings.appSecret).update(accessToken).digest('hex');
      formData.append('appsecret_proof', appsecretProof);
      console.log('🔐 Using computed appsecret_proof for attachment upload');
    }

    const response = await fetch(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('🚨 Facebook Attachment Send API Error:');
      console.error('Response Status:', response.status, response.statusText);
      console.error('Error Details:', JSON.stringify(error, null, 2));
      console.error('Attachment URL:', attachmentUrl);
      console.error('Attachment Type:', attachmentType);
      throw new Error(`Facebook API error: ${error.error?.message || 'Unknown error'}`);
    }

    return await response.json();
  }

  async getConversations(pageId: string, tenantId: string = 'test-super-admin'): Promise<FacebookConversation[]> {
    const accessToken = await this.getPageAccessToken(pageId, tenantId);
    
    const response = await this.makeRequest(`/${pageId}/conversations`, {
      accessToken,
      params: {
        fields: 'participants,updated_time,message_count',
        limit: '50'
      },
    });

    return response.data || [];
  }

  async getConversationHistory(conversationId: string, pageId: string, tenantId: string = 'test-super-admin'): Promise<FacebookMessage[]> {
    const accessToken = await this.getPageAccessToken(pageId, tenantId);
    
    const response = await this.makeRequest(`/${conversationId}/messages`, {
      accessToken,
      params: {
        fields: 'id,message,created_time,from,to,attachments',
        limit: '50'
      },
    });

    return response.data || [];
  }

  async getMessages(conversationId: string, tenantId: string = 'test-super-admin'): Promise<FacebookMessage[]> {
    // Extract page ID from conversation ID or use first available active page
    const pages = await storage.getActiveFacebookPages(tenantId);
    if (pages.length === 0) {
      throw new Error('No active Facebook pages found');
    }
    
    const accessToken = pages[0].accessToken;
    
    const response = await this.makeRequest(`/${conversationId}/messages`, {
      accessToken,
      params: {
        fields: 'id,message,created_time,from,to',
      },
    });

    return response.data || [];
  }

  // Page info
  async getPageInfo(pageId: string, tenantId: string = 'test-super-admin'): Promise<FacebookPage> {
    const accessToken = await this.getPageAccessToken(pageId, tenantId);
    
    return await this.makeRequest(`/${pageId}`, {
      accessToken,
      params: {
        fields: 'id,name,picture,fan_count,followers_count,category,about',
      },
    });
  }

  async getUserProfile(userId: string, pageId: string, tenantId: string = 'test-super-admin'): Promise<FacebookUserProfile> {
    const accessToken = await this.getPageAccessToken(pageId, tenantId);
    
    try {
      const profile = await this.makeRequest(`/${userId}`, {
        accessToken,
        params: {
          fields: 'id,name,first_name,last_name,picture.type(large)',
        },
      });

      return {
        id: profile.id,
        name: profile.name || `Facebook User ${userId.slice(-4)}`,
        first_name: profile.first_name,
        last_name: profile.last_name,
        picture: profile.picture ? {
          data: {
            url: profile.picture.data.url,
            width: profile.picture.data.width || 200,
            height: profile.picture.data.height || 200
          }
        } : undefined
      };
    } catch (error) {
      console.log(`⚠️ Nemôžem získať profil pre ${userId}:`, error);
      // Fallback profil ak Facebook API nepovolí prístup
      return {
        id: userId,
        name: `Facebook User ${userId.slice(-4)}`,
        picture: {
          data: {
            url: `https://graph.facebook.com/v23.0/${userId}/picture?type=large`,
            width: 200,
            height: 200
          }
        }
      };
    }
  }

  // Webhooks
  async verifyWebhook(token: string, challenge: string): Promise<string | null> {
    // Verify webhook token with global Facebook API settings
    const globalSettings = await storage.getFacebookApiSettings();
    const isValidToken = globalSettings?.webhookVerifyToken === token && globalSettings?.isActive;
    
    return isValidToken ? challenge : null;
  }

  async processWebhook(data: any, signature: string): Promise<void> {
    // Process webhook events (comments, messages, etc.)
    // This would handle real-time updates from Facebook
    console.log('Processing Facebook webhook:', data);
    
    for (const entry of data.entry || []) {
      const pageId = entry.id;
      
      // Use a lock to prevent concurrent processing of events for the same page
      const lockKey = `page_${pageId}`;
      
      // If there's already processing happening for this page, wait for it
      if (this.processingLocks.has(lockKey)) {
        await this.processingLocks.get(lockKey);
      }
      
      // Create a new processing promise for this page
      const processingPromise = this.processPageEvents(entry, pageId);
      this.processingLocks.set(lockKey, processingPromise);
      
      try {
        await processingPromise;
      } finally {
        // Clean up the lock when processing is complete
        this.processingLocks.delete(lockKey);
      }
    }
  }

  private async processPageEvents(entry: any, pageId: string): Promise<void> {
    // Get tenant for this page
    const tenantId = await storage.getTenantByPageId(pageId) || 'test-super-admin';
    
    // Handle messages
    if (entry.messaging) {
      for (const messagingEvent of entry.messaging) {
        await this.handleMessageEvent(messagingEvent, pageId, tenantId);
      }
    }
    
    // Handle feed changes (posts, comments)
    if (entry.changes) {
      for (const change of entry.changes) {
        await this.handleFeedChange(change, pageId, tenantId);
      }
    }
  }

  private async handleMessageEvent(event: any, pageId: string, tenantId: string = 'test-super-admin'): Promise<void> {
    if (event.message && event.sender) {
      // Save incoming message to database
      const senderId = event.sender.id;
      
      // Find or create customer
      let customer = await storage.getCustomerByPsid(senderId, tenantId);
      if (!customer) {
        // Fetch user info from Facebook
        try {
          const userInfo = await this.makeRequest(`/${senderId}`, {
            accessToken: await this.getPageAccessToken(pageId, tenantId),
            params: { fields: 'name,profile_pic' },
          });
          
          customer = await storage.createCustomer({
            name: userInfo.name,
            tenantId,
            platform: 'facebook',
            psid: senderId,
            profilePicUrl: userInfo.profile_pic,
          });
        } catch (error) {
          console.error('Error creating customer from Facebook user:', error);
          return;
        }
      }
      
      // Save message
      await storage.createMessage({
        tenantId,
        customerId: customer.id,
        messageId: event.message.mid,
        platform: 'facebook',
        content: event.message.text || '[Attachment]',
        isFromCustomer: true,
        isRead: false,
      });
    }
  }

  private async handleFeedChange(change: any, pageId: string, tenantId: string = 'test-super-admin'): Promise<void> {
    if (change.field === 'feed') {
      const value = change.value;
      
      if (value.item === 'comment') {
        // Handle new comment
        const commentId = value.comment_id;
        const postId = value.post_id;
        
        try {
          // Fetch full comment data
          const accessToken = await this.getPageAccessToken(pageId, tenantId);
          const comment = await this.makeRequest(`/${commentId}`, {
            accessToken,
            params: { fields: 'id,message,created_time,from{name,id},parent' },
          });
          
          // Find or create customer
          let customer = await storage.getCustomerBySocialHandle(comment.from.name, 'facebook', tenantId);
          if (!customer) {
            customer = await storage.createCustomer({
              name: comment.from.name,
              tenantId,
              platform: 'facebook',
              socialHandle: comment.from.name,
              psid: comment.from.id,
            });
          }
          
          // Save comment
          await storage.createSocialComment({
            tenantId,
            customerId: customer.id,
            postId: postId,
            commentId: commentId,
            parentCommentId: comment.parent?.id || null,
            platform: 'facebook',
            content: comment.message,
            isConverted: false,
          });
        } catch (error) {
          console.error('Error processing comment webhook:', error);
        }
      }
    }
  }
}

export const facebookAPI = new FacebookGraphClient();