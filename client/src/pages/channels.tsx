import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import type { Channel } from "@shared/schema";
import {
  Globe,
  Mail,
  MessageCircle,
  Smartphone,
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Play,
  Settings,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Power,
  PowerOff,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react";
import { format } from "date-fns";

type ChannelType = {
  id: string;
  name: string;
  description: string;
  icon: string;
  configFields: {
    key: string;
    label: string;
    type: string;
    required: boolean;
    options?: string[];
  }[];
};

const channelIcons: Record<string, typeof Globe> = {
  web: Globe,
  email: Mail,
  whatsapp: MessageCircle,
  sms: Smartphone,
};

export default function Channels() {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [selectedType, setSelectedType] = useState<string>("");
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});

  const [formData, setFormData] = useState<{
    name: string;
    type: string;
    config: Record<string, any>;
    isDefault: boolean;
  }>({
    name: "",
    type: "",
    config: {},
    isDefault: false,
  });

  const { data: channels, isLoading: channelsLoading } = useQuery<Channel[]>({
    queryKey: ["/api/channels"],
  });

  const { data: channelTypes } = useQuery<ChannelType[]>({
    queryKey: ["/api/channels/types"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/channels", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      setIsCreateOpen(false);
      resetForm();
      toast({ title: "Channel created", description: "Your channel has been set up." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create channel", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof formData> }) => {
      const res = await apiRequest("PATCH", `/api/channels/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      setIsEditOpen(false);
      toast({ title: "Channel updated", description: "Your changes have been saved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update channel", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/channels/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      setIsDeleteOpen(false);
      setSelectedChannel(null);
      toast({ title: "Channel deleted", description: "The channel has been removed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete channel", variant: "destructive" });
    },
  });

  const testMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/channels/${id}/test`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      if (data.success) {
        toast({ title: "Connection successful", description: data.message });
      } else {
        toast({ title: "Connection failed", description: data.message, variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to test connection", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/channels/${id}/toggle`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels"] });
      toast({ 
        title: data.status === 'active' ? "Channel activated" : "Channel deactivated",
        description: `The channel is now ${data.status}.`,
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to toggle channel", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      type: "",
      config: {},
      isDefault: false,
    });
    setSelectedType("");
  };

  const openEditDialog = (channel: Channel) => {
    setSelectedChannel(channel);
    setSelectedType(channel.type);
    setFormData({
      name: channel.name,
      type: channel.type,
      config: (channel.config as Record<string, any>) || {},
      isDefault: channel.isDefault || false,
    });
    setIsEditOpen(true);
  };

  const handleTypeSelect = (typeId: string) => {
    setSelectedType(typeId);
    const type = channelTypes?.find(t => t.id === typeId);
    setFormData({
      ...formData,
      type: typeId,
      name: formData.name || type?.name || "",
      config: {},
    });
  };

  const handleConfigChange = (key: string, value: any) => {
    setFormData({
      ...formData,
      config: {
        ...formData.config,
        [key]: value,
      },
    });
  };

  const togglePasswordVisibility = (key: string) => {
    setShowPasswords(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Active</Badge>;
      case 'inactive':
        return <Badge variant="secondary">Inactive</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">Pending</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getChannelIcon = (type: string) => {
    const Icon = channelIcons[type] || Globe;
    return <Icon className="h-5 w-5" />;
  };

  const currentTypeConfig = channelTypes?.find(t => t.id === selectedType);

  return (
    <div className="space-y-8 p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">Channels</h1>
          <p className="text-muted-foreground">
            Connect messaging platforms to receive and respond to customer conversations.
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} data-testid="button-add-channel">
          <Plus className="mr-2 h-4 w-4" />
          Add Channel
        </Button>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Channels</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="inactive">Inactive</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {renderChannelGrid(channels)}
        </TabsContent>
        <TabsContent value="active" className="space-y-4">
          {renderChannelGrid(channels?.filter(c => c.status === 'active'))}
        </TabsContent>
        <TabsContent value="inactive" className="space-y-4">
          {renderChannelGrid(channels?.filter(c => c.status !== 'active'))}
        </TabsContent>
      </Tabs>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Channel</DialogTitle>
            <DialogDescription>
              Connect a new messaging channel to receive customer conversations.
            </DialogDescription>
          </DialogHeader>

          {!selectedType ? (
            <div className="grid grid-cols-2 gap-4 py-4">
              {channelTypes?.map((type) => {
                const Icon = channelIcons[type.id] || Globe;
                return (
                  <Card 
                    key={type.id} 
                    className="cursor-pointer hover-elevate"
                    onClick={() => handleTypeSelect(type.id)}
                    data-testid={`channel-type-${type.id}`}
                  >
                    <CardContent className="flex flex-col items-center gap-3 p-6">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="text-center">
                        <h3 className="font-medium">{type.name}</h3>
                        <p className="text-xs text-muted-foreground">{type.description}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2 mb-4">
                <Button variant="ghost" size="sm" onClick={() => setSelectedType("")}>
                  Back
                </Button>
                <div className="flex items-center gap-2">
                  {getChannelIcon(selectedType)}
                  <span className="font-medium">{currentTypeConfig?.name}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Channel Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="My Email Channel"
                  data-testid="input-channel-name"
                />
              </div>

              {currentTypeConfig?.configFields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={field.key}>
                    {field.label}
                    {field.required && <span className="text-destructive ml-1">*</span>}
                  </Label>
                  {field.type === 'select' ? (
                    <Select
                      value={formData.config[field.key] || ""}
                      onValueChange={(value) => handleConfigChange(field.key, value)}
                    >
                      <SelectTrigger data-testid={`select-${field.key}`}>
                        <SelectValue placeholder={`Select ${field.label}`} />
                      </SelectTrigger>
                      <SelectContent>
                        {field.options?.map((option) => (
                          <SelectItem key={option} value={option}>{option}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : field.type === 'password' ? (
                    <div className="flex gap-2">
                      <Input
                        id={field.key}
                        type={showPasswords[field.key] ? "text" : "password"}
                        value={formData.config[field.key] || ""}
                        onChange={(e) => handleConfigChange(field.key, e.target.value)}
                        data-testid={`input-${field.key}`}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => togglePasswordVisibility(field.key)}
                      >
                        {showPasswords[field.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  ) : (
                    <Input
                      id={field.key}
                      type={field.type === 'color' ? 'color' : field.type === 'number' ? 'number' : 'text'}
                      value={formData.config[field.key] || ""}
                      onChange={(e) => handleConfigChange(field.key, field.type === 'number' ? parseInt(e.target.value) : e.target.value)}
                      placeholder={field.label}
                      data-testid={`input-${field.key}`}
                    />
                  )}
                </div>
              ))}

              <div className="flex items-center gap-2 pt-2">
                <Switch
                  id="isDefault"
                  checked={formData.isDefault}
                  onCheckedChange={(checked) => setFormData({ ...formData, isDefault: checked })}
                />
                <Label htmlFor="isDefault">Set as default channel</Label>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }}>
              Cancel
            </Button>
            {selectedType && (
              <Button
                onClick={() => createMutation.mutate(formData)}
                disabled={createMutation.isPending || !formData.name}
                data-testid="button-create-channel"
              >
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Channel
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedChannel && getChannelIcon(selectedChannel.type)}
              Edit Channel
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Channel Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                data-testid="input-edit-channel-name"
              />
            </div>

            {currentTypeConfig?.configFields.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label htmlFor={`edit-${field.key}`}>
                  {field.label}
                  {field.required && <span className="text-destructive ml-1">*</span>}
                </Label>
                {field.type === 'select' ? (
                  <Select
                    value={formData.config[field.key] || ""}
                    onValueChange={(value) => handleConfigChange(field.key, value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={`Select ${field.label}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {field.options?.map((option) => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : field.type === 'password' ? (
                  <div className="flex gap-2">
                    <Input
                      id={`edit-${field.key}`}
                      type={showPasswords[field.key] ? "text" : "password"}
                      value={formData.config[field.key] || ""}
                      onChange={(e) => handleConfigChange(field.key, e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => togglePasswordVisibility(field.key)}
                    >
                      {showPasswords[field.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                ) : (
                  <Input
                    id={`edit-${field.key}`}
                    type={field.type === 'color' ? 'color' : field.type === 'number' ? 'number' : 'text'}
                    value={formData.config[field.key] || ""}
                    onChange={(e) => handleConfigChange(field.key, field.type === 'number' ? parseInt(e.target.value) : e.target.value)}
                  />
                )}
              </div>
            ))}

            <div className="flex items-center gap-2 pt-2">
              <Switch
                id="edit-isDefault"
                checked={formData.isDefault}
                onCheckedChange={(checked) => setFormData({ ...formData, isDefault: checked })}
              />
              <Label htmlFor="edit-isDefault">Set as default channel</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => selectedChannel && updateMutation.mutate({
                id: selectedChannel.id,
                data: formData,
              })}
              disabled={updateMutation.isPending}
              data-testid="button-save-channel"
            >
              {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Channel</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedChannel?.name}"? This action cannot be undone.
              Any conversations associated with this channel will remain but the channel will be disconnected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => selectedChannel && deleteMutation.mutate(selectedChannel.id)}
            >
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

  function renderChannelGrid(channelList: Channel[] | undefined) {
    if (channelsLoading) {
      return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    if (!channelList || channelList.length === 0) {
      return (
        <Card className="p-12 text-center">
          <CardContent className="flex flex-col items-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <Globe className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">No channels configured</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                Connect messaging channels like Email, WhatsApp, or SMS to start receiving customer conversations.
              </p>
            </div>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-add-channel-empty">
              <Plus className="mr-2 h-4 w-4" />
              Add Your First Channel
            </Button>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {channelList.map((channel) => (
          <Card key={channel.id} className="relative" data-testid={`channel-card-${channel.id}`}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    {getChannelIcon(channel.type)}
                  </div>
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      {channel.name}
                      {channel.isDefault && (
                        <Badge variant="outline" className="text-xs">Default</Badge>
                      )}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground capitalize">{channel.type}</p>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid={`channel-menu-${channel.id}`}>
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => openEditDialog(channel)}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => testMutation.mutate(channel.id)}
                      disabled={testMutation.isPending}
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Test Connection
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => toggleMutation.mutate(channel.id)}>
                      {channel.status === 'active' ? (
                        <>
                          <PowerOff className="mr-2 h-4 w-4" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <Power className="mr-2 h-4 w-4" />
                          Activate
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => {
                        setSelectedChannel(channel);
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
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                {getStatusBadge(channel.status)}
              </div>
              {channel.lastMessageAt && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Last message</span>
                  <span className="text-sm">{format(new Date(channel.lastMessageAt), "MMM d, h:mm a")}</span>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => testMutation.mutate(channel.id)}
                  disabled={testMutation.isPending}
                >
                  {testMutation.isPending ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-1 h-3 w-3" />
                  )}
                  Test
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => openEditDialog(channel)}
                >
                  <Settings className="mr-1 h-3 w-3" />
                  Configure
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }
}
