import {
  users,
  tenants,
  conversations,
  messages,
  workflows,
  workflowTemplates,
  analyticsEvents,
  aiMemory,
  subscriptions,
  webhooks,
  webhookDeliveries,
  channels,
  type User,
  type UpsertUser,
  type Tenant,
  type InsertTenant,
  type Conversation,
  type InsertConversation,
  type Message,
  type InsertMessage,
  type Workflow,
  type InsertWorkflow,
  type WorkflowTemplate,
  type InsertWorkflowTemplate,
  type AnalyticsEvent,
  type InsertAnalyticsEvent,
  type Subscription,
  type InsertSubscription,
  type Webhook,
  type InsertWebhook,
  type WebhookDelivery,
  type InsertWebhookDelivery,
  type Channel,
  type InsertChannel,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, count } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(id: string, role: string): Promise<User | undefined>;
  ensureUserHasTenant(userId: string): Promise<string>;

  // Tenant operations
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  getAllTenants(): Promise<Tenant[]>;

  // Conversation operations
  getConversation(id: string): Promise<Conversation | undefined>;
  getConversationWithMessages(id: string): Promise<(Conversation & { messages: Message[] }) | undefined>;
  getConversationsByTenant(tenantId: string, limit?: number): Promise<Conversation[]>;
  getConversationsByUser(userId: string, limit?: number): Promise<Conversation[]>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, data: Partial<Conversation>): Promise<Conversation | undefined>;
  getAllConversations(limit?: number): Promise<Conversation[]>;

  // Message operations
  getMessage(id: string): Promise<Message | undefined>;
  getMessagesByConversation(conversationId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Workflow operations
  getWorkflow(id: string): Promise<Workflow | undefined>;
  getWorkflowsByTenant(tenantId: string, limit?: number): Promise<Workflow[]>;
  getWorkflowsByUser(userId: string, limit?: number): Promise<Workflow[]>;
  createWorkflow(workflow: InsertWorkflow): Promise<Workflow>;
  updateWorkflow(id: string, data: Partial<Workflow>): Promise<Workflow | undefined>;
  deleteWorkflow(id: string): Promise<void>;
  getAllWorkflows(limit?: number): Promise<Workflow[]>;

  // Workflow Template operations
  getWorkflowTemplates(): Promise<WorkflowTemplate[]>;
  createWorkflowTemplate(template: InsertWorkflowTemplate): Promise<WorkflowTemplate>;

  // Analytics operations
  createAnalyticsEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent>;
  getAnalyticsByTenant(tenantId: string): Promise<AnalyticsEvent[]>;

  // Stats operations
  getDashboardMetrics(tenantId?: string): Promise<{
    totalConversations: number;
    activeConversations: number;
    totalWorkflows: number;
    activeWorkflows: number;
    avgResponseTime: string;
    satisfactionRate: number;
  }>;
  getAdminStats(): Promise<{
    totalUsers: number;
    totalTenants: number;
    totalWorkflows: number;
    totalConversations: number;
    activeWorkflows: number;
    recentSignups: number;
  }>;

  // Subscription operations
  getSubscription(tenantId: string): Promise<Subscription | undefined>;
  getSubscriptionByStripeCustomerId(stripeCustomerId: string): Promise<Subscription | undefined>;
  getSubscriptionByStripeSubscriptionId(stripeSubscriptionId: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(tenantId: string, data: Partial<Subscription>): Promise<Subscription | undefined>;
  updateSubscriptionByStripeId(stripeSubscriptionId: string, data: Partial<Subscription>): Promise<Subscription | undefined>;

  // Webhook operations
  getWebhook(id: string): Promise<Webhook | undefined>;
  getWebhooksByTenant(tenantId: string): Promise<Webhook[]>;
  getWebhooksByUser(userId: string): Promise<Webhook[]>;
  createWebhook(webhook: InsertWebhook): Promise<Webhook>;
  updateWebhook(id: string, data: Partial<Webhook>): Promise<Webhook | undefined>;
  deleteWebhook(id: string): Promise<void>;

  // Webhook Delivery operations
  getWebhookDelivery(id: string): Promise<WebhookDelivery | undefined>;
  getWebhookDeliveriesByWebhook(webhookId: string, limit?: number): Promise<WebhookDelivery[]>;
  createWebhookDelivery(delivery: InsertWebhookDelivery): Promise<WebhookDelivery>;
  updateWebhookDelivery(id: string, data: Partial<WebhookDelivery>): Promise<WebhookDelivery | undefined>;

  // Channel operations
  getChannel(id: string): Promise<Channel | undefined>;
  getChannelsByTenant(tenantId: string): Promise<Channel[]>;
  getChannelsByUser(userId: string): Promise<Channel[]>;
  getChannelsByType(tenantId: string, type: string): Promise<Channel[]>;
  createChannel(channel: InsertChannel): Promise<Channel>;
  updateChannel(id: string, data: Partial<Channel>): Promise<Channel | undefined>;
  deleteChannel(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserRole(id: string, role: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ role: role as any, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async ensureUserHasTenant(userId: string): Promise<string> {
    const user = await this.getUser(userId);
    if (user?.tenantId) {
      return user.tenantId;
    }

    // Generate a safe slug prefix
    const slugPrefix = userId ? userId.substring(0, 8) : Math.random().toString(36).substring(2, 10);

    // Create a personal tenant for the user
    const tenant = await db.insert(tenants).values({
      name: user?.email ? `${user.email.split('@')[0]}'s Workspace` : 'My Workspace',
      slug: `workspace-${slugPrefix}-${Date.now()}`,
      ownerId: userId,
      plan: 'free',
      isActive: true,
    }).returning();

    // Update user with tenant
    await db.update(users)
      .set({ tenantId: tenant[0].id, updatedAt: new Date() })
      .where(eq(users.id, userId));

    return tenant[0].id;
  }

  // Tenant operations
  async getTenant(id: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, id));
    return tenant;
  }

  async getTenantBySlug(slug: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.slug, slug));
    return tenant;
  }

  async createTenant(tenant: InsertTenant): Promise<Tenant> {
    const [newTenant] = await db.insert(tenants).values(tenant).returning();
    return newTenant;
  }

  async getAllTenants(): Promise<Tenant[]> {
    return db.select().from(tenants).orderBy(desc(tenants.createdAt));
  }

  // Conversation operations
  async getConversation(id: string): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation;
  }

  async getConversationWithMessages(id: string): Promise<(Conversation & { messages: Message[] }) | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conversation) return undefined;
    
    const msgs = await db.select().from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt);
    
    return { ...conversation, messages: msgs };
  }

  async getConversationsByTenant(tenantId: string, limit = 50): Promise<Conversation[]> {
    return db.select().from(conversations)
      .where(eq(conversations.tenantId, tenantId))
      .orderBy(desc(conversations.lastMessageAt))
      .limit(limit);
  }

  async getConversationsByUser(userId: string, limit = 50): Promise<Conversation[]> {
    // Get user's tenant first
    const user = await this.getUser(userId);
    if (!user?.tenantId) {
      return db.select().from(conversations)
        .orderBy(desc(conversations.lastMessageAt))
        .limit(limit);
    }
    return this.getConversationsByTenant(user.tenantId, limit);
  }

  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const [newConversation] = await db.insert(conversations).values(conversation).returning();
    return newConversation;
  }

  async updateConversation(id: string, data: Partial<Conversation>): Promise<Conversation | undefined> {
    const [conversation] = await db
      .update(conversations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return conversation;
  }

  async getAllConversations(limit = 100): Promise<Conversation[]> {
    return db.select().from(conversations)
      .orderBy(desc(conversations.lastMessageAt))
      .limit(limit);
  }

  // Message operations
  async getMessage(id: string): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message;
  }

  async getMessagesByConversation(conversationId: string): Promise<Message[]> {
    return db.select().from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    
    // Update conversation last message time
    await db.update(conversations)
      .set({ lastMessageAt: new Date(), updatedAt: new Date() })
      .where(eq(conversations.id, message.conversationId));
    
    return newMessage;
  }

  // Workflow operations
  async getWorkflow(id: string): Promise<Workflow | undefined> {
    const [workflow] = await db.select().from(workflows).where(eq(workflows.id, id));
    return workflow;
  }

  async getWorkflowsByTenant(tenantId: string, limit = 50): Promise<Workflow[]> {
    return db.select().from(workflows)
      .where(eq(workflows.tenantId, tenantId))
      .orderBy(desc(workflows.createdAt))
      .limit(limit);
  }

  async getWorkflowsByUser(userId: string, limit = 50): Promise<Workflow[]> {
    const user = await this.getUser(userId);
    if (!user?.tenantId) {
      return db.select().from(workflows)
        .orderBy(desc(workflows.createdAt))
        .limit(limit);
    }
    return this.getWorkflowsByTenant(user.tenantId, limit);
  }

  async createWorkflow(workflow: InsertWorkflow): Promise<Workflow> {
    const [newWorkflow] = await db.insert(workflows).values(workflow).returning();
    return newWorkflow;
  }

  async updateWorkflow(id: string, data: Partial<Workflow>): Promise<Workflow | undefined> {
    const [workflow] = await db
      .update(workflows)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(workflows.id, id))
      .returning();
    return workflow;
  }

  async deleteWorkflow(id: string): Promise<void> {
    await db.delete(workflows).where(eq(workflows.id, id));
  }

  async getAllWorkflows(limit = 100): Promise<Workflow[]> {
    return db.select().from(workflows)
      .orderBy(desc(workflows.createdAt))
      .limit(limit);
  }

  // Workflow Template operations
  async getWorkflowTemplates(): Promise<WorkflowTemplate[]> {
    return db.select().from(workflowTemplates).orderBy(workflowTemplates.name);
  }

  async createWorkflowTemplate(template: InsertWorkflowTemplate): Promise<WorkflowTemplate> {
    const [newTemplate] = await db.insert(workflowTemplates).values(template).returning();
    return newTemplate;
  }

  // Analytics operations
  async createAnalyticsEvent(event: InsertAnalyticsEvent): Promise<AnalyticsEvent> {
    const [newEvent] = await db.insert(analyticsEvents).values(event).returning();
    return newEvent;
  }

  async getAnalyticsByTenant(tenantId: string): Promise<AnalyticsEvent[]> {
    return db.select().from(analyticsEvents)
      .where(eq(analyticsEvents.tenantId, tenantId))
      .orderBy(desc(analyticsEvents.createdAt));
  }

  // Stats operations
  async getDashboardMetrics(tenantId?: string): Promise<{
    totalConversations: number;
    activeConversations: number;
    totalWorkflows: number;
    activeWorkflows: number;
    avgResponseTime: string;
    satisfactionRate: number;
  }> {
    const [convStats] = await db
      .select({ count: count() })
      .from(conversations);
    
    const [activeConvStats] = await db
      .select({ count: count() })
      .from(conversations)
      .where(eq(conversations.status, 'active'));

    const [workflowStats] = await db
      .select({ count: count() })
      .from(workflows);

    const [activeWorkflowStats] = await db
      .select({ count: count() })
      .from(workflows)
      .where(eq(workflows.status, 'active'));

    return {
      totalConversations: convStats?.count || 0,
      activeConversations: activeConvStats?.count || 0,
      totalWorkflows: workflowStats?.count || 0,
      activeWorkflows: activeWorkflowStats?.count || 0,
      avgResponseTime: "< 2 min",
      satisfactionRate: 92,
    };
  }

  async getAdminStats(): Promise<{
    totalUsers: number;
    totalTenants: number;
    totalWorkflows: number;
    totalConversations: number;
    activeWorkflows: number;
    recentSignups: number;
  }> {
    const [userStats] = await db.select({ count: count() }).from(users);
    const [tenantStats] = await db.select({ count: count() }).from(tenants);
    const [workflowStats] = await db.select({ count: count() }).from(workflows);
    const [convStats] = await db.select({ count: count() }).from(conversations);
    const [activeWorkflowStats] = await db
      .select({ count: count() })
      .from(workflows)
      .where(eq(workflows.status, 'active'));

    // Count users created in the last 7 days
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const [recentUsers] = await db
      .select({ count: count() })
      .from(users)
      .where(sql`${users.createdAt} > ${weekAgo}`);

    return {
      totalUsers: userStats?.count || 0,
      totalTenants: tenantStats?.count || 0,
      totalWorkflows: workflowStats?.count || 0,
      totalConversations: convStats?.count || 0,
      activeWorkflows: activeWorkflowStats?.count || 0,
      recentSignups: recentUsers?.count || 0,
    };
  }

  // Subscription operations
  async getSubscription(tenantId: string): Promise<Subscription | undefined> {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.tenantId, tenantId));
    return subscription;
  }

  async getSubscriptionByStripeCustomerId(stripeCustomerId: string): Promise<Subscription | undefined> {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.stripeCustomerId, stripeCustomerId));
    return subscription;
  }

  async getSubscriptionByStripeSubscriptionId(stripeSubscriptionId: string): Promise<Subscription | undefined> {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.stripeSubscriptionId, stripeSubscriptionId));
    return subscription;
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [newSubscription] = await db
      .insert(subscriptions)
      .values(subscription)
      .returning();
    return newSubscription;
  }

  async updateSubscription(tenantId: string, data: Partial<Subscription>): Promise<Subscription | undefined> {
    const [subscription] = await db
      .update(subscriptions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(subscriptions.tenantId, tenantId))
      .returning();
    return subscription;
  }

  async updateSubscriptionByStripeId(stripeSubscriptionId: string, data: Partial<Subscription>): Promise<Subscription | undefined> {
    const [subscription] = await db
      .update(subscriptions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(subscriptions.stripeSubscriptionId, stripeSubscriptionId))
      .returning();
    return subscription;
  }

  // Webhook operations
  async getWebhook(id: string): Promise<Webhook | undefined> {
    const [webhook] = await db.select().from(webhooks).where(eq(webhooks.id, id));
    return webhook;
  }

  async getWebhooksByTenant(tenantId: string): Promise<Webhook[]> {
    return db.select().from(webhooks)
      .where(eq(webhooks.tenantId, tenantId))
      .orderBy(desc(webhooks.createdAt));
  }

  async getWebhooksByUser(userId: string): Promise<Webhook[]> {
    const user = await this.getUser(userId);
    if (!user?.tenantId) {
      return [];
    }
    return this.getWebhooksByTenant(user.tenantId);
  }

  async createWebhook(webhook: InsertWebhook): Promise<Webhook> {
    const [newWebhook] = await db.insert(webhooks).values(webhook).returning();
    return newWebhook;
  }

  async updateWebhook(id: string, data: Partial<Webhook>): Promise<Webhook | undefined> {
    const [webhook] = await db
      .update(webhooks)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(webhooks.id, id))
      .returning();
    return webhook;
  }

  async deleteWebhook(id: string): Promise<void> {
    await db.delete(webhookDeliveries).where(eq(webhookDeliveries.webhookId, id));
    await db.delete(webhooks).where(eq(webhooks.id, id));
  }

  // Webhook Delivery operations
  async getWebhookDelivery(id: string): Promise<WebhookDelivery | undefined> {
    const [delivery] = await db.select().from(webhookDeliveries).where(eq(webhookDeliveries.id, id));
    return delivery;
  }

  async getWebhookDeliveriesByWebhook(webhookId: string, limit = 50): Promise<WebhookDelivery[]> {
    return db.select().from(webhookDeliveries)
      .where(eq(webhookDeliveries.webhookId, webhookId))
      .orderBy(desc(webhookDeliveries.createdAt))
      .limit(limit);
  }

  async createWebhookDelivery(delivery: InsertWebhookDelivery): Promise<WebhookDelivery> {
    const [newDelivery] = await db.insert(webhookDeliveries).values(delivery).returning();
    return newDelivery;
  }

  async updateWebhookDelivery(id: string, data: Partial<WebhookDelivery>): Promise<WebhookDelivery | undefined> {
    const [delivery] = await db
      .update(webhookDeliveries)
      .set(data)
      .where(eq(webhookDeliveries.id, id))
      .returning();
    return delivery;
  }

  // Channel operations
  async getChannel(id: string): Promise<Channel | undefined> {
    const [channel] = await db.select().from(channels).where(eq(channels.id, id));
    return channel;
  }

  async getChannelsByTenant(tenantId: string): Promise<Channel[]> {
    return db.select().from(channels)
      .where(eq(channels.tenantId, tenantId))
      .orderBy(desc(channels.createdAt));
  }

  async getChannelsByUser(userId: string): Promise<Channel[]> {
    const user = await this.getUser(userId);
    if (!user?.tenantId) {
      return [];
    }
    return this.getChannelsByTenant(user.tenantId);
  }

  async getChannelsByType(tenantId: string, type: string): Promise<Channel[]> {
    return db.select().from(channels)
      .where(and(eq(channels.tenantId, tenantId), eq(channels.type, type as any)))
      .orderBy(desc(channels.createdAt));
  }

  async createChannel(channel: InsertChannel): Promise<Channel> {
    const [newChannel] = await db.insert(channels).values(channel).returning();
    return newChannel;
  }

  async updateChannel(id: string, data: Partial<Channel>): Promise<Channel | undefined> {
    const [channel] = await db
      .update(channels)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(channels.id, id))
      .returning();
    return channel;
  }

  async deleteChannel(id: string): Promise<void> {
    await db.delete(channels).where(eq(channels.id, id));
  }
}

export const storage = new DatabaseStorage();
