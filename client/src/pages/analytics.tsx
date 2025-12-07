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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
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
  FileText,
  Table,
  PieChartIcon,
  CalendarDays,
} from "lucide-react";

interface AnalyticsData {
  totalConversations: number;
  conversationsTrend: number;
  avgResponseTime: string;
  avgResponseTimeSeconds: number;
  responseTrend: number;
  activeUsers: number;
  usersTrend: number;
  workflowExecutions: number;
  workflowTrend: number;
  satisfactionRate: number;
  channelBreakdown: { channel: string; count: number; percentage: number }[];
  dailyConversations: { date: string; count: number; aiResponses: number; resolved: number }[];
  hourlyDistribution: { hour: number; count: number }[];
  topWorkflows: { name: string; executions: number; successRate: number }[];
  responseTimeHistory: { date: string; avgTime: number }[];
  resolutionStats: { status: string; count: number }[];
}

const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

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

function ConversationsChart({ data, loading }: { data?: AnalyticsData['dailyConversations']; loading?: boolean }) {
  if (loading) {
    return (
      <div className="flex h-[300px] items-center justify-center">
        <Skeleton className="h-full w-full" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  const formattedData = data.map(item => ({
    ...item,
    dateLabel: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorConversations" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
          </linearGradient>
          <linearGradient id="colorAI" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis 
          dataKey="dateLabel" 
          tick={{ fontSize: 12 }} 
          tickLine={false}
          axisLine={false}
          className="text-muted-foreground"
        />
        <YAxis 
          tick={{ fontSize: 12 }} 
          tickLine={false}
          axisLine={false}
          className="text-muted-foreground"
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'hsl(var(--card))', 
            border: '1px solid hsl(var(--border))',
            borderRadius: '8px',
          }}
          labelStyle={{ color: 'hsl(var(--foreground))' }}
        />
        <Legend />
        <Area
          type="monotone"
          dataKey="count"
          name="Conversations"
          stroke="hsl(var(--primary))"
          fillOpacity={1}
          fill="url(#colorConversations)"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="aiResponses"
          name="AI Responses"
          stroke="hsl(var(--chart-2))"
          fillOpacity={1}
          fill="url(#colorAI)"
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function ResponseTimeChart({ data, loading }: { data?: AnalyticsData['responseTimeHistory']; loading?: boolean }) {
  if (loading) {
    return (
      <div className="flex h-[300px] items-center justify-center">
        <Skeleton className="h-full w-full" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  const formattedData = data.map(item => ({
    ...item,
    dateLabel: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    avgTimeDisplay: Math.round(item.avgTime / 60), // Convert to minutes
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis 
          dataKey="dateLabel" 
          tick={{ fontSize: 12 }} 
          tickLine={false}
          axisLine={false}
        />
        <YAxis 
          tick={{ fontSize: 12 }} 
          tickLine={false}
          axisLine={false}
          label={{ value: 'Minutes', angle: -90, position: 'insideLeft', fontSize: 12 }}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'hsl(var(--card))', 
            border: '1px solid hsl(var(--border))',
            borderRadius: '8px',
          }}
          formatter={(value: number) => [`${value} min`, 'Avg Response Time']}
        />
        <Line
          type="monotone"
          dataKey="avgTimeDisplay"
          name="Avg Response Time"
          stroke="hsl(var(--chart-3))"
          strokeWidth={2}
          dot={{ fill: 'hsl(var(--chart-3))', strokeWidth: 2, r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function ChannelPieChart({ data, loading }: { data?: AnalyticsData['channelBreakdown']; loading?: boolean }) {
  if (loading) {
    return (
      <div className="flex h-[250px] items-center justify-center">
        <Skeleton className="h-48 w-48 rounded-full" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[250px] items-center justify-center text-muted-foreground">
        No channel data available
      </div>
    );
  }

  const formattedData = data.map((item, index) => ({
    ...item,
    name: item.channel.charAt(0).toUpperCase() + item.channel.slice(1),
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <PieChart>
        <Pie
          data={formattedData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={2}
          dataKey="count"
          nameKey="name"
          label={({ name, percentage }) => `${name} (${percentage}%)`}
          labelLine={false}
        >
          {formattedData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'hsl(var(--card))', 
            border: '1px solid hsl(var(--border))',
            borderRadius: '8px',
          }}
          formatter={(value: number, name: string) => [`${value} conversations`, name]}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

function HourlyDistributionChart({ data, loading }: { data?: AnalyticsData['hourlyDistribution']; loading?: boolean }) {
  if (loading) {
    return (
      <div className="flex h-[200px] items-center justify-center">
        <Skeleton className="h-full w-full" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-muted-foreground">
        No hourly data available
      </div>
    );
  }

  const formattedData = data.map(item => ({
    ...item,
    hourLabel: `${item.hour.toString().padStart(2, '0')}:00`,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis 
          dataKey="hourLabel" 
          tick={{ fontSize: 10 }} 
          tickLine={false}
          axisLine={false}
          interval={2}
        />
        <YAxis 
          tick={{ fontSize: 12 }} 
          tickLine={false}
          axisLine={false}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: 'hsl(var(--card))', 
            border: '1px solid hsl(var(--border))',
            borderRadius: '8px',
          }}
        />
        <Bar 
          dataKey="count" 
          name="Conversations"
          fill="hsl(var(--chart-4))" 
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

function TopWorkflowsList({ data, loading }: { 
  data?: AnalyticsData['topWorkflows']; 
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
            <div>
              <span className="font-medium">{workflow.name}</span>
              <div className="text-xs text-muted-foreground">
                {workflow.successRate}% success rate
              </div>
            </div>
          </div>
          <Badge variant="secondary">{workflow.executions} runs</Badge>
        </div>
      ))}
    </div>
  );
}

function exportToCSV(analytics: AnalyticsData | undefined) {
  if (!analytics) return;

  const headers = ['Metric', 'Value', 'Trend'];
  const rows = [
    ['Total Conversations', analytics.totalConversations.toString(), `${analytics.conversationsTrend}%`],
    ['Average Response Time', analytics.avgResponseTime, `${analytics.responseTrend}%`],
    ['Active Users', analytics.activeUsers.toString(), `${analytics.usersTrend}%`],
    ['Workflow Executions', analytics.workflowExecutions.toString(), `${analytics.workflowTrend}%`],
    ['Satisfaction Rate', `${analytics.satisfactionRate}%`, ''],
    [''],
    ['Daily Conversations'],
    ['Date', 'Count', 'AI Responses', 'Resolved'],
    ...analytics.dailyConversations.map(d => [d.date, d.count.toString(), d.aiResponses.toString(), d.resolved.toString()]),
    [''],
    ['Channel Breakdown'],
    ['Channel', 'Count', 'Percentage'],
    ...analytics.channelBreakdown.map(c => [c.channel, c.count.toString(), `${c.percentage}%`]),
    [''],
    ['Top Workflows'],
    ['Workflow', 'Executions', 'Success Rate'],
    ...analytics.topWorkflows.map(w => [w.name, w.executions.toString(), `${w.successRate}%`]),
  ];

  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `analytics-report-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("7d");
  const [activeTab, setActiveTab] = useState("overview");

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", { range: timeRange }],
  });

  return (
    <div className="space-y-8 p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">
            Analytics
          </h1>
          <p className="text-muted-foreground">
            Track your customer experience metrics and performance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-36" data-testid="select-time-range">
              <CalendarDays className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Select range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24 Hours</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="90d">Last 90 Days</SelectItem>
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" data-testid="button-export">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportToCSV(analytics)} data-testid="export-csv">
                <Table className="mr-2 h-4 w-4" />
                Export as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => window.print()} data-testid="export-pdf">
                <FileText className="mr-2 h-4 w-4" />
                Print / Save as PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">
            <BarChart3 className="mr-2 h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="conversations" data-testid="tab-conversations">
            <MessageSquare className="mr-2 h-4 w-4" />
            Conversations
          </TabsTrigger>
          <TabsTrigger value="performance" data-testid="tab-performance">
            <TrendingUp className="mr-2 h-4 w-4" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="channels" data-testid="tab-channels">
            <PieChartIcon className="mr-2 h-4 w-4" />
            Channels
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Conversations & AI Activity
                </CardTitle>
                <CardDescription>Daily conversation volume and AI responses</CardDescription>
              </CardHeader>
              <CardContent>
                <ConversationsChart data={analytics?.dailyConversations} loading={isLoading} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-chart-2" />
                  Channel Distribution
                </CardTitle>
                <CardDescription>Conversations by channel</CardDescription>
              </CardHeader>
              <CardContent>
                <ChannelPieChart data={analytics?.channelBreakdown} loading={isLoading} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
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
                      <Skeleton className="mx-auto h-32 w-32 rounded-full" />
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
        </TabsContent>

        <TabsContent value="conversations" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  Conversation Trends
                </CardTitle>
                <CardDescription>Track conversations, AI responses, and resolutions over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ConversationsChart data={analytics?.dailyConversations} loading={isLoading} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-chart-4" />
                Hourly Distribution
              </CardTitle>
              <CardDescription>When do most conversations happen?</CardDescription>
            </CardHeader>
            <CardContent>
              <HourlyDistributionChart data={analytics?.hourlyDistribution} loading={isLoading} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-chart-3" />
                  Response Time Trend
                </CardTitle>
                <CardDescription>Average response time over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponseTimeChart data={analytics?.responseTimeHistory} loading={isLoading} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-chart-1" />
                  Customer Satisfaction
                </CardTitle>
                <CardDescription>Overall satisfaction score</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center py-8">
                  <div className="text-center">
                    {isLoading ? (
                      <Skeleton className="mx-auto h-32 w-32 rounded-full" />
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
                            <span className="text-3xl font-bold">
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
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-chart-3" />
                Workflow Performance
              </CardTitle>
              <CardDescription>Top performing workflows by execution count and success rate</CardDescription>
            </CardHeader>
            <CardContent>
              <TopWorkflowsList data={analytics?.topWorkflows} loading={isLoading} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="channels" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="h-5 w-5 text-chart-2" />
                  Channel Distribution
                </CardTitle>
                <CardDescription>Conversations by communication channel</CardDescription>
              </CardHeader>
              <CardContent>
                <ChannelPieChart data={analytics?.channelBreakdown} loading={isLoading} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Channel Details
                </CardTitle>
                <CardDescription>Breakdown by channel</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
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
                ) : !analytics?.channelBreakdown || analytics.channelBreakdown.length === 0 ? (
                  <div className="flex h-32 items-center justify-center text-muted-foreground">
                    No channel data available
                  </div>
                ) : (
                  <div className="space-y-4">
                    {analytics.channelBreakdown.map((item, index) => (
                      <div key={item.channel} className="space-y-2" data-testid={`channel-${item.channel}`}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium capitalize">{item.channel}</span>
                          <span className="text-muted-foreground">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div 
                            className="h-full transition-all"
                            style={{ 
                              width: `${item.percentage}%`,
                              backgroundColor: CHART_COLORS[index % CHART_COLORS.length]
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
