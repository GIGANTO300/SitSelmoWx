/**
 * Bulk Update Profile Pictures Script
 * Stiahne profilové fotky pre všetkých zákazníkov ktorí ich nemajú
 */

import { db } from '../server/db';
import { facebookAPI } from '../server/facebook-api';
import { sql } from 'drizzle-orm';

async function updateProfilePictures() {
  console.log('🖼️ Spúšťam hromadnú aktualizáciu profilových fotiek...');
  
  try {
    // Získať všetkých zákazníkov bez fotiek ktorí majú reálne meno
    const customersResult = await db.execute(sql`
      SELECT id, name, psid 
      FROM customers 
      WHERE (profile_pic_url IS NULL OR profile_pic_url = '')
        AND name NOT LIKE 'Messenger User%' 
        AND name NOT LIKE 'Facebook User%'
        AND name NOT LIKE 'Giganto%'
        AND psid IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 30
    `);
    
    const customers = customersResult.rows;
    console.log(`📊 Nájdených ${customers.length} zákazníkov bez fotiek`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < customers.length; i++) {
      const customer = customers[i];
      console.log(`🔄 ${i + 1}/${customers.length}: ${customer.name}...`);
      
      try {
        const profile = await facebookAPI.getUserProfile(
          customer.psid, 
          '103642906029873', 
          'test-super-admin'
        );
        
        if (profile.picture?.data?.url) {
          await db.execute(sql`
            UPDATE customers 
            SET profile_pic_url = ${profile.picture.data.url}
            WHERE psid = ${customer.psid}
          `);
          
          console.log(`✅ ${customer.name}: ${profile.picture.data.url}`);
          successCount++;
        } else {
          console.log(`⚠️ ${customer.name}: Žiadna fotka`);
        }
      } catch (error: any) {
        console.log(`❌ ${customer.name}: Chyba - ${error.message}`);
        errorCount++;
      }
      
      // Rate limiting - čakaj 300ms medzi volaniami
      await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    console.log(`\n🎉 HOTOVO!`);
    console.log(`✅ Úspešných: ${successCount}`);
    console.log(`❌ Chýb: ${errorCount}`);
    console.log(`📊 Celkovo spracovaných: ${customers.length}`);
    
  } catch (error) {
    console.error('💥 Kritická chyba:', error);
  }
  
  process.exit(0);
}

updateProfilePictures();