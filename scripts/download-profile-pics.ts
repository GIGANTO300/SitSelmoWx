import { db } from '../server/db';
import { customers } from '../shared/schema';
import { eq, isNotNull } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import https from 'https';

// Funkcia na stiahnutie fotky z URL
async function downloadImage(url: string, filePath: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filePath);
    
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        console.log(`❌ Chyba pri sťahovaní ${url}: ${response.statusCode}`);
        resolve(false);
        return;
      }
      
      response.pipe(file);
      
      file.on('finish', () => {
        file.close();
        resolve(true);
      });
      
      file.on('error', (err) => {
        fs.unlink(filePath, () => {}); // Vymaž neúplný súbor
        resolve(false);
      });
    }).on('error', (err) => {
      resolve(false);
    });
  });
}

async function downloadAllProfilePics() {
  console.log('🖼️ Začínam sťahovanie profilových fotiek...');
  
  // Získaj všetkých zákazníkov s profile_pic_url
  const customersWithPics = await db
    .select()
    .from(customers)
    .where(isNotNull(customers.profilePicUrl));
  
  console.log(`📊 Nájdených ${customersWithPics.length} zákazníkov s fotkami`);
  
  let downloadedCount = 0;
  let skippedCount = 0;
  
  for (const customer of customersWithPics) {
    if (!customer.profilePicUrl) continue;
    
    // Vytvor názov súboru z PSID
    const fileName = `${customer.psid}.jpg`;
    const localPath = path.join('public', 'profile-pics', fileName);
    const webPath = `/profile-pics/${fileName}`;
    
    // Skontroluj či súbor už existuje
    if (fs.existsSync(localPath)) {
      console.log(`⏭️ Preskakujem ${customer.name} - fotka už existuje`);
      
      // Aktualizuj databázu na lokálnu cestu ak ešte nie je
      if (customer.profilePicUrl !== webPath) {
        await db
          .update(customers)
          .set({ profilePicUrl: webPath })
          .where(eq(customers.id, customer.id));
      }
      
      skippedCount++;
      continue;
    }
    
    // Pridaj access token k URL
    const urlWithToken = customer.profilePicUrl.includes('access_token=') 
      ? customer.profilePicUrl 
      : `${customer.profilePicUrl}&access_token=EAAPQGGfZB7r0BO4l6tZAEoZCTxDqLRhZBcJcZBjLi6FYNksGpAFRZB4ZAHZB7r0BOy4ZAKl1uGKESwZB4Tt0Qw1vZCdlWZCRnMSPXBqDZCJz4bIRQQe8ZCxQwgDqIg7CZCFvqr8FYdwvmA2Xc0EZAkr9`;
    
    console.log(`📥 Sťahujem fotku pre ${customer.name}...`);
    
    const success = await downloadImage(urlWithToken, localPath);
    
    if (success) {
      // Aktualizuj databázu s lokálnou cestou
      await db
        .update(customers)
        .set({ profilePicUrl: webPath })
        .where(eq(customers.id, customer.id));
      
      console.log(`✅ Uložené: ${customer.name} -> ${webPath}`);
      downloadedCount++;
    } else {
      console.log(`❌ Chyba pri sťahovaní fotky pre ${customer.name}`);
    }
    
    // Krátka pauza medzi sťahovaním
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  console.log(`\n🎉 Hotovo!`);
  console.log(`📥 Stiahnuté: ${downloadedCount} fotiek`);
  console.log(`⏭️ Preskočené: ${skippedCount} fotiek`);
  console.log(`💾 Fotky uložené v: public/profile-pics/`);
}

// Spusti script
downloadAllProfilePics().catch(console.error);