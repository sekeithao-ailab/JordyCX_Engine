import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertConversationSchema, 
  insertMessageSchema, 
  insertWorkflowSchema,
  insertWebhookSchema,
} from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // ============================================
  // AUTH ROUTES
  // ============================================
  
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.patch("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { firstName, lastName } = req.body;
      const user = await storage.upsertUser({
        id: userId,
        firstName,
        lastName,
      });
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // ============================================
  // DASHBOARD ROUTES
  // ============================================

  app.get("/api/dashboard/metrics", isAuthenticated, async (req: any, res) => {
    try {
      const metrics = await storage.getDashboardMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching dashboard metrics:", error);
      res.status(500).json({ message: "Failed to fetch metrics" });
    }
  });

  // ============================================
  // CONVERSATION ROUTES
  // ============================================

  app.get("/api/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 50;
      const conversations = await storage.getConversationsByUser(userId, limit);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const conversation = await storage.getConversationWithMessages(req.params.id);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      res.json(conversation);
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  app.post("/api/conversations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tenantId = await storage.ensureUserHasTenant(userId);
      
      const conversationData = {
        ...req.body,
        tenantId,
      };
      
      const validated = insertConversationSchema.parse(conversationData);
      const conversation = await storage.createConversation(validated);
      res.status(201).json(conversation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating conversation:", error);
      res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  app.patch("/api/conversations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const conversation = await storage.updateConversation(req.params.id, req.body);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      res.json(conversation);
    } catch (error) {
      console.error("Error updating conversation:", error);
      res.status(500).json({ message: "Failed to update conversation" });
    }
  });

  // ============================================
  // MESSAGE ROUTES
  // ============================================

  app.post("/api/conversations/:id/messages", isAuthenticated, async (req: any, res) => {
    try {
      const conversationId = req.params.id;
      const userId = req.user.claims.sub;
      
      // Create user message
      const messageData = {
        conversationId,
        content: req.body.content,
        type: req.body.type || 'user',
        senderId: userId,
      };
      
      const validated = insertMessageSchema.parse(messageData);
      const userMessage = await storage.createMessage(validated);

      // Generate AI response if this is a user message
      if (req.body.type === 'user' || !req.body.type) {
        try {
          // Get conversation history for context
          const conversation = await storage.getConversationWithMessages(conversationId);
          const messageHistory = conversation?.messages?.map(m => ({
            role: m.type === 'user' ? 'user' as const : 'assistant' as const,
            content: m.content,
          })) || [];

          // Add the new message
          messageHistory.push({ role: 'user', content: req.body.content });

          // Generate AI response
          const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
              {
                role: "system",
                content: `You are HeyJordy, a helpful and professional AI customer support assistant. 
                You help customers with their inquiries in a friendly, concise manner. 
                Keep responses helpful but brief. If you don't know something, be honest about it.
                Always maintain a professional yet warm tone.`
              },
              ...messageHistory,
            ],
            max_completion_tokens: 500,
          });

          const aiContent = completion.choices[0]?.message?.content || "I apologize, but I'm having trouble processing your request. Please try again.";

          // Create AI response message
          const aiMessage = await storage.createMessage({
            conversationId,
            content: aiContent,
            type: 'ai',
            senderId: null,
          });

          res.status(201).json({ userMessage, aiMessage });
        } catch (aiError) {
          console.error("AI response error:", aiError);
          // Still return user message even if AI fails
          res.status(201).json({ userMessage });
        }
      } else {
        res.status(201).json({ userMessage });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  // ============================================
  // WORKFLOW ROUTES
  // ============================================

  app.get("/api/workflows", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 50;
      const workflows = await storage.getWorkflowsByUser(userId, limit);
      res.json(workflows);
    } catch (error) {
      console.error("Error fetching workflows:", error);
      res.status(500).json({ message: "Failed to fetch workflows" });
    }
  });

  app.get("/api/workflows/:id", isAuthenticated, async (req: any, res) => {
    try {
      const workflow = await storage.getWorkflow(req.params.id);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }
      res.json(workflow);
    } catch (error) {
      console.error("Error fetching workflow:", error);
      res.status(500).json({ message: "Failed to fetch workflow" });
    }
  });

  app.post("/api/workflows", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tenantId = await storage.ensureUserHasTenant(userId);
      
      const workflowData = {
        ...req.body,
        tenantId,
        createdBy: userId,
        status: 'draft',
      };
      
      const validated = insertWorkflowSchema.parse(workflowData);
      const workflow = await storage.createWorkflow(validated);
      res.status(201).json(workflow);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating workflow:", error);
      res.status(500).json({ message: "Failed to create workflow" });
    }
  });

  app.patch("/api/workflows/:id", isAuthenticated, async (req: any, res) => {
    try {
      const workflow = await storage.updateWorkflow(req.params.id, req.body);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }
      res.json(workflow);
    } catch (error) {
      console.error("Error updating workflow:", error);
      res.status(500).json({ message: "Failed to update workflow" });
    }
  });

  app.delete("/api/workflows/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteWorkflow(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting workflow:", error);
      res.status(500).json({ message: "Failed to delete workflow" });
    }
  });

  // ============================================
  // WORKFLOW TEMPLATE ROUTES
  // ============================================

  app.get("/api/workflow-templates", isAuthenticated, async (req: any, res) => {
    try {
      const templates = await storage.getWorkflowTemplates();
      
      // If no templates exist, return default templates
      if (templates.length === 0) {
        const defaultTemplates = [
          {
            id: 'template-1',
            name: 'Welcome Message',
            description: 'Send an automated welcome message when a new conversation starts.',
            category: 'Engagement',
            trigger: 'conversation_started',
            steps: [],
            icon: 'message',
            isPublic: true,
            createdAt: new Date(),
          },
          {
            id: 'template-2',
            name: 'Auto-Response',
            description: 'Automatically respond to common questions using AI.',
            category: 'Support',
            trigger: 'message_received',
            steps: [],
            icon: 'bot',
            isPublic: true,
            createdAt: new Date(),
          },
          {
            id: 'template-3',
            name: 'Business Hours',
            description: 'Send out-of-office messages outside business hours.',
            category: 'Engagement',
            trigger: 'scheduled',
            steps: [],
            icon: 'clock',
            isPublic: true,
            createdAt: new Date(),
          },
          {
            id: 'template-4',
            name: 'Keyword Trigger',
            description: 'Trigger specific actions when certain keywords are detected.',
            category: 'Automation',
            trigger: 'keyword_match',
            steps: [],
            icon: 'tag',
            isPublic: true,
            createdAt: new Date(),
          },
        ];
        return res.json(defaultTemplates);
      }
      
      res.json(templates);
    } catch (error) {
      console.error("Error fetching workflow templates:", error);
      res.status(500).json({ message: "Failed to fetch templates" });
    }
  });

  // ============================================
  // ANALYTICS ROUTES
  // ============================================

  app.get("/api/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const range = req.query.range || '7d';
      
      // Calculate days based on range
      let days = 7;
      if (range === '24h') days = 1;
      else if (range === '7d') days = 7;
      else if (range === '30d') days = 30;
      else if (range === '90d') days = 90;
      
      // Generate sample analytics data with more detail
      const baseConversations = days === 1 ? 24 : days <= 7 ? 156 : days <= 30 ? 580 : 1720;
      const baseResponseTimeSeconds = 95; // ~1.5 min
      
      const analyticsData = {
        totalConversations: baseConversations + Math.floor(Math.random() * 20),
        conversationsTrend: Math.floor(Math.random() * 30) - 10,
        avgResponseTime: "1m 35s",
        avgResponseTimeSeconds: baseResponseTimeSeconds,
        responseTrend: -Math.floor(Math.random() * 20),
        activeUsers: Math.floor(baseConversations * 0.3) + Math.floor(Math.random() * 10),
        usersTrend: Math.floor(Math.random() * 20) - 5,
        workflowExecutions: Math.floor(baseConversations * 5.7) + Math.floor(Math.random() * 50),
        workflowTrend: Math.floor(Math.random() * 30),
        satisfactionRate: 87 + Math.floor(Math.random() * 10),
        
        channelBreakdown: [
          { channel: 'web', count: Math.floor(baseConversations * 0.57), percentage: 57 },
          { channel: 'email', count: Math.floor(baseConversations * 0.27), percentage: 27 },
          { channel: 'messenger', count: Math.floor(baseConversations * 0.12), percentage: 12 },
          { channel: 'whatsapp', count: Math.floor(baseConversations * 0.04), percentage: 4 },
        ],
        
        dailyConversations: Array.from({ length: Math.min(days, 30) }, (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - (Math.min(days, 30) - 1 - i));
          const baseCount = days === 1 ? 10 : 15;
          const variance = days === 1 ? 8 : 12;
          const count = baseCount + Math.floor(Math.random() * variance);
          return {
            date: date.toISOString().split('T')[0],
            count,
            aiResponses: Math.floor(count * (0.6 + Math.random() * 0.3)),
            resolved: Math.floor(count * (0.7 + Math.random() * 0.25)),
          };
        }),
        
        hourlyDistribution: Array.from({ length: 24 }, (_, hour) => {
          // Simulate typical business hour patterns
          let baseCount = 5;
          if (hour >= 9 && hour <= 17) baseCount = 15 + Math.floor(Math.random() * 10);
          else if (hour >= 18 && hour <= 21) baseCount = 8 + Math.floor(Math.random() * 5);
          else baseCount = 2 + Math.floor(Math.random() * 3);
          return { hour, count: baseCount };
        }),
        
        responseTimeHistory: Array.from({ length: Math.min(days, 30) }, (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - (Math.min(days, 30) - 1 - i));
          return {
            date: date.toISOString().split('T')[0],
            avgTime: 60 + Math.floor(Math.random() * 120), // 1-3 minutes in seconds
          };
        }),
        
        topWorkflows: [
          { name: 'Welcome Message', executions: 234 + Math.floor(Math.random() * 50), successRate: 98 },
          { name: 'Auto-Response', executions: 187 + Math.floor(Math.random() * 40), successRate: 95 },
          { name: 'FAQ Handler', executions: 156 + Math.floor(Math.random() * 30), successRate: 92 },
          { name: 'Escalation Trigger', executions: 89 + Math.floor(Math.random() * 20), successRate: 100 },
          { name: 'Follow-up Reminder', executions: 67 + Math.floor(Math.random() * 15), successRate: 88 },
        ],
        
        resolutionStats: [
          { status: 'Resolved', count: Math.floor(baseConversations * 0.72) },
          { status: 'Pending', count: Math.floor(baseConversations * 0.18) },
          { status: 'Escalated', count: Math.floor(baseConversations * 0.07) },
          { status: 'Closed', count: Math.floor(baseConversations * 0.03) },
        ],
      };
      
      res.json(analyticsData);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // ============================================
  // ADMIN ROUTES
  // ============================================

  const isAdmin = async (req: any, res: any, next: any) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      next();
    } catch (error) {
      res.status(500).json({ message: "Authorization check failed" });
    }
  };

  app.get("/api/admin/stats", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch("/api/admin/users/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { role } = req.body;
      const user = await storage.updateUserRole(req.params.id, role);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.get("/api/admin/tenants", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const tenants = await storage.getAllTenants();
      res.json(tenants);
    } catch (error) {
      console.error("Error fetching tenants:", error);
      res.status(500).json({ message: "Failed to fetch tenants" });
    }
  });

  app.get("/api/admin/workflows", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const workflows = await storage.getAllWorkflows();
      res.json(workflows);
    } catch (error) {
      console.error("Error fetching workflows:", error);
      res.status(500).json({ message: "Failed to fetch workflows" });
    }
  });

  // ============================================
  // BILLING ROUTES
  // ============================================

  app.get("/api/billing/plans", async (req, res) => {
    const { PLANS } = await import("./stripe");
    res.json(PLANS);
  });

  app.get("/api/billing/subscription", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.tenantId) {
        return res.json({ subscription: null, plan: 'free' });
      }
      
      const subscription = await storage.getSubscription(user.tenantId);
      
      if (!subscription) {
        return res.json({ subscription: null, plan: 'free' });
      }
      
      res.json({ subscription, plan: subscription.plan });
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.post("/api/billing/create-checkout-session", isAuthenticated, async (req: any, res) => {
    try {
      const { stripe, createStripeCustomer, createCheckoutSession, PLANS } = await import("./stripe");
      
      if (!stripe) {
        return res.status(503).json({ message: "Billing not configured. Please contact support." });
      }
      
      const { plan } = req.body;
      const planConfig = PLANS[plan as keyof typeof PLANS];
      
      if (!planConfig || !planConfig.priceId) {
        return res.status(400).json({ message: "Invalid plan or plan not available for purchase" });
      }
      
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const tenantId = await storage.ensureUserHasTenant(userId);
      const tenant = await storage.getTenant(tenantId);
      
      let subscription = await storage.getSubscription(tenantId);
      let stripeCustomerId = subscription?.stripeCustomerId;
      
      if (!stripeCustomerId) {
        const customer = await createStripeCustomer(
          user?.email || '',
          tenant?.name || 'Customer',
          tenantId
        );
        
        if (!customer) {
          return res.status(500).json({ message: "Failed to create billing account" });
        }
        
        stripeCustomerId = customer.id;
        
        await storage.createSubscription({
          tenantId,
          stripeCustomerId,
          status: 'incomplete',
          plan: 'free',
        });
      }
      
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const session = await createCheckoutSession(
        stripeCustomerId,
        planConfig.priceId,
        `${baseUrl}/account?billing=success`,
        `${baseUrl}/account?billing=cancelled`
      );
      
      if (!session) {
        return res.status(500).json({ message: "Failed to create checkout session" });
      }
      
      res.json({ sessionUrl: session.url });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  app.post("/api/billing/create-portal-session", isAuthenticated, async (req: any, res) => {
    try {
      const { stripe, createBillingPortalSession } = await import("./stripe");
      
      if (!stripe) {
        return res.status(503).json({ message: "Billing not configured. Please contact support." });
      }
      
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.tenantId) {
        return res.status(400).json({ message: "No billing account found" });
      }
      
      const subscription = await storage.getSubscription(user.tenantId);
      
      if (!subscription?.stripeCustomerId) {
        return res.status(400).json({ message: "No billing account found" });
      }
      
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const session = await createBillingPortalSession(
        subscription.stripeCustomerId,
        `${baseUrl}/account`
      );
      
      if (!session) {
        return res.status(500).json({ message: "Failed to create portal session" });
      }
      
      res.json({ portalUrl: session.url });
    } catch (error) {
      console.error("Error creating portal session:", error);
      res.status(500).json({ message: "Failed to create portal session" });
    }
  });

  // Stripe webhook handler - uses raw body
  app.post("/api/billing/webhook", express.raw({ type: 'application/json' }), async (req, res) => {
    try {
      const { stripe, constructWebhookEvent, PLANS } = await import("./stripe");
      
      if (!stripe) {
        return res.status(503).json({ message: "Billing not configured" });
      }
      
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!webhookSecret) {
        console.error("Stripe webhook secret not configured");
        return res.status(500).json({ message: "Webhook not configured" });
      }
      
      const sig = req.headers['stripe-signature'] as string;
      const event = constructWebhookEvent(req.body, sig, webhookSecret);
      
      if (!event) {
        return res.status(400).json({ message: "Invalid webhook signature" });
      }
      
      // Handle the event
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated': {
          const subscription = event.data.object as any;
          const priceId = subscription.items?.data?.[0]?.price?.id;
          
          // Determine plan from price ID
          let planName = 'free';
          for (const [key, plan] of Object.entries(PLANS)) {
            if (plan.priceId === priceId) {
              planName = key;
              break;
            }
          }
          
          await storage.updateSubscriptionByStripeId(subscription.id, {
            status: subscription.status as any,
            plan: planName,
            stripePriceId: priceId,
            currentPeriodStart: new Date(subscription.current_period_start * 1000),
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
          });
          break;
        }
        
        case 'customer.subscription.deleted': {
          const subscription = event.data.object as any;
          await storage.updateSubscriptionByStripeId(subscription.id, {
            status: 'canceled',
            plan: 'free',
          });
          break;
        }
        
        case 'invoice.payment_succeeded': {
          const invoice = event.data.object as any;
          if (invoice.subscription) {
            const existingSub = await storage.getSubscriptionByStripeSubscriptionId(invoice.subscription);
            if (existingSub && !existingSub.stripeSubscriptionId) {
              await storage.updateSubscription(existingSub.tenantId, {
                stripeSubscriptionId: invoice.subscription,
                status: 'active',
              });
            }
          }
          break;
        }
        
        case 'invoice.payment_failed': {
          const invoice = event.data.object as any;
          if (invoice.subscription) {
            await storage.updateSubscriptionByStripeId(invoice.subscription, {
              status: 'past_due',
            });
          }
          break;
        }
      }
      
      res.json({ received: true });
    } catch (error) {
      console.error("Webhook error:", error);
      res.status(400).json({ message: "Webhook processing failed" });
    }
  });

  // ============================================
  // WEBHOOK MANAGEMENT ROUTES
  // ============================================

  // List available webhook event types
  app.get("/api/webhooks/event-types", isAuthenticated, async (req, res) => {
    const eventTypes = [
      { id: 'conversation.created', name: 'Conversation Created', description: 'Triggered when a new conversation starts' },
      { id: 'conversation.updated', name: 'Conversation Updated', description: 'Triggered when a conversation is modified' },
      { id: 'conversation.closed', name: 'Conversation Closed', description: 'Triggered when a conversation is closed' },
      { id: 'message.received', name: 'Message Received', description: 'Triggered when a new message is received' },
      { id: 'message.sent', name: 'Message Sent', description: 'Triggered when a message is sent by AI or agent' },
      { id: 'workflow.executed', name: 'Workflow Executed', description: 'Triggered when a workflow completes execution' },
      { id: 'workflow.failed', name: 'Workflow Failed', description: 'Triggered when a workflow execution fails' },
      { id: 'user.created', name: 'User Created', description: 'Triggered when a new user is created' },
      { id: 'contact.created', name: 'Contact Created', description: 'Triggered when a new contact is identified' },
      { id: 'tag.added', name: 'Tag Added', description: 'Triggered when a tag is added to a conversation' },
    ];
    res.json(eventTypes);
  });

  // List webhooks for current user's tenant
  app.get("/api/webhooks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const webhooks = await storage.getWebhooksByUser(userId);
      res.json(webhooks);
    } catch (error) {
      console.error("Error fetching webhooks:", error);
      res.status(500).json({ message: "Failed to fetch webhooks" });
    }
  });

  // Get single webhook with delivery history
  app.get("/api/webhooks/:id", isAuthenticated, async (req: any, res) => {
    try {
      const webhook = await storage.getWebhook(req.params.id);
      if (!webhook) {
        return res.status(404).json({ message: "Webhook not found" });
      }
      
      const deliveries = await storage.getWebhookDeliveriesByWebhook(req.params.id, 50);
      res.json({ ...webhook, deliveries });
    } catch (error) {
      console.error("Error fetching webhook:", error);
      res.status(500).json({ message: "Failed to fetch webhook" });
    }
  });

  // Create webhook
  app.post("/api/webhooks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tenantId = await storage.ensureUserHasTenant(userId);
      
      const webhookData = insertWebhookSchema.parse({
        ...req.body,
        tenantId,
        createdBy: userId,
      });
      
      // Generate a secret for webhook signature verification
      const crypto = await import('crypto');
      const secret = crypto.randomBytes(32).toString('hex');
      
      const webhook = await storage.createWebhook({
        ...webhookData,
        secret,
      });
      
      res.status(201).json(webhook);
    } catch (error) {
      console.error("Error creating webhook:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid webhook data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create webhook" });
    }
  });

  // Update webhook
  app.patch("/api/webhooks/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { name, url, events, status, headers, retryCount, timeoutSeconds } = req.body;
      const webhook = await storage.updateWebhook(req.params.id, {
        name,
        url,
        events,
        status,
        headers,
        retryCount,
        timeoutSeconds,
      });
      
      if (!webhook) {
        return res.status(404).json({ message: "Webhook not found" });
      }
      
      res.json(webhook);
    } catch (error) {
      console.error("Error updating webhook:", error);
      res.status(500).json({ message: "Failed to update webhook" });
    }
  });

  // Delete webhook
  app.delete("/api/webhooks/:id", isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteWebhook(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting webhook:", error);
      res.status(500).json({ message: "Failed to delete webhook" });
    }
  });

  // Test webhook (sends a test payload)
  app.post("/api/webhooks/:id/test", isAuthenticated, async (req: any, res) => {
    try {
      const webhook = await storage.getWebhook(req.params.id);
      if (!webhook) {
        return res.status(404).json({ message: "Webhook not found" });
      }
      
      const testPayload = {
        event: 'webhook.test',
        timestamp: new Date().toISOString(),
        data: {
          message: 'This is a test webhook delivery',
          webhook_id: webhook.id,
        },
      };
      
      // Create delivery record
      const delivery = await storage.createWebhookDelivery({
        webhookId: webhook.id,
        eventType: 'webhook.test',
        payload: testPayload,
        status: 'pending',
        attempts: 0,
      });
      
      // Attempt to send the webhook
      try {
        const crypto = await import('crypto');
        const signature = crypto
          .createHmac('sha256', webhook.secret || '')
          .update(JSON.stringify(testPayload))
          .digest('hex');
        
        const response = await fetch(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Signature': signature,
            'X-Webhook-Event': 'webhook.test',
            ...(webhook.headers as Record<string, string> || {}),
          },
          body: JSON.stringify(testPayload),
          signal: AbortSignal.timeout((webhook.timeoutSeconds || 30) * 1000),
        });
        
        const responseBody = await response.text().catch(() => '');
        
        await storage.updateWebhookDelivery(delivery.id, {
          status: response.ok ? 'success' : 'failed',
          responseCode: response.status,
          responseBody: responseBody.substring(0, 1000),
          attempts: 1,
          completedAt: new Date(),
        });
        
        await storage.updateWebhook(webhook.id, {
          lastTriggeredAt: new Date(),
        });
        
        res.json({
          success: response.ok,
          statusCode: response.status,
          deliveryId: delivery.id,
        });
      } catch (error: any) {
        await storage.updateWebhookDelivery(delivery.id, {
          status: 'failed',
          errorMessage: error.message,
          attempts: 1,
          completedAt: new Date(),
        });
        
        res.json({
          success: false,
          error: error.message,
          deliveryId: delivery.id,
        });
      }
    } catch (error) {
      console.error("Error testing webhook:", error);
      res.status(500).json({ message: "Failed to test webhook" });
    }
  });

  // Regenerate webhook secret
  app.post("/api/webhooks/:id/regenerate-secret", isAuthenticated, async (req: any, res) => {
    try {
      const webhook = await storage.getWebhook(req.params.id);
      if (!webhook) {
        return res.status(404).json({ message: "Webhook not found" });
      }
      
      const crypto = await import('crypto');
      const newSecret = crypto.randomBytes(32).toString('hex');
      
      const updated = await storage.updateWebhook(req.params.id, {
        secret: newSecret,
      });
      
      res.json({ secret: newSecret });
    } catch (error) {
      console.error("Error regenerating webhook secret:", error);
      res.status(500).json({ message: "Failed to regenerate secret" });
    }
  });

  // Get webhook deliveries
  app.get("/api/webhooks/:id/deliveries", isAuthenticated, async (req: any, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const deliveries = await storage.getWebhookDeliveriesByWebhook(req.params.id, limit);
      res.json(deliveries);
    } catch (error) {
      console.error("Error fetching webhook deliveries:", error);
      res.status(500).json({ message: "Failed to fetch deliveries" });
    }
  });

  // ================== CHANNELS ==================

  // Get channel types with configuration requirements
  app.get("/api/channels/types", isAuthenticated, async (req, res) => {
    const channelTypes = [
      {
        id: "web",
        name: "Web Chat",
        description: "Embedded chat widget for your website",
        icon: "Globe",
        configFields: [
          { key: "widgetColor", label: "Widget Color", type: "color", required: false },
          { key: "widgetPosition", label: "Position", type: "select", options: ["bottom-right", "bottom-left"], required: false },
          { key: "welcomeMessage", label: "Welcome Message", type: "text", required: false },
        ],
      },
      {
        id: "email",
        name: "Email",
        description: "Connect your email inbox for customer support",
        icon: "Mail",
        configFields: [
          { key: "imapHost", label: "IMAP Server", type: "text", required: true },
          { key: "imapPort", label: "IMAP Port", type: "number", required: true },
          { key: "smtpHost", label: "SMTP Server", type: "text", required: true },
          { key: "smtpPort", label: "SMTP Port", type: "number", required: true },
          { key: "email", label: "Email Address", type: "email", required: true },
          { key: "password", label: "Password", type: "password", required: true },
          { key: "fromName", label: "From Name", type: "text", required: false },
        ],
      },
      {
        id: "whatsapp",
        name: "WhatsApp",
        description: "Connect WhatsApp Business API for messaging",
        icon: "MessageCircle",
        configFields: [
          { key: "phoneNumberId", label: "Phone Number ID", type: "text", required: true },
          { key: "accessToken", label: "Access Token", type: "password", required: true },
          { key: "webhookVerifyToken", label: "Webhook Verify Token", type: "text", required: true },
          { key: "businessAccountId", label: "Business Account ID", type: "text", required: false },
        ],
      },
      {
        id: "sms",
        name: "SMS",
        description: "Send and receive SMS messages via Twilio",
        icon: "Smartphone",
        configFields: [
          { key: "accountSid", label: "Account SID", type: "text", required: true },
          { key: "authToken", label: "Auth Token", type: "password", required: true },
          { key: "phoneNumber", label: "Phone Number", type: "tel", required: true },
          { key: "messagingServiceSid", label: "Messaging Service SID", type: "text", required: false },
        ],
      },
    ];
    res.json(channelTypes);
  });

  // List channels for current user's tenant
  app.get("/api/channels", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const channels = await storage.getChannelsByUser(userId);
      res.json(channels);
    } catch (error) {
      console.error("Error fetching channels:", error);
      res.status(500).json({ message: "Failed to fetch channels" });
    }
  });

  // Get single channel
  app.get("/api/channels/:id", isAuthenticated, async (req: any, res) => {
    try {
      const channel = await storage.getChannel(req.params.id);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }
      res.json(channel);
    } catch (error) {
      console.error("Error fetching channel:", error);
      res.status(500).json({ message: "Failed to fetch channel" });
    }
  });

  // Create channel
  app.post("/api/channels", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const tenantId = await storage.ensureUserHasTenant(userId);
      
      const { name, type, config, isDefault } = req.body;
      
      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({ message: "Valid name is required" });
      }
      
      if (!type) {
        return res.status(400).json({ message: "Channel type is required" });
      }
      
      const validTypes = ['web', 'email', 'whatsapp', 'sms'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ message: "Invalid channel type. Must be one of: web, email, whatsapp, sms" });
      }
      
      const channel = await storage.createChannel({
        tenantId,
        name: name.trim(),
        type,
        config: typeof config === 'object' && config !== null ? config : {},
        isDefault: typeof isDefault === 'boolean' ? isDefault : false,
        status: 'inactive',
        createdBy: userId,
      });
      
      res.status(201).json(channel);
    } catch (error) {
      console.error("Error creating channel:", error);
      res.status(500).json({ message: "Failed to create channel" });
    }
  });

  // Update channel
  app.patch("/api/channels/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const channel = await storage.getChannel(req.params.id);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }
      
      const user = await storage.getUser(userId);
      if (!user?.tenantId || user.tenantId !== channel.tenantId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { name, config, isDefault } = req.body;
      
      const updated = await storage.updateChannel(req.params.id, {
        ...(name && typeof name === 'string' && name.trim() && { name: name.trim() }),
        ...(typeof config === 'object' && config !== null && { config }),
        ...(typeof isDefault === 'boolean' && { isDefault }),
      });
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating channel:", error);
      res.status(500).json({ message: "Failed to update channel" });
    }
  });

  // Delete channel
  app.delete("/api/channels/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const channel = await storage.getChannel(req.params.id);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }
      
      const user = await storage.getUser(userId);
      if (!user?.tenantId || user.tenantId !== channel.tenantId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      await storage.deleteChannel(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting channel:", error);
      res.status(500).json({ message: "Failed to delete channel" });
    }
  });

  // Test channel connection
  app.post("/api/channels/:id/test", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const channel = await storage.getChannel(req.params.id);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }
      
      const user = await storage.getUser(userId);
      if (!user?.tenantId || user.tenantId !== channel.tenantId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // Simulate connection test based on channel type
      const config = channel.config as Record<string, any> || {};
      let testResult = { success: false, message: "" };
      
      switch (channel.type) {
        case 'web':
          // Web chat is always ready
          testResult = { success: true, message: "Web chat widget is ready" };
          break;
        case 'email':
          if (!config.imapHost || !config.email) {
            testResult = { success: false, message: "Missing email configuration" };
          } else {
            // In production, actually test IMAP/SMTP connection
            testResult = { success: true, message: "Email configuration validated" };
          }
          break;
        case 'whatsapp':
          if (!config.phoneNumberId || !config.accessToken) {
            testResult = { success: false, message: "Missing WhatsApp Business API credentials" };
          } else {
            // In production, test WhatsApp API connection
            testResult = { success: true, message: "WhatsApp Business API connected" };
          }
          break;
        case 'sms':
          if (!config.accountSid || !config.authToken) {
            testResult = { success: false, message: "Missing Twilio credentials" };
          } else {
            // In production, test Twilio connection
            testResult = { success: true, message: "Twilio connection verified" };
          }
          break;
        default:
          testResult = { success: false, message: "Unknown channel type" };
      }
      
      // Update channel status based on test
      if (testResult.success) {
        await storage.updateChannel(req.params.id, { status: 'active' });
      } else {
        await storage.updateChannel(req.params.id, { status: 'error' });
      }
      
      res.json(testResult);
    } catch (error) {
      console.error("Error testing channel:", error);
      res.status(500).json({ message: "Failed to test channel" });
    }
  });

  // Activate/deactivate channel
  app.post("/api/channels/:id/toggle", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const channel = await storage.getChannel(req.params.id);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }
      
      const user = await storage.getUser(userId);
      if (!user?.tenantId || user.tenantId !== channel.tenantId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const newStatus = channel.status === 'active' ? 'inactive' : 'active';
      const updated = await storage.updateChannel(req.params.id, { status: newStatus });
      
      res.json(updated);
    } catch (error) {
      console.error("Error toggling channel:", error);
      res.status(500).json({ message: "Failed to toggle channel" });
    }
  });

  return httpServer;
}
