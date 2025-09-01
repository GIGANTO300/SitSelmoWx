/**
 * Skript na opravu starých Facebook profilových fotiek
 * Nahradí staré graph.facebook.com URL-ky novými platform-lookaside.fbsbx.com
 */

import { db } from '../server/db';
import { sql } from 'drizzle-orm';
import { createHmac } from 'crypto';

const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const APP_SECRET = process.env.APP_SECRET;

if (!PAGE_ACCESS_TOKEN || !APP_SECRET) {
  console.error('❌ Chýbajú premenné prostredia: PAGE_ACCESS_TOKEN alebo APP_SECRET');
  process.exit(1);
}

function generateAppSecretProof(accessToken: string): string {
  try {
    const hmac = createHmac('sha256', APP_SECRET!);
    hmac.update(accessToken);
    return hmac.digest('hex');
  } catch (error) {
    console.error('❌ Chyba pri generovaní appsecret_proof:', error);
    return '';
  }
}

async function fixOldProfilePictures() {
  try {
    console.log('🔧 Opravujem staré Facebook fotky...');
    
    // Nájdi zákazníkov so starými graph.facebook.com URL-kami
    const customersResult = await db.execute(sql`
      SELECT id, name, psid, profile_pic_url
      FROM customers 
      WHERE profile_pic_url LIKE '%graph.facebook.com%'
        AND name NOT LIKE 'Facebook User%' 
        AND name NOT LIKE 'Messenger User%'
        AND name NOT LIKE 'Giganto%'
        AND psid IS NOT NULL
      ORDER BY updated_at DESC
      LIMIT 50
    `);

    const customers = customersResult.rows;
    console.log(`📊 Nájdených ${customers.length} zákazníkov so starými fotkami`);

    let updated = 0;
    let errors = 0;
    let skipped = 0;

    const appSecretProof = generateAppSecretProof(PAGE_ACCESS_TOKEN);

    for (let i = 0; i < customers.length; i++) {
      const customer = customers[i];
      
      try {
        console.log(`\n🔄 ${i + 1}/${customers.length}: ${customer.name} (${customer.psid})`);
        console.log(`   Stará: ${customer.profile_pic_url?.substring(0, 70)}...`);
        
        // Volaj Facebook User Profile API s appsecret_proof
        const url = `https://graph.facebook.com/v2.6/${customer.psid}?fields=first_name,last_name,profile_pic&access_token=${PAGE_ACCESS_TOKEN}&appsecret_proof=${appSecretProof}`;
        
        const response = await fetch(url);

        if (!response.ok) {
          const errorText = await response.text();
          console.log(`⚠️ API chyba ${response.status}: ${errorText.substring(0, 100)}...`);
          errors++;
          continue;
        }

        const profileData = await response.json();
        
        if (profileData.error) {
          console.log(`⚠️ Facebook error: ${profileData.error.message}`);
          errors++;
          continue;
        }
        
        if (profileData.profile_pic) {
          // Aktualizuj fotku v databáze
          await db.execute(sql`
            UPDATE customers 
            SET profile_pic_url = ${profileData.profile_pic}, updated_at = NOW()
            WHERE psid = ${customer.psid}
          `);
          
          console.log(`   ✅ Nová: ${profileData.profile_pic.substring(0, 70)}...`);
          updated++;
        } else {
          console.log(`   ❌ Žiadna fotka`);
          errors++;
        }

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));

      } catch (error) {
        console.error(`   ❌ Chyba:`, error);
        errors++;
      }
    }

    console.log(`\n🎉 HOTOVO!`);
    console.log(`✅ Aktualizované: ${updated}`);
    console.log(`⏭️ Preskočené: ${skipped}`);
    console.log(`❌ Chyby: ${errors}`);
    console.log(`📧 Celkom: ${customers.length}`);

  } catch (error) {
    console.error('❌ Kritická chyba:', error);
  } finally {
    process.exit(0);
  }
}

fixOldProfilePictures();