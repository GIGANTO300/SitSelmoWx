import type { RequestHandler } from "express";
import { storage } from "./storage";

// Extend Express Request to include tenant context
declare global {
  namespace Express {
    interface Request {
      tenantId?: string | null;
      userRole?: 'super_admin' | 'tenant_admin';
    }
  }
}

/**
 * Middleware to add tenant context to requests
 * Sets req.tenantId and req.userRole based on authenticated user
 */
export const tenantContext: RequestHandler = async (req, res, next) => {
  try {
    console.log('📋 tenantContext middleware start');
    console.log('🔑 req.isAuthenticated():', req.isAuthenticated?.());
    console.log('👤 req.user:', req.user);
    
    // In development mode, req.isAuthenticated might not be available
    const isAuth = process.env.NODE_ENV === 'development' ? !!req.user : req.isAuthenticated?.();
    
    if (!isAuth || !req.user) {
      console.log('❌ tenantContext: Not authenticated');
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = (req.user as any)?.claims?.sub;
    console.log('👤 tenantContext: User ID:', userId);
    if (!userId) {
      console.log('❌ tenantContext: Invalid user session');
      return res.status(401).json({ message: "Invalid user session" });
    }

    // Get user from database to check role and tenant
    console.log('📋 tenantContext: Getting user from database...');
    let user = await storage.getUser(userId);
    console.log('👤 tenantContext: User from DB:', user);
    
    // Development mode - create mock user if needed
    if (!user && process.env.NODE_ENV === 'development' && userId === 'test-super-admin') {
      console.log('🔧 tenantContext: Using development mock user');
      user = {
        id: 'test-super-admin',
        email: 'test@nexus.com',
        firstName: 'Test',
        lastName: 'User',
        profileImageUrl: null,
        role: 'super_admin',
        tenantId: 'demo-tenant-1',
        createdAt: new Date(),
        updatedAt: new Date()
      };
    }
    
    if (!user) {
      console.log('❌ tenantContext: User not found in database');
      return res.status(401).json({ message: "User not found" });
    }

    // Set tenant context based on user role
    req.userRole = user.role as 'super_admin' | 'tenant_admin';
    
    if (user.role === 'super_admin') {
      // Super admin can access all tenants - tenantId will be null or from query/body
      req.tenantId = null;
    } else if (user.role === 'tenant_admin') {
      // Tenant admin can only access their own tenant
      req.tenantId = user.tenantId;
      
      if (!req.tenantId) {
        return res.status(403).json({ message: "Tenant admin without assigned tenant" });
      }
    } else {
      return res.status(403).json({ message: "Invalid user role" });
    }

    next();
  } catch (error) {
    console.error('Error in tenant context middleware:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Simple middleware to set user role without tenant restrictions
 * Use this for endpoints that need to handle both super admin and tenant admin
 */
export const setUserRole: RequestHandler = async (req, res, next) => {
  try {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = (req.user as any)?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Invalid user session" });
    }

    // Get user from database to check role
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    // Set user role and tenant context
    req.userRole = user.role as 'super_admin' | 'tenant_admin';
    req.tenantId = user.tenantId; // Will be null for super admin

    next();
  } catch (error) {
    console.error('Error in setUserRole middleware:', error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Middleware for super admin only routes
 */
export const requireSuperAdmin: RequestHandler = async (req, res, next) => {
  if (req.userRole !== 'super_admin') {
    return res.status(403).json({ message: "Super admin access required" });
  }
  next();
};

/**
 * Helper function to get tenantId for database operations
 * For super admin, can use query param or throw error if required
 * For tenant admin, always returns their assigned tenantId
 */
export function getTenantId(req: any): string {
  if (req.userRole === 'super_admin') {
    // Super admin must specify tenant via query param for tenant-specific operations
    const tenantId = req.query.tenantId as string;
    if (!tenantId) {
      // For demo/development, use default tenant
      if (process.env.NODE_ENV === 'development') {
        return 'demo-tenant';
      }
      throw new Error("Super admin must specify tenantId query parameter");
    }
    return tenantId;
  } else {
    // Tenant admin always uses their assigned tenant
    if (!req.tenantId) {
      throw new Error("Tenant admin without assigned tenant");
    }
    return req.tenantId;
  }
}

/**
 * Helper function for operations that can access all tenants (super admin only)
 * Returns null for super admin (all tenants), tenantId for tenant admin
 */
export function getTenantIdOrNull(req: any): string | null {
  if (req.userRole === 'super_admin') {
    // Super admin can access all tenants or specify one
    return (req.query.tenantId as string) || null;
  } else {
    // Tenant admin always uses their assigned tenant
    return req.tenantId || null;
  }
}