import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertConversationSchema, 
  insertMessageSchema, 
  insertWorkflowSchema 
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
      
      // Generate sample analytics data
      const analyticsData = {
        totalConversations: 156,
        conversationsTrend: 12,
        avgResponseTime: "< 2 min",
        responseTrend: -15,
        activeUsers: 48,
        usersTrend: 8,
        workflowExecutions: 892,
        workflowTrend: 24,
        satisfactionRate: 92,
        channelBreakdown: [
          { channel: 'web', count: 89, percentage: 57 },
          { channel: 'email', count: 42, percentage: 27 },
          { channel: 'messenger', count: 18, percentage: 12 },
          { channel: 'whatsapp', count: 7, percentage: 4 },
        ],
        dailyConversations: Array.from({ length: 7 }, (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - (6 - i));
          return {
            date: date.toISOString().split('T')[0],
            count: Math.floor(Math.random() * 30) + 10,
          };
        }),
        topWorkflows: [
          { name: 'Welcome Message', executions: 234 },
          { name: 'Auto-Response', executions: 187 },
          { name: 'FAQ Handler', executions: 156 },
          { name: 'Escalation Trigger', executions: 89 },
          { name: 'Follow-up Reminder', executions: 67 },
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

  return httpServer;
}
