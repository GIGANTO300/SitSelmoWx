# Overview

Selmo is a live commerce dashboard application that enables real-time social media sales management. The platform allows users to conduct live streams on social platforms (Facebook, Instagram, TikTok) while managing product catalogs, processing orders, and communicating with customers all from a unified interface. The system facilitates converting social media comments into actual orders, tracking inventory, and providing analytics for live commerce operations.

# User Preferences

Preferred communication style: Simple, everyday language.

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

**Session Management**: Uses connect-pg-simple for PostgreSQL-backed session storage, providing persistent user sessions across server restarts.

**Security**: Basic authentication structure in place with user table and password handling (implementation details to be completed).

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