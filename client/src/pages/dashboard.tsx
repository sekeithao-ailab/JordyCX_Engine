import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  MessageSquare,
  Workflow,
  Clock,
  TrendingUp,
  ArrowRight,
  Plus,
  Zap,
  Users,
  Activity,
} from "lucide-react";
import type { Conversation, Workflow as WorkflowType } from "@shared/schema";

interface DashboardMetrics {
  totalConversations: number;
  activeConversations: number;
  totalWorkflows: number;
  activeWorkflows: number;
  avgResponseTime: string;
  satisfactionRate: number;
}

function MetricCard({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  loading 
}: { 
  title: string; 
  value: string | number; 
  change?: string; 
  icon: React.ComponentType<{ className?: string }>; 
  loading?: boolean;
}) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
            </div>
            <Skeleton className="h-12 w-12 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold" data-testid={`metric-${title.toLowerCase().replace(/\s/g, '-')}`}>
              {value}
            </p>
            {change && (
              <p className="mt-1 flex items-center gap-1 text-xs text-chart-1">
                <TrendingUp className="h-3 w-3" />
                {change}
              </p>
            )}
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentConversationItem({ conversation }: { conversation: Conversation }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-chart-1/10 text-chart-1';
      case 'pending':
        return 'bg-chart-4/10 text-chart-4';
      case 'closed':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div 
      className="flex items-center justify-between gap-4 rounded-lg border p-4 hover-elevate"
      data-testid={`conversation-item-${conversation.id}`}
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <MessageSquare className="h-4 w-4 text-primary" />
        </div>
        <div className="overflow-hidden">
          <p className="truncate font-medium">
            {conversation.visitorName || conversation.visitorEmail || 'Anonymous Visitor'}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {conversation.channel} - Last message {new Date(conversation.lastMessageAt || conversation.createdAt!).toLocaleDateString()}
          </p>
        </div>
      </div>
      <Badge variant="secondary" className={getStatusColor(conversation.status)}>
        {conversation.status}
      </Badge>
    </div>
  );
}

function WorkflowItem({ workflow }: { workflow: WorkflowType }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-chart-1/10 text-chart-1';
      case 'paused':
        return 'bg-chart-4/10 text-chart-4';
      case 'draft':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div 
      className="flex items-center justify-between gap-4 rounded-lg border p-4 hover-elevate"
      data-testid={`workflow-item-${workflow.id}`}
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chart-2/10">
          <Zap className="h-4 w-4 text-chart-2" />
        </div>
        <div className="overflow-hidden">
          <p className="truncate font-medium">{workflow.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {workflow.executionCount || 0} executions
          </p>
        </div>
      </div>
      <Badge variant="secondary" className={getStatusColor(workflow.status)}>
        {workflow.status}
      </Badge>
    </div>
  );
}

export default function Dashboard() {
  const { data: metrics, isLoading: metricsLoading } = useQuery<DashboardMetrics>({
    queryKey: ["/api/dashboard/metrics"],
  });

  const { data: conversations, isLoading: conversationsLoading } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations", { limit: 5 }],
  });

  const { data: workflows, isLoading: workflowsLoading } = useQuery<WorkflowType[]>({
    queryKey: ["/api/workflows", { limit: 5 }],
  });

  return (
    <div className="space-y-8 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">
            Dashboard
          </h1>
          <p className="text-muted-foreground">
            Welcome back! Here's an overview of your customer experience.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild data-testid="button-view-analytics">
            <Link href="/analytics">
              <Activity className="mr-2 h-4 w-4" />
              View Analytics
            </Link>
          </Button>
          <Button asChild data-testid="button-new-workflow">
            <Link href="/workflows">
              <Plus className="mr-2 h-4 w-4" />
              New Workflow
            </Link>
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Conversations"
          value={metrics?.totalConversations || 0}
          change="+12% from last month"
          icon={MessageSquare}
          loading={metricsLoading}
        />
        <MetricCard
          title="Active Conversations"
          value={metrics?.activeConversations || 0}
          icon={Users}
          loading={metricsLoading}
        />
        <MetricCard
          title="Active Workflows"
          value={metrics?.activeWorkflows || 0}
          change="+3 new this week"
          icon={Workflow}
          loading={metricsLoading}
        />
        <MetricCard
          title="Avg Response Time"
          value={metrics?.avgResponseTime || "< 2 min"}
          change="-15% improvement"
          icon={Clock}
          loading={metricsLoading}
        />
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Conversations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
            <CardTitle className="text-lg font-semibold">Recent Conversations</CardTitle>
            <Button variant="ghost" size="sm" asChild data-testid="link-view-all-conversations">
              <Link href="/conversations" className="flex items-center gap-1">
                View All
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {conversationsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-6 w-16" />
                </div>
              ))
            ) : conversations && conversations.length > 0 ? (
              conversations.map((conversation) => (
                <RecentConversationItem key={conversation.id} conversation={conversation} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <MessageSquare className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">No conversations yet</p>
                <p className="text-sm text-muted-foreground">
                  Start engaging with your customers
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Workflows */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
            <CardTitle className="text-lg font-semibold">Active Workflows</CardTitle>
            <Button variant="ghost" size="sm" asChild data-testid="link-view-all-workflows">
              <Link href="/workflows" className="flex items-center gap-1">
                View All
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {workflowsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-6 w-16" />
                </div>
              ))
            ) : workflows && workflows.length > 0 ? (
              workflows.map((workflow) => (
                <WorkflowItem key={workflow.id} workflow={workflow} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Workflow className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">No workflows yet</p>
                <Button variant="outline" className="mt-4" asChild>
                  <Link href="/workflows">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Workflow
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Button variant="outline" className="h-auto flex-col gap-2 p-4" asChild data-testid="button-quick-new-conversation">
              <Link href="/conversations">
                <MessageSquare className="h-6 w-6 text-primary" />
                <span>New Conversation</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-2 p-4" asChild data-testid="button-quick-create-workflow">
              <Link href="/workflows">
                <Workflow className="h-6 w-6 text-chart-2" />
                <span>Create Workflow</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-2 p-4" asChild data-testid="button-quick-view-analytics">
              <Link href="/analytics">
                <Activity className="h-6 w-6 text-chart-3" />
                <span>View Analytics</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-2 p-4" asChild data-testid="button-quick-settings">
              <Link href="/account">
                <Users className="h-6 w-6 text-chart-4" />
                <span>Team Settings</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
