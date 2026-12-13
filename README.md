# HeyJordy CX Engine

A multi-tenant customer support platform where an AI agent answers customer conversations, automation workflows handle the routine steps, and a dashboard shows what happened.

## What it does

| Area | What's built |
|---|---|
| **Conversations** | A messaging inbox. Each customer message gets an AI reply (GPT-4o) that uses the conversation history as context. Conversations move through active, pending and closed. |
| **Workflow automation** | A workflow builder with five trigger types: message received, conversation started, keyword match, scheduled and manual. Ships with starter templates (Welcome Message, Auto-Response, Business Hours). |
| **Channels** | Channel setup for web chat, email, WhatsApp and SMS, with a connection test and an on/off toggle per channel. |
| **Webhooks** | Outbound webhooks for platform events, with signing secrets, a test-send button, secret rotation and a delivery log. |
| **Analytics** | Conversation volume, response times, channel breakdown and workflow performance, with CSV export. |
| **Billing** | Stripe subscriptions across four plans, with checkout, a customer portal and a webhook handler that keeps subscription status in sync. |
| **Admin** | Role-based access (user, admin, super admin), user and tenant management, and a system-wide workflow view. |

## How it's put together

```
client/   React + TypeScript + Vite, Tailwind CSS, shadcn/ui, TanStack Query, Wouter
server/   Express + TypeScript: routes.ts (API), storage.ts (data access),
          stripe.ts (billing), replitAuth.ts (OpenID Connect login)
shared/   schema.ts: Drizzle ORM schema shared by client and server
```

**Data model (PostgreSQL, 12 tables):** users, tenants, conversations, messages, workflows, workflow templates, analytics events, AI memory, subscriptions, webhooks, webhook deliveries, channels.

Every API route except the public plan list and Stripe's webhook endpoint sits behind authentication, and admin routes add a role check.

## Status

A prototype, not a production service.

- The channel connection test is simulated. Web chat works inside the app; email, WhatsApp and SMS are configured in the UI but are not connected to live providers.
- Part of the analytics view (the hourly activity pattern) is generated sample data.
- Login uses Replit Auth, so the app runs as-is only on Replit. Running it elsewhere means swapping in another OpenID Connect provider.

## Run it

Requires Node.js 18+ and a PostgreSQL database.

```bash
npm install
npm run db:push   # create the tables
npm run dev       # start the app on the port in PORT
```

Environment variables:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Signs login sessions |
| `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL` | OpenAI-compatible endpoint for AI replies |
| `REPL_ID`, `ISSUER_URL` | Replit Auth |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe billing |
| `STRIPE_STARTER_PRICE_ID`, `STRIPE_PRO_PRICE_ID`, `STRIPE_ENTERPRISE_PRICE_ID` | Stripe price IDs for the paid plans |
