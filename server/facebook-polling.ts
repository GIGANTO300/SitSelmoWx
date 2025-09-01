/**
 * Facebook Messenger Polling System
 * Każých 2 sekundy volá Facebook Graph API a získava nové správy
 * Vkladá ich do messages_in tabuľky pre kompatibilitu s existujúcim systémom
 */

import { db } from "./db";
import { storage } from "./storage";
import { sql } from "drizzle-orm";
import { createHmac } from "crypto";
import { facebookAPI } from "./facebook-api";

interface FacebookConversation {
  id: string;
  participants: {
    data: Array<{
      id: string;
      name: string;
      email?: string;
    }>;
  };
  updated_time: string;
  message_count: number;
}

interface FacebookMessage {
  id: string;
  message?: string;
  created_time: string;
  from: {
    id: string;
    name: string;
    email?: string;
  };
  to?: {
    data: Array<{
      id: string;
      name: string;
    }>;
  };
  attachments?: {
    data: Array<{
      mime_type: string;
      name: string;
      file_url: string;
    }>;
  };
}

class FacebookPollingService {
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private readonly POLL_INTERVAL = 5000; // 5 sekúnd
  private readonly PAGE_ID = '103642906029873';
  private readonly TENANT_ID = 'test-super-admin';
  private readonly APP_SECRET = '2eeb77748671f9acfb83cb589467ea8b'; // Facebook App Secret
  private lastPollTime: Date = new Date(Date.now() - 3600000); // Začnem 1 hodinu dozadu

  constructor() {
    console.log('🔄 Facebook Polling Service inicializovaný');
  }

