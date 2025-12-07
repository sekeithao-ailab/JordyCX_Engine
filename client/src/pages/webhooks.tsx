import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import type { Webhook, WebhookDelivery } from "@shared/schema";
import {
  Webhook as WebhookIcon,
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Play,
  Copy,
  RefreshCw,
  Loader2,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  EyeOff,
  ExternalLink,
  Key,
  Settings,
  Activity,
} from "lucide-react";
import { format } from "date-fns";

type EventType = {
  id: string;
  name: string;
  description: string;
};

export default function Webhooks() {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isSecretVisible, setIsSecretVisible] = useState(false);
  const [selectedWebhook, setSelectedWebhook] = useState<Webhook | null>(null);
  const [webhookDetails, setWebhookDetails] = useState<(Webhook & { deliveries?: WebhookDelivery[] }) | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    url: "",
    events: [] as string[],
    headers: "{}",
    retryCount: 3,
    timeoutSeconds: 30,
  });

  const { data: webhooks, isLoading: webhooksLoading } = useQuery<Webhook[]>({
    queryKey: ["/api/webhooks"],
  });

  const { data: eventTypes } = useQuery<EventType[]>({
    queryKey: ["/api/webhooks/event-types"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/webhooks", {
        ...data,
        events: data.events,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      setIsCreateOpen(false);
      resetForm();
      toast({ title: "Webhook created", description: "Your webhook endpoint has been set up." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create webhook", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof formData & { status: string }> }) => {
      const res = await apiRequest("PATCH", `/api/webhooks/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      setIsEditOpen(false);
      toast({ title: "Webhook updated", description: "Your changes have been saved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update webhook", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/webhooks/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      setIsDeleteOpen(false);
      setSelectedWebhook(null);
      toast({ title: "Webhook deleted", description: "The webhook has been removed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete webhook", variant: "destructive" });
    },
  });

  const testMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/webhooks/${id}/test`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      if (data.success) {
        toast({ title: "Test successful", description: `Webhook responded with status ${data.statusCode}` });
      } else {
        toast({ title: "Test failed", description: data.error || "Webhook test failed", variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to send test", variant: "destructive" });
    },
  });

  const regenerateSecretMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/webhooks/${id}/regenerate-secret`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      toast({ title: "Secret regenerated", description: "Copy the new secret now - it won't be shown again." });
      if (webhookDetails) {
        setWebhookDetails({ ...webhookDetails, secret: data.secret });
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to regenerate secret", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      url: "",
      events: [],
      headers: "{}",
      retryCount: 3,
      timeoutSeconds: 30,
    });
  };

  const openEditDialog = (webhook: Webhook) => {
    setSelectedWebhook(webhook);
    setFormData({
      name: webhook.name,
      url: webhook.url,
      events: webhook.events || [],
      headers: typeof webhook.headers === 'string' ? webhook.headers : JSON.stringify(webhook.headers || {}),
      retryCount: webhook.retryCount || 3,
      timeoutSeconds: webhook.timeoutSeconds || 30,
    });
    setIsEditOpen(true);
  };

  const openDetailsDialog = async (webhook: Webhook) => {
    try {
      const res = await fetch(`/api/webhooks/${webhook.id}`);
      const data = await res.json();
      setWebhookDetails(data);
    } catch (error) {
      toast({ title: "Error", description: "Failed to load webhook details", variant: "destructive" });
    }
  };

  const handleToggleEvent = (eventId: string) => {
    setFormData((prev) => ({
      ...prev,
      events: prev.events.includes(eventId)
        ? prev.events.filter((e) => e !== eventId)
        : [...prev.events, eventId],
    }));
  };

  const toggleWebhookStatus = (webhook: Webhook) => {
    const newStatus = webhook.status === 'active' ? 'paused' : 'active';
    updateMutation.mutate({ id: webhook.id, data: { status: newStatus } });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied", description: `${label} copied to clipboard` });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Active</Badge>;
      case 'paused':
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">Paused</Badge>;
      case 'disabled':
        return <Badge variant="secondary">Disabled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getDeliveryStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'pending':
      case 'retrying':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-8 p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">Webhooks</h1>
          <p className="text-muted-foreground">
            Send real-time notifications to external systems when events occur.
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-webhook">
          <Plus className="mr-2 h-4 w-4" />
          Add Webhook
        </Button>
      </div>

      {webhooksLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : webhooks && webhooks.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {webhooks.map((webhook) => (
            <Card key={webhook.id} className="relative" data-testid={`webhook-card-${webhook.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                      <WebhookIcon className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{webhook.name}</CardTitle>
                      {getStatusBadge(webhook.status)}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" data-testid={`webhook-menu-${webhook.id}`}>
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openDetailsDialog(webhook)}>
                        <Activity className="mr-2 h-4 w-4" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEditDialog(webhook)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => testMutation.mutate(webhook.id)}
                        disabled={testMutation.isPending}
                      >
                        <Play className="mr-2 h-4 w-4" />
                        Send Test
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toggleWebhookStatus(webhook)}>
                        {webhook.status === 'active' ? (
                          <>
                            <Clock className="mr-2 h-4 w-4" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="mr-2 h-4 w-4" />
                            Activate
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => {
                          setSelectedWebhook(webhook);
                          setIsDeleteOpen(true);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Endpoint URL</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 truncate rounded bg-muted px-2 py-1 text-xs">
                      {webhook.url}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={() => copyToClipboard(webhook.url, "URL")}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {webhook.events?.slice(0, 3).map((event) => (
                    <Badge key={event} variant="outline" className="text-xs">
                      {event}
                    </Badge>
                  ))}
                  {webhook.events && webhook.events.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{webhook.events.length - 3} more
                    </Badge>
                  )}
                </div>
                {webhook.lastTriggeredAt && (
                  <p className="text-xs text-muted-foreground">
                    Last triggered: {format(new Date(webhook.lastTriggeredAt), "MMM d, h:mm a")}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <CardContent className="flex flex-col items-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <WebhookIcon className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">No webhooks configured</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                Webhooks let you send real-time data to external services when events happen in your workspace.
              </p>
            </div>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-webhook-empty">
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Webhook
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Webhook</DialogTitle>
            <DialogDescription>
              Set up a webhook endpoint to receive real-time event notifications.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="My Webhook"
                data-testid="input-webhook-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="url">Endpoint URL</Label>
              <Input
                id="url"
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://api.example.com/webhooks"
                data-testid="input-webhook-url"
              />
            </div>
            <div className="space-y-2">
              <Label>Events to Subscribe</Label>
              <div className="grid grid-cols-2 gap-2 rounded-md border p-4">
                {eventTypes?.map((event) => (
                  <div key={event.id} className="flex items-start gap-2">
                    <Checkbox
                      id={event.id}
                      checked={formData.events.includes(event.id)}
                      onCheckedChange={() => handleToggleEvent(event.id)}
                      data-testid={`checkbox-event-${event.id}`}
                    />
                    <div className="space-y-0.5">
                      <label htmlFor={event.id} className="text-sm font-medium cursor-pointer">
                        {event.name}
                      </label>
                      <p className="text-xs text-muted-foreground">{event.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <Collapsible>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between">
                  <span className="text-sm">Advanced Settings</span>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="headers">Custom Headers (JSON)</Label>
                  <Textarea
                    id="headers"
                    value={formData.headers}
                    onChange={(e) => setFormData({ ...formData, headers: e.target.value })}
                    placeholder='{"Authorization": "Bearer token"}'
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="retryCount">Retry Attempts</Label>
                    <Input
                      id="retryCount"
                      type="number"
                      value={formData.retryCount}
                      onChange={(e) => setFormData({ ...formData, retryCount: parseInt(e.target.value) })}
                      min={0}
                      max={5}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timeout">Timeout (seconds)</Label>
                    <Input
                      id="timeout"
                      type="number"
                      value={formData.timeoutSeconds}
                      onChange={(e) => setFormData({ ...formData, timeoutSeconds: parseInt(e.target.value) })}
                      min={5}
                      max={60}
                    />
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate(formData)}
              disabled={createMutation.isPending || !formData.name || !formData.url || formData.events.length === 0}
              data-testid="button-submit-webhook"
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Webhook
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Webhook</DialogTitle>
            <DialogDescription>
              Update your webhook configuration.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                data-testid="input-edit-webhook-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-url">Endpoint URL</Label>
              <Input
                id="edit-url"
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                data-testid="input-edit-webhook-url"
              />
            </div>
            <div className="space-y-2">
              <Label>Events to Subscribe</Label>
              <div className="grid grid-cols-2 gap-2 rounded-md border p-4">
                {eventTypes?.map((event) => (
                  <div key={event.id} className="flex items-start gap-2">
                    <Checkbox
                      id={`edit-${event.id}`}
                      checked={formData.events.includes(event.id)}
                      onCheckedChange={() => handleToggleEvent(event.id)}
                    />
                    <div className="space-y-0.5">
                      <label htmlFor={`edit-${event.id}`} className="text-sm font-medium cursor-pointer">
                        {event.name}
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => selectedWebhook && updateMutation.mutate({
                id: selectedWebhook.id,
                data: formData,
              })}
              disabled={updateMutation.isPending}
              data-testid="button-save-webhook"
            >
              {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!webhookDetails} onOpenChange={(open) => !open && setWebhookDetails(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <WebhookIcon className="h-5 w-5" />
              {webhookDetails?.name}
            </DialogTitle>
          </DialogHeader>
          
          <Tabs defaultValue="overview" className="mt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">
                <Settings className="mr-2 h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="security">
                <Key className="mr-2 h-4 w-4" />
                Security
              </TabsTrigger>
              <TabsTrigger value="deliveries">
                <Activity className="mr-2 h-4 w-4" />
                Deliveries
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-4 pt-4">
              <div className="grid gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Endpoint URL</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-muted px-3 py-2 text-sm break-all">
                      {webhookDetails?.url}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(webhookDetails?.url || "", "URL")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Status</p>
                  {webhookDetails && getStatusBadge(webhookDetails.status)}
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Subscribed Events</p>
                  <div className="flex flex-wrap gap-2">
                    {webhookDetails?.events?.map((event) => (
                      <Badge key={event} variant="outline">{event}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="security" className="space-y-4 pt-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">Signing Secret</p>
                <p className="text-xs text-muted-foreground mb-2">
                  Use this secret to verify webhook signatures in your application.
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2">
                    <code className="flex-1 rounded bg-muted px-3 py-2 text-sm font-mono">
                      {isSecretVisible ? webhookDetails?.secret : "whsec_" + "*".repeat(32)}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsSecretVisible(!isSecretVisible)}
                    >
                      {isSecretVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(webhookDetails?.secret || "", "Secret")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => webhookDetails && regenerateSecretMutation.mutate(webhookDetails.id)}
                disabled={regenerateSecretMutation.isPending}
              >
                {regenerateSecretMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Regenerate Secret
              </Button>
            </TabsContent>
            
            <TabsContent value="deliveries" className="space-y-4 pt-4">
              {webhookDetails?.deliveries && webhookDetails.deliveries.length > 0 ? (
                <div className="space-y-2">
                  {webhookDetails.deliveries.map((delivery) => (
                    <Card key={delivery.id} className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {getDeliveryStatusIcon(delivery.status)}
                          <div>
                            <p className="text-sm font-medium">{delivery.eventType}</p>
                            <p className="text-xs text-muted-foreground">
                              {delivery.createdAt && format(new Date(delivery.createdAt), "MMM d, h:mm:ss a")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {delivery.responseCode && (
                            <Badge variant={delivery.responseCode >= 200 && delivery.responseCode < 300 ? "outline" : "destructive"}>
                              HTTP {delivery.responseCode}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {delivery.attempts} attempt{delivery.attempts !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                      {delivery.errorMessage && (
                        <p className="mt-2 text-xs text-destructive">{delivery.errorMessage}</p>
                      )}
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  No delivery attempts yet
                </div>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Webhook</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedWebhook?.name}"? This action cannot be undone.
              All delivery history will also be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => selectedWebhook && deleteMutation.mutate(selectedWebhook.id)}
            >
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
