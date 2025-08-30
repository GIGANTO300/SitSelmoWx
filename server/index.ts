import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, async () => {
    log(`serving on port ${port}`);
    
    // Auto-update Facebook User profiles after startup
    setTimeout(async () => {
      try {
        log("🔄 Starting automatic profile update...");
        const { storage } = await import("./database-storage");
        
        // Get all messenger customers with "Facebook User" names for super admin tenant
        const customers = await storage.getCustomersBySource("messenger", "test-super-admin");
        const facebookUserCustomers = customers.filter(c => c.name === "Facebook User");
        
        log(`📊 Found ${facebookUserCustomers.length} customers to update`);
        
        if (facebookUserCustomers.length === 0) {
          log("✅ No Facebook User customers found to update");
          return;
        }
        
        let successCount = 0;
        
        for (const customer of facebookUserCustomers.slice(0, 10)) { // Limit to first 10
          if (!customer.psid || !customer.psid.match(/^\d+$/)) continue;
          
          try {
            const profileResponse = await fetch(`https://graph.facebook.com/v23.0/${customer.psid}?fields=first_name,last_name,profile_pic&access_token=EAAS5NB7sNgUBOZCY5TdtvZBY6uDsZAXoskHVO8twbrWvd0LFGZBrnw47b6noqBTfYFXcRsz4crn8V1RZCfZART34PLqdwvAPZAOaw7StAiM6mWhl7AmaY99nkn2WwjXdEUNvZA5ncR3CEw63eQ3JphowuITNrhl2h3yRZA3kdw1ZAa5eR1b9IW8sbXT6do2XoQZBs0ZD&appsecret_proof=52c788560d32a0449e15eb2ce1770c4df22f5f2eb91b9991590cf15993665ce3`);
            
            if (profileResponse.ok) {
              const profileData = await profileResponse.json();
              
              let newName = customer.name;
              if (profileData.first_name) {
                newName = profileData.last_name 
                  ? `${profileData.first_name} ${profileData.last_name}`
                  : profileData.first_name;
              }
              
              if (newName !== "Facebook User") {
                await storage.updateCustomer(customer.id, {
                  name: newName,
                  profilePicUrl: profileData.profile_pic || customer.profilePicUrl,
                }, "test-super-admin");
                
                successCount++;
                log(`✅ Updated ${customer.psid}: ${newName}`);
              }
            }
            
            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 300));
            
          } catch (error) {
            log(`❌ Error updating ${customer.psid}:`, String(error));
          }
        }
        
        log(`🎯 Auto-update complete: ${successCount} customers updated`);
        
      } catch (error) {
        log("❌ Auto-update error:", String(error));
      }
    }, 5000); // Wait 5 seconds after server start
  });
})();