  /**
   * Spustí polling systém
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️ Polling už beží');
      return;
    }

    this.isRunning = true;
    console.log(`🚀 Spúšťam Facebook Polling každé ${this.POLL_INTERVAL}ms`);
    
    // Spustím okamžite
    this.pollMessages();
    
    // Nastavím interval
    this.intervalId = setInterval(() => {
      this.pollMessages();
    }, this.POLL_INTERVAL);
  }

  /**
   * Zastaví polling systém
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('⚠️ Polling už je zastavený');
      return;
    }

    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    console.log('🛑 Facebook Polling zastavený');
  }

  /**
   * Hlavná polling metóda
   */
  private async pollMessages(): Promise<void> {
    try {
      console.log(`📡 Polling Facebook API... (${new Date().toISOString()})`);
      
      // 1. Získam prístupový token
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        console.log('❌ Žiadny access token');
        return;
      }

      // 2. Získam všetky konverzácie
      const conversations = await this.getConversations(accessToken);
      console.log(`💬 Nájdených konverzácií: ${conversations.length}`);

      // 3. Pre každú konverzáciu získam nové správy
      for (const conversation of conversations) {
        await this.processConversation(conversation, accessToken);
      }

      // 4. Aktualizujem čas posledného polling-u
      this.lastPollTime = new Date();

    } catch (error) {
      console.error('❌ Chyba v Facebook polling:', error);
    }
  }

  /**
   * Získa access token pre Facebook API
   */
  private async getAccessToken(): Promise<string | null> {
    try {
      const pages = await storage.getActiveFacebookPages(this.TENANT_ID);
      if (pages.length === 0) {
        console.log('❌ Žiadne aktívne Facebook stránky');
        return null;
      }

      const page = pages.find(p => p.pageId === this.PAGE_ID) || pages[0];
      return page.accessToken;
    } catch (error) {
      console.error('❌ Chyba pri získavaní access token:', error);
      return null;
    }
  }

  /**
   * Získa všetky konverzácie z Facebook API
   */
  private async getConversations(accessToken: string): Promise<FacebookConversation[]> {
    try {
      const url = `https://graph.facebook.com/v18.0/${this.PAGE_ID}/conversations`;
      
      // Vygeneruj appsecret_proof pre bezpečnosť
      const appsecretProof = await this.generateAppSecretProof(accessToken);
      
      const params = new URLSearchParams({
        access_token: accessToken,
        appsecret_proof: appsecretProof,
        fields: 'id,participants,updated_time,message_count',
        limit: '100'
      });

      const response = await fetch(`${url}?${params}`);
      const data = await response.json();

      if (data.error) {
        console.error('❌ Facebook API chyba:', data.error);
        return [];
      }

      return data.data || [];
    } catch (error) {
      console.error('❌ Chyba pri získavaní konverzácií:', error);
      return [];
    }
  }

  /**
   * Spracuje jednu konverzáciu a získa nové správy
   */
  private async processConversation(conversation: FacebookConversation, accessToken: string): Promise<void> {
    try {
      // Získam správy od posledného polling-u
      const messages = await this.getMessagesFromConversation(conversation.id, accessToken);
      
      if (messages.length === 0) {
        return;
      }

      console.log(`📨 Konverzácia ${conversation.id}: ${messages.length} nových správ`);

      // Spracujem každú správu
      for (const message of messages) {
        await this.processMessage(message, conversation, accessToken);
      }

    } catch (error) {
      console.error(`❌ Chyba pri spracovaní konverzácie ${conversation.id}:`, error);
    }
  }

  /**
   * Získa správy z konverzácie od posledného polling-u
   */
  private async getMessagesFromConversation(conversationId: string, accessToken: string): Promise<FacebookMessage[]> {
    try {
      const url = `https://graph.facebook.com/v18.0/${conversationId}/messages`;
      
      // Vygeneruj appsecret_proof pre bezpečnosť
      const appsecretProof = await this.generateAppSecretProof(accessToken);
      
      const params = new URLSearchParams({
        access_token: accessToken,
        appsecret_proof: appsecretProof,
        fields: 'id,message,created_time,from,to,attachments',
        since: Math.floor(this.lastPollTime.getTime() / 1000).toString(),
        limit: '50'
      });

      const response = await fetch(`${url}?${params}`);
      const data = await response.json();

      if (data.error) {
        console.error('❌ Facebook API chyba (správy):', data.error);
        return [];
      }

      return data.data || [];
    } catch (error) {
      console.error(`❌ Chyba pri získavaní správ z konverzácie ${conversationId}:`, error);
      return [];
    }
  }

  /**
   * Generuje appsecret_proof pre Facebook API bezpečnosť
   * Formula: HMAC-SHA256(access_token, app_secret)
   */
  private async generateAppSecretProof(accessToken: string): Promise<string> {
    try {
      const hmac = createHmac('sha256', this.APP_SECRET);
      hmac.update(accessToken);
      return hmac.digest('hex');
    } catch (error) {
      console.error('❌ Chyba pri generovaní appsecret_proof:', error);
      return '';
    }
  }

  /**
   * Spracuje jednu správu a vloží ju do messages_in tabuľky
   */
  private async processMessage(message: FacebookMessage, conversation: FacebookConversation, accessToken: string): Promise<void> {
    try {
      // 1. Určím kto je odosielateľ a príjemca
      const fromId = message.from.id;
      const fromName = message.from.name;
      const isFromPage = fromId === this.PAGE_ID;
      
      // Pre ECHO (stránka odosielateľ) potrebujem nájsť príjemcu
      let recipientId = this.PAGE_ID;
      if (isFromPage) {
        // Nájdem zákazníka v konverzácii
        const customer = conversation.participants.data.find(p => p.id !== this.PAGE_ID);
        recipientId = customer?.id || this.PAGE_ID;
      }

      // 2. Vytvoriť/aktualizovať zákazníka ak nie je page
      if (!isFromPage) {
        console.log(`👤 Spracovávam zákazníka: ${fromName} (${fromId}) - msgId: ${message.id}`);
        await this.ensureCustomerExists(fromId, fromName);
        // Aktualizovať meno ak je to generické a máme reálne meno
        await this.updateCustomerNameIfGeneric(fromId, fromName);
        // Aktualizovať profilovú fotku iba ak ešte nemá platné Facebook foto
        const customer = await storage.getCustomerByPsid(fromId, this.TENANT_ID);
        if (customer) {
          const needsPhoto = !customer.profilePicUrl || 
                           customer.profilePicUrl === '/profile-pics/default-avatar.svg' ||
                           customer.profilePicUrl.includes('graph.facebook.com'); // Staré neplatné URL
          
          console.log(`📸 ${fromName}: fotka=${customer.profilePicUrl?.substring(0,50)}..., needsPhoto=${needsPhoto}, msgId=${message.id}`);
          
          if (needsPhoto && fromName !== 'Facebook User' && !fromName.includes('Messenger User')) {
            console.log(`🔍 Pokúšam sa získať fotku pre ${fromName} (${fromId}) - msgId: ${message.id}`);
            await this.updateCustomerWithProfile(fromId, fromName, accessToken);
          } else {
            console.log(`⏭️ Preskakujem fotku pre ${fromName}: needsPhoto=${needsPhoto}, validName=${fromName !== 'Facebook User' && !fromName.includes('Messenger User')}, msgId=${message.id}`);
          }
        } else {
          console.log(`❌ Zákazník ${fromName} nebol nájdený v databáze`);
        }
      }

      // 3. Vložiť správu do messages_in tabuľky (ON CONFLICT automaticky preskočí duplicity)
      await this.insertMessageToDatabase(message, fromId, fromName, recipientId, isFromPage);

      console.log(`✅ Vložená správa: ${fromName} -> ${message.message?.substring(0, 50)}...`);

    } catch (error: any) {
      // Ignoruj duplicate key errory - správy už existujú  
      if (error?.code === '23505' && error?.constraint === 'messages_in_mid_unique') {
        return; // Tichý preskočí
      }
      console.error('❌ Chyba pri spracovaní správy:', error);
    }
  }

  /**
   * Skontroluje či správa už existuje v databáze
   */
  private async messageExists(messageId: string): Promise<boolean> {
    try {
      const result = await db.execute(sql`
        SELECT 1 FROM messages_in WHERE mid = ${messageId} LIMIT 1
      `);
      return result.rows.length > 0;
    } catch (error) {
      console.error('❌ Chyba pri kontrole existencie správy:', error);
      return false;
    }
  }

  /**
   * Vloží správu do messages_in tabuľky
   */
  private async insertMessageToDatabase(
    message: FacebookMessage, 
    senderId: string, 
    senderName: string, 
    recipientId: string, 
    isFromPage: boolean
  ): Promise<void> {
    try {
      const messageText = message.message || '';
      const kind = isFromPage ? 'ECHO' : 'MESSAGE';
      const eventTime = new Date(message.created_time);

      await db.execute(sql`
        INSERT INTO messages_in (
          event_time, page_id, sender_id, sender_name, recipient_id, 
          kind, mid, text, meta, created_at
        ) VALUES (
          ${eventTime}, ${this.PAGE_ID}, ${senderId}, ${senderName}, ${recipientId},
          ${kind}, ${message.id}, ${messageText}, ${JSON.stringify(message)}, NOW()
        )
        ON CONFLICT (mid) DO NOTHING
      `);

    } catch (error: any) {
      // Ignoruj duplicate key errory - správy už existujú
      if (error?.code === '23505' && error?.constraint === 'messages_in_mid_unique') {
        // Tichý preskočí - duplikát už existuje v DB
        return;
      }
      
      console.error('❌ Chyba pri vkladaní správy do DB:', error);
      throw error;
    }
  }

  /**
   * Zabezpečí že zákazník existuje v databáze
   */
  private async ensureCustomerExists(psid: string, name: string): Promise<void> {
    try {
      // Skontrolovať či zákazník už existuje
      const existingCustomer = await storage.getCustomerByPsid(psid, this.TENANT_ID);
      
      if (!existingCustomer) {
        // Vytvoriť nového zákazníka s ON CONFLICT ochranou
        const customerData = {
          tenantId: this.TENANT_ID,
          name: name,
          email: `${psid}@facebook.messenger`,
          phone: '',
          psid: psid,
          platform: 'messenger' as const,
          profilePicUrl: null
        };

        try {
          await storage.createCustomer(customerData);
          console.log(`👤 Vytvorený nový zákazník: ${name} (${psid})`);
        } catch (duplicateError: any) {
          // Ignoruj duplicate constraint errory
          if (duplicateError?.code === '23505') {
            // Zákazník už existuje (paralelné vytvorenie), pokračuj
            return;
          }
          throw duplicateError;
        }
      }
    } catch (error) {
      console.error('❌ Chyba pri vytváraní zákazníka:', error);
    }
  }

  /**
   * Aktualizuje generické meno zákazníka na reálne meno z Facebook API
   */
  private async updateCustomerNameIfGeneric(psid: string, realName: string): Promise<void> {
    try {
      // Preskočiť ak je meno stále generické alebo prázdne
      if (!realName || realName.includes('Messenger User') || realName.includes('Facebook User') || realName.includes('Giganto')) {
        return;
      }

      // Aktualizovať len ak má zákazník generické meno
      await db.execute(sql`
        UPDATE customers 
        SET name = ${realName}
        WHERE psid = ${psid} 
          AND (name LIKE 'Messenger User%' OR name LIKE 'Facebook User%' OR name = '')
      `);

    } catch (error) {
      // Tichý error - nie je kritický
      console.log(`ℹ️ Nezdarila sa aktualizácia mena pre ${psid}: ${realName}`);
    }
  }

  /**
   * DEPRECATED - Aktualizuje profilovú fotku zákazníka z Facebook API (NEPOUŽÍVA SA)
   */
  private async updateCustomerProfilePicture(psid: string, realName: string): Promise<void> {
    // DEPRECATED - použiť updateCustomerWithProfile namiesto toho
    console.log(`ℹ️ DEPRECATED volanie updateCustomerProfilePicture pre ${psid}`);
    return;
  }

  /**
   * Aktualizuje zákazníka pomocou User Profile API s access tokenом
   */
  private async updateCustomerWithProfile(psid: string, customerName: string, accessToken: string): Promise<void> {
    try {
      if (customerName === 'Facebook User') {
        console.log(`⏭️ Preskakujem generického zákazníka: ${customerName}`);
        return;
      }

      // Zavolaj User Profile API priamo
      const profile = await this.getUserProfileDirect(psid, accessToken);
      
      if (profile && profile.profile_pic) {
        // Aktualizujem zákazníka v databáze
        const existingCustomer = await storage.getCustomerByPsid(psid, this.TENANT_ID);
        if (existingCustomer) {
          await storage.updateCustomer(existingCustomer.id, {
            profilePicUrl: profile.profile_pic
          }, this.TENANT_ID);
          
          console.log(`📷 Nová fotka cez User Profile API: ${customerName} -> ${profile.profile_pic}`);
        }
      }
    } catch (error) {
      console.log(`⚠️ User Profile API chyba pre ${psid}: ${error}`);
    }
  }

  /**
   * Získa profil používateľa priamo cez User Profile API  
   */
  private async getUserProfileDirect(psid: string, accessToken: string): Promise<any> {
    try {
      const url = `https://graph.facebook.com/v2.6/${psid}`;
      
      // Vygeneruj appsecret_proof pre bezpečnosť
      const appsecretProof = await this.generateAppSecretProof(accessToken);
      
      const params = new URLSearchParams({
        fields: 'first_name,last_name,profile_pic',
        access_token: accessToken,
        appsecret_proof: appsecretProof
      });

      const response = await fetch(`${url}?${params}`);
      const data = await response.json();

      if (data.error) {
        throw new Error(`Facebook API error: ${data.error.message}`);
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Získa status polling systému
   */
  getStatus(): { isRunning: boolean; lastPollTime: Date; interval: number } {
    return {
      isRunning: this.isRunning,
      lastPollTime: this.lastPollTime,
      interval: this.POLL_INTERVAL
    };
  }
}

// Singleton instance
export const facebookPolling = new FacebookPollingService();

// Auto-start polling systém pri štarte servera
if (process.env.NODE_ENV === 'development') {
  console.log('🔄 Auto-spúšťam Facebook Polling v development mode');
  setTimeout(() => {
    facebookPolling.start();
  }, 5000); // Počkáme 5 sekúnd aby sa server úplne načítal
}