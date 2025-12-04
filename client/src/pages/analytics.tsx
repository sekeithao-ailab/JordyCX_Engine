import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  MessageSquare,
  TrendingUp,
  Clock,
  Users,
  Zap,
  ArrowUp,
  ArrowDown,
  BarChart3,
  Activity,
  Download,
} from "lucide-react";

interface AnalyticsData {
  totalConversations: number;
  conversationsTrend: number;
  avgResponseTime: string;
  responseTrend: number;
  activeUsers: number;
  usersTrend: number;
  workflowExecutions: number;
  workflowTrend: number;
  satisfactionRate: number;
  channelBreakdown: { channel: string; count: number; percentage: number }[];
  dailyConversations: { date: string; count: number }[];
  topWorkflows: { name: string; executions: number }[];
}

function MetricCard({ 
  title, 
  value, 
  trend, 
  icon: Icon, 
  loading,
  description
}: { 
  title: string; 
  value: string | number; 
  trend?: number; 
  icon: React.ComponentType<{ className?: string }>; 
  loading?: boolean;
  description?: string;
}) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-12 w-12 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const isPositive = trend && trend > 0;
  const isNegative = trend && trend < 0;

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold" data-testid={`analytics-${title.toLowerCase().replace(/\s/g, '-')}`}>
              {value}
            </p>
            {trend !== undefined && (
              <div className={`mt-1 flex items-center gap-1 text-xs ${
                isPositive ? 'text-chart-1' : isNegative ? 'text-destructive' : 'text-muted-foreground'
              }`}>
                {isPositive ? (
                  <ArrowUp className="h-3 w-3" />
                ) : isNegative ? (
                  <ArrowDown className="h-3 w-3" />
                ) : null}
                <span>{Math.abs(trend)}% vs last period</span>
              </div>
            )}
            {description && (
              <p className="mt-1 text-xs text-muted-foreground">{description}</p>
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

function SimpleBarChart({ data, loading }: { data?: { date: string; count: number }[]; loading?: boolean }) {
  if (loading) {
    return (
      <div className="flex h-48 items-end gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="flex-1" style={{ height: `${30 + Math.random() * 70}%` }} />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  const maxCount = Math.max(...data.map(d => d.count));

  return (
    <div className="flex h-48 items-end gap-2">
      {data.map((item, index) => {
        const height = maxCount > 0 ? (item.count / maxCount) * 100 : 0;
        return (
          <div 
            key={index} 
            className="flex flex-1 flex-col items-center gap-2"
            data-testid={`bar-${index}`}
          >
            <div 
              className="w-full rounded-t bg-primary transition-all hover:bg-primary/80"
              style={{ height: `${Math.max(height, 5)}%` }}
            />
            <span className="text-xs text-muted-foreground">
              {new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ChannelBreakdown({ data, loading }: { 
  data?: { channel: string; count: number; percentage: number }[]; 
  loading?: boolean 
}) {
  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-12" />
            </div>
            <Skeleton className="h-2 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-muted-foreground">
        No channel data available
      </div>
    );
  }

  const colors = ['bg-primary', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5'];

  return (
    <div className="space-y-4">
      {data.map((item, index) => (
        <div key={item.channel} className="space-y-2" data-testid={`channel-${item.channel}`}>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium capitalize">{item.channel}</span>
            <span className="text-muted-foreground">
              {item.count} ({item.percentage}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div 
              className={`h-full ${colors[index % colors.length]} transition-all`}
              style={{ width: `${item.percentage}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function TopWorkflowsList({ data, loading }: { 
  data?: { name: string; executions: number }[]; 
  loading?: boolean 
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-muted-foreground">
        No workflow data available
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((workflow, index) => (
        <div 
          key={workflow.name} 
          className="flex items-center justify-between rounded-lg border p-3"
          data-testid={`workflow-stat-${index}`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-chart-2/10 text-sm font-medium text-chart-2">
              {index + 1}
            </div>
            <span className="font-medium">{workflow.name}</span>
          </div>
          <Badge variant="secondary">{workflow.executions} runs</Badge>
        </div>
      ))}
    </div>
  );
}

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("7d");

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", { range: timeRange }],
  });

  return (
    <div className="space-y-8 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">
            Analytics
          </h1>
          <p className="text-muted-foreground">
            Track your customer experience metrics and performance.
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-36" data-testid="select-time-range">
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24 Hours</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="90d">Last 90 Days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" data-testid="button-export">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Conversations"
          value={analytics?.totalConversations || 0}
          trend={analytics?.conversationsTrend}
          icon={MessageSquare}
          loading={isLoading}
        />
        <MetricCard
          title="Avg Response Time"
          value={analytics?.avgResponseTime || "< 2 min"}
          trend={analytics?.responseTrend}
          icon={Clock}
          loading={isLoading}
          description="First response time"
        />
        <MetricCard
          title="Active Users"
          value={analytics?.activeUsers || 0}
          trend={analytics?.usersTrend}
          icon={Users}
          loading={isLoading}
        />
        <MetricCard
          title="Workflow Executions"
          value={analytics?.workflowExecutions || 0}
          trend={analytics?.workflowTrend}
          icon={Zap}
          loading={isLoading}
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Conversation Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Conversations Over Time
            </CardTitle>
            <CardDescription>Daily conversation volume</CardDescription>
          </CardHeader>
          <CardContent>
            <SimpleBarChart data={analytics?.dailyConversations} loading={isLoading} />
          </CardContent>
        </Card>

        {/* Channel Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-chart-2" />
              Channel Breakdown
            </CardTitle>
            <CardDescription>Conversations by channel</CardDescription>
          </CardHeader>
          <CardContent>
            <ChannelBreakdown data={analytics?.channelBreakdown} loading={isLoading} />
          </CardContent>
        </Card>
      </div>

      {/* Additional Metrics */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Customer Satisfaction */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-chart-1" />
              Customer Satisfaction
            </CardTitle>
            <CardDescription>Based on conversation outcomes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                {isLoading ? (
                  <Skeleton className="mx-auto h-20 w-20 rounded-full" />
                ) : (
                  <>
                    <div className="relative mx-auto h-32 w-32">
                      <svg className="h-32 w-32 -rotate-90 transform">
                        <circle
                          cx="64"
                          cy="64"
                          r="56"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="none"
                          className="text-muted"
                        />
                        <circle
                          cx="64"
                          cy="64"
                          r="56"
                          stroke="currentColor"
                          strokeWidth="8"
                          fill="none"
                          strokeDasharray={`${(analytics?.satisfactionRate || 0) * 3.52} 352`}
                          className="text-chart-1 transition-all"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-3xl font-bold" data-testid="satisfaction-rate">
                          {analytics?.satisfactionRate || 0}%
                        </span>
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-muted-foreground">
                      Based on resolved conversations
                    </p>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Workflows */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-chart-3" />
              Top Workflows
            </CardTitle>
            <CardDescription>Most frequently executed workflows</CardDescription>
          </CardHeader>
          <CardContent>
            <TopWorkflowsList data={analytics?.topWorkflows} loading={isLoading} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
