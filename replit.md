# Replit.md - Sistema de Gestão de Fisioterapia

## Overview

This is a professional physiotherapy clinic management system built as a full-stack web application. The system enables healthcare providers to manage patient records, schedule appointments, add clinical notes, and securely store patient documents. It's designed with a focus on clinical clarity, efficient workflows, and HIPAA-compliant data handling.

**Core Features:**
- Multi-therapist support with data isolation
- Patient management (CRUD operations with medical information)
- Appointment scheduling with calendar views
- Clinical notes/comments system
- Secure file storage for patient and appointment documents
- User authentication via Replit Auth with session-based authorization

**Tech Stack:**
- Frontend: React with TypeScript, Vite
- Backend: Express.js with TypeScript
- Database: PostgreSQL via Neon serverless
- ORM: Drizzle
- UI: shadcn/ui components with Tailwind CSS
- File Storage: Google Cloud Storage (via Replit Object Storage)
- Authentication: OpenID Connect (Replit Auth)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System:**
- React 18+ with TypeScript for type safety
- Vite as the build tool and development server
- Wouter for lightweight client-side routing
- TanStack Query (React Query) for server state management and caching

**UI Component Strategy:**
- shadcn/ui component library (Radix UI primitives) for accessible, customizable components
- Tailwind CSS for styling with custom design tokens
- Material Design-inspired approach for clinical clarity
- Responsive grid layouts: sidebar (256px fixed) + flex main content area
- Mobile-first responsive design with breakpoints for tablet/desktop

**State Management:**
- React Query handles all server state (patients, appointments, comments, files)
- Local React state for UI concerns (modals, forms)
- Form state managed by react-hook-form with Zod validation
- No global state management library needed due to React Query caching

**Key Design Patterns:**
- Custom hooks for auth (`useAuth`) and common UI patterns
- Form validation using Zod schemas shared with backend
- Optimistic updates via React Query mutations
- Toast notifications for user feedback

### Backend Architecture

**Server Framework:**
- Express.js with TypeScript
- Custom middleware for request logging and JSON parsing
- Session-based authentication with PostgreSQL session store
- RESTful API design pattern

**Database Layer:**
- Drizzle ORM for type-safe database queries
- PostgreSQL via Neon serverless (WebSocket connection)
- Schema-first approach with shared TypeScript types between client/server
- Tables: users, sessions, patients, appointments, comments, files

**Authentication & Authorization System:**
- OpenID Connect (OIDC) via Replit Auth
- Passport.js strategy for authentication flow
- Session management using connect-pg-simple
- Protected routes with `isAuthenticated` middleware
- Multi-therapist access control: each therapist can only access their own patients' data
- Server-side authorization checks on all patient/appointment/comment/file operations
- therapistId derived from authenticated session (never trusted from client)

**File Storage Architecture:**
- Google Cloud Storage integration via Replit Object Storage sidecar
- Custom ACL (Access Control List) system for document permissions
- Owner-based access control with support for public/private visibility
- Signed URLs for secure file downloads
- ObjectUploader component handles client-side uploads

**API Structure:**
- `/api/auth/*` - Authentication endpoints (login, logout, user info)
- `/api/patients/*` - Patient CRUD operations
- `/api/appointments/*` - Appointment scheduling and management
- `/api/comments/*` - Clinical notes per patient
- `/api/files/*` - File upload/download with access control
- `/api/object-storage/*` - Object storage operations (upload URLs, downloads)

**Data Validation:**
- Zod schemas defined in `shared/schema.ts`
- Validation on both client and server
- Type safety through shared schema exports

### Database Schema Design

**Core Tables:**

1. **users** - User accounts (clinicians)
   - id, email, firstName, lastName, profileImageUrl
   - Timestamps for creation and updates

2. **patients** - Patient records
   - id, therapistId (FK), name, email, phone, dateOfBirth, address
   - medicalInfo (text), notes (text), status (active/inactive)
   - Timestamps for audit trail
   - Each patient belongs to one therapist

