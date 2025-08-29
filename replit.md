# Overview

NEXUS is a multi-tenant SaaS live commerce platform that enables real-time social media sales management. The platform allows users to conduct live streams on social platforms (Facebook, Instagram, TikTok) while managing product catalogs, processing orders, and communicating with customers all from a unified interface. The system facilitates converting social media comments into actual orders, tracking inventory, and providing analytics for live commerce operations.

# User Preferences

Preferred communication style: Simple, everyday language (Slovak).

# Project Structure

## Business Model
- Multi-tenant SaaS platform with €30/month subscription for tenant admins
- Super Admin (platform owner) gets free access and full visibility
- Tenant Admins pay monthly and see only their data
- End Customers are buyers (no direct platform access)

## Authentication & Authorization
- Replit Auth integration with role-based access control
- Session management via PostgreSQL storage 
- Two user roles: super_admin (platform owner) and tenant_admin (paying customers)
- Complete tenant data isolation - each tenant sees only their data

## Revenue Model
- €30/month per tenant with no usage limits initially
- Centralized Facebook API control (owner maintains tokens)
- Custom payment integration planned (comgate/sum up, not Stripe)

# System Architecture

## Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool and development server. The application follows a component-based architecture with a clear separation of concerns.

**UI System**: Built on shadcn/ui components with Radix UI primitives, providing a consistent design system. Uses Tailwind CSS for styling with custom CSS variables for theming and dark mode support.

**Routing**: Implements client-side routing using Wouter, a lightweight React router. The application has dedicated pages for dashboard, products, orders, customers, live streams, and messages.

**State Management**: Uses TanStack Query (React Query) for server state management, data fetching, caching, and synchronization. Local component state is managed with React hooks.

**Form Handling**: React Hook Form with Zod schema validation for type-safe form processing and validation.

## Backend Architecture

**Server Framework**: Express.js with TypeScript, providing a RESTful API architecture. The server handles HTTP requests, middleware processing, and error handling.

**Database Layer**: Uses Drizzle ORM with PostgreSQL (via Neon serverless) for type-safe database operations. Database schema is defined in TypeScript with proper relationships between entities.

**API Design**: RESTful endpoints following conventional HTTP methods (GET, POST, PUT, DELETE) with proper status codes and JSON responses. API routes are organized by resource type (products, orders, customers, etc.).

**Development Setup**: Vite integration for hot module replacement in development, with separate build processes for client and server code.

## Data Storage Solutions

**Primary Database**: PostgreSQL via Neon serverless connection, providing scalable cloud-based database hosting.

**ORM**: Drizzle ORM chosen for type safety, excellent TypeScript integration, and lightweight footprint compared to alternatives like Prisma.

**Schema Design**: Relational database structure with tables for users, products, customers, orders, live streams, social comments, and messages. Foreign key relationships maintain data integrity.

**Migration Management**: Drizzle Kit handles database migrations with version control and schema evolution.

## Authentication and Authorization

**Authentication Provider**: Replit Auth with OpenID Connect integration for secure user login/logout flow.

**Session Management**: PostgreSQL-backed session storage via connect-pg-simple for persistent sessions across server restarts.

**Authorization Model**: 
- Role-based access control with super_admin and tenant_admin roles
- First registered user automatically becomes super_admin (platform owner)
- Subsequent users default to tenant_admin role with tenant assignment
- Complete API route protection with tenant context middleware

**Security Features**:
- JWT token management with automatic refresh
- Tenant data isolation at database level
- Protected API endpoints with authentication validation
- Session-based user context with role verification

## External Dependencies

**UI Components**: Extensive use of Radix UI primitives for accessible, unstyled components that form the foundation of the design system.

**Styling**: Tailwind CSS for utility-first styling approach with custom configuration for consistent theming.

**Development Tools**: 
- TypeScript for type safety across the entire stack
- ESBuild for fast production builds
- Vite for development server and hot reloading
- Replit-specific plugins for development environment integration

**Date Handling**: date-fns library for date manipulation and formatting.

**Validation**: Zod for runtime type validation and schema definition, integrated with both Drizzle ORM and React Hook Form.

**Charts and Visualization**: Recharts library for data visualization components in the analytics dashboard.

**Icons**: Lucide React for consistent iconography throughout the application.