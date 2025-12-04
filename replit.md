# HeyJordy CX Engine

## Overview
HeyJordy is a multi-tenant, AI-powered Customer Experience (CX) platform designed for SMBs to Enterprises. It provides automated customer support through intelligent conversations, workflow automation, and comprehensive analytics.

## Tech Stack
- **Frontend:** React with TypeScript, Vite, TailwindCSS, shadcn/ui
- **Backend:** Express.js with TypeScript
- **Database:** PostgreSQL with Drizzle ORM
- **AI:** OpenAI GPT-4o via Replit AI Integrations
- **Authentication:** Replit Auth (OpenID Connect)

## Project Structure

```
├── client/                     # Frontend React application
│   ├── src/
│   │   ├── components/         # UI components
│   │   │   ├── ui/             # shadcn/ui components
│   │   │   ├── app-sidebar.tsx # Main navigation sidebar
│   │   │   ├── theme-provider.tsx
│   │   │   └── theme-toggle.tsx
│   │   ├── hooks/              # Custom React hooks
│   │   │   └── useAuth.ts      # Authentication hook
│   │   ├── lib/                # Utilities
│   │   │   ├── authUtils.ts    # Auth error handling
│   │   │   └── queryClient.ts  # TanStack Query client
│   │   ├── pages/              # Route pages
│   │   │   ├── landing.tsx     # Public landing page
│   │   │   ├── dashboard.tsx   # Main dashboard
│   │   │   ├── conversations.tsx # Messaging interface
│   │   │   ├── workflows.tsx   # Workflow builder
│   │   │   ├── analytics.tsx   # Analytics dashboard
│   │   │   ├── account.tsx     # Account settings
│   │   │   ├── admin.tsx       # Admin panel
│   │   │   └── not-found.tsx   # 404 page
│   │   ├── App.tsx             # Main app with routing
│   │   └── index.css           # Global styles with theme
│   └── index.html
├── server/                     # Backend Express application
│   ├── index.ts                # Server entry point
│   ├── routes.ts               # API routes
│   ├── storage.ts              # Database operations
│   ├── db.ts                   # Drizzle database connection
│   ├── replitAuth.ts           # Replit Auth setup
│   └── vite.ts                 # Vite dev server
├── shared/                     # Shared types and schemas
│   └── schema.ts               # Drizzle ORM schema
└── design_guidelines.md        # Design system documentation
```

## Key Features

### 1. Multi-Tenant Authentication
- Replit Auth for secure login (Google, GitHub, Apple, email)
- Role-based access control (user, admin, super_admin)
- Session management with PostgreSQL

### 2. Conversations (Messaging)
- Real-time messaging interface
- AI-powered responses using GPT-4o
- Conversation status tracking (active, pending, closed)
- Multi-channel support (web, email, etc.)

### 3. Workflow Automation
- Visual workflow builder
- Multiple trigger types: message_received, conversation_started, keyword_match, scheduled, manual
- Workflow templates for quick setup
- Execution tracking and analytics

### 4. Analytics Dashboard
- Conversation metrics
- Response time tracking
- Channel breakdown
- Workflow performance
- Customer satisfaction metrics

### 5. Admin Panel
- User management across tenants
- Tenant overview
- System-wide workflow monitoring
- Role management

## Database Schema

Key tables:
- `users` - User accounts with role management
- `tenants` - Multi-tenant organizations
- `conversations` - Customer conversations
- `messages` - Individual messages in conversations
- `workflows` - Automation workflows
- `workflow_templates` - Pre-built workflow templates
- `analytics_events` - Event tracking
- `ai_memory` - Conversation context storage
- `sessions` - Auth session storage

## API Endpoints

### Auth
- `GET /api/login` - Initiate login flow
- `GET /api/callback` - OAuth callback
- `GET /api/logout` - Logout
- `GET /api/auth/user` - Get current user
- `PATCH /api/auth/user` - Update user profile

### Conversations
- `GET /api/conversations` - List conversations
- `GET /api/conversations/:id` - Get conversation with messages
- `POST /api/conversations` - Create conversation
- `PATCH /api/conversations/:id` - Update conversation
- `POST /api/conversations/:id/messages` - Send message (with AI response)

### Workflows
- `GET /api/workflows` - List workflows
- `GET /api/workflows/:id` - Get workflow
- `POST /api/workflows` - Create workflow
- `PATCH /api/workflows/:id` - Update workflow
- `DELETE /api/workflows/:id` - Delete workflow
- `GET /api/workflow-templates` - List templates

### Analytics
- `GET /api/analytics` - Get analytics data

### Admin
- `GET /api/admin/stats` - System statistics
- `GET /api/admin/users` - All users
- `PATCH /api/admin/users/:id` - Update user role
- `GET /api/admin/tenants` - All tenants
- `GET /api/admin/workflows` - All workflows

## Design System

The application follows Material Design with Linear-inspired refinements:
- **Typography:** Inter (UI), JetBrains Mono (code)
- **Colors:** Professional blue primary, neutral grays
- **Components:** shadcn/ui with custom styling
- **Theme:** Light/Dark mode support

See `design_guidelines.md` for detailed design specifications.

## Running the Application

```bash
npm run dev          # Start development server
npm run db:push      # Push database schema changes
npm run build        # Build for production
```

## Environment Variables

Managed through Replit:
- `DATABASE_URL` - PostgreSQL connection
- `SESSION_SECRET` - Session encryption
- `AI_INTEGRATIONS_OPENAI_*` - OpenAI API (auto-configured)