3. **appointments** - Scheduled appointments
   - id, patientId (FK), therapistId (FK), dateTime, duration, type, status
   - notes for appointment-specific information
   - Each appointment belongs to one therapist and one patient

4. **comments** - Clinical notes timeline
   - id, patientId (FK), userId (FK), content, timestamp
   - Supports threaded clinical observations

5. **files** - Document metadata
   - id, patientId (FK), appointmentId (FK, optional), userId (FK), fileName, fileType, fileSize, objectPath
   - Tracks uploaded medical documents per patient
   - Can be associated with specific appointments for appointment-level attachments
   - Cascade delete when patient or appointment is deleted

6. **sessions** - Authentication sessions
   - sid (session ID), sess (JSON), expire
   - Required for Replit Auth integration

**Relationships:**
- One-to-many: Therapist (User) → Patients, Appointments
- One-to-many: Patient → Appointments, Comments, Files
- One-to-many (optional): Appointment → Files
- Foreign key constraints ensure referential integrity
- Cascade delete for patient-related data
- Timestamps on all tables for audit compliance

**Access Control Model:**
- Each patient record has a therapistId that identifies the owning therapist
- Each appointment has a therapistId for direct ownership verification
- All GET/POST/PUT/DELETE operations validate therapist ownership
- Server-side validation ensures therapists can only access their own data
- Frontend forms don't send therapistId - server derives it from session
- 403 Forbidden returned when accessing other therapists' data

**Security Hardening (November 2025):**
- **PUT /api/patients/:id** - Strips therapistId from request body before validation to prevent ownership reassignment
- **PUT /api/appointments/:id** - Strips therapistId from request body AND validates new patientId ownership when changed
- All mutation endpoints derive therapistId exclusively from authenticated session
- Client-supplied ownership fields are explicitly removed before database operations
- Cross-therapist reassignment attempts return 403 Forbidden
- Verified through comprehensive E2E testing with multi-therapist scenarios

### Development Workflow

**Environment Setup:**
- `DATABASE_URL` required for Neon PostgreSQL connection
- `SESSION_SECRET` for secure session management
- `ISSUER_URL` and `REPL_ID` for Replit Auth
- Google Cloud credentials auto-configured via Replit sidecar

**Development Scripts:**
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production (Vite + esbuild)
- `npm run start` - Run production build
- `npm run db:push` - Push schema changes to database
- `npm run check` - TypeScript type checking

**Code Organization:**
- `/client` - React frontend (src/, index.html)
- `/server` - Express backend (routes, auth, storage)
- `/shared` - Shared TypeScript types and schemas
- `/migrations` - Database migration files (Drizzle)

## External Dependencies

### Database
- **Neon PostgreSQL** - Serverless PostgreSQL database
  - WebSocket connection via @neondatabase/serverless
  - Managed via DATABASE_URL environment variable
  - Automatic connection pooling

### Authentication
- **Replit Auth (OpenID Connect)** - User authentication provider
  - OIDC discovery endpoint
  - Session-based authentication
  - Automatic token refresh
  - Profile data (email, name, avatar)

### File Storage
- **Google Cloud Storage** - Object storage via Replit sidecar
  - External account authentication through sidecar endpoint
  - Bucket access for file uploads/downloads
  - Custom ACL implementation for access control
  - Integration via @google-cloud/storage SDK

### UI Component Libraries
- **Radix UI** - Headless accessible component primitives
  - Dialog, Dropdown, Select, Toast, Tabs, etc.
  - Full keyboard navigation support
  - ARIA-compliant implementations

### Additional Services
- **Google Fonts** - Inter (primary) and JetBrains Mono (monospace)
- **Uppy** - File upload widget (@uppy/core, @uppy/dashboard, @uppy/react)
  - Handles drag-drop, progress tracking
  - S3-compatible uploads via @uppy/aws-s3

### Development Tools
- **Vite** - Build tool with HMR, optimized for React
- **Drizzle Kit** - Schema migrations and database push
- **TypeScript** - Type safety across entire stack
- **Tailwind CSS** - Utility-first styling framework
- **Zod** - Runtime type validation and schema definition