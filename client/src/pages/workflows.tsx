import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import {
  Search,
  Plus,
  Zap,
  Play,
  Pause,
  Trash2,
  Edit,
  Copy,
  Clock,
  MessageSquare,
  Calendar,
  Tag,
  MoreVertical,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Settings,
  ArrowLeft,
  Save,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WorkflowBuilder, type WorkflowStep } from "@/components/workflow-builder";
import type { Workflow, WorkflowTemplate } from "@shared/schema";

const triggerIcons: Record<string, React.ReactNode> = {
  message_received: <MessageSquare className="h-4 w-4" />,
  conversation_started: <Zap className="h-4 w-4" />,
  keyword_match: <Tag className="h-4 w-4" />,
  scheduled: <Calendar className="h-4 w-4" />,
  manual: <Play className="h-4 w-4" />,
};

const triggerLabels: Record<string, string> = {
  message_received: "Message Received",
  conversation_started: "Conversation Started",
  keyword_match: "Keyword Match",
  scheduled: "Scheduled",
  manual: "Manual Trigger",
};

function WorkflowCard({ workflow, onEdit, onDelete, onToggle }: { 
  workflow: Workflow; 
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-chart-1/10 text-chart-1';
      case 'paused':
        return 'bg-chart-4/10 text-chart-4';
      case 'draft':
        return 'bg-muted text-muted-foreground';
      case 'archived':
        return 'bg-destructive/10 text-destructive';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Card className="group" data-testid={`workflow-card-${workflow.id}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              {triggerIcons[workflow.trigger] || <Zap className="h-5 w-5 text-primary" />}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold" data-testid={`workflow-name-${workflow.id}`}>
                  {workflow.name}
                </h3>
                <Badge variant="secondary" className={getStatusColor(workflow.status)}>
                  {workflow.status}
                </Badge>
              </div>
              {workflow.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {workflow.description}
                </p>
              )}
              <div className="flex items-center gap-4 pt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  {triggerIcons[workflow.trigger]}
                  {triggerLabels[workflow.trigger] || workflow.trigger}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {workflow.executionCount || 0} runs
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={workflow.status === 'active'}
              onCheckedChange={onToggle}
              disabled={workflow.status === 'draft' || workflow.status === 'archived'}
              data-testid={`workflow-toggle-${workflow.id}`}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" data-testid={`workflow-menu-${workflow.id}`}>
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onEdit} data-testid={`workflow-edit-${workflow.id}`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem data-testid={`workflow-duplicate-${workflow.id}`}>
                  <Copy className="mr-2 h-4 w-4" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={onDelete} 
                  className="text-destructive"
                  data-testid={`workflow-delete-${workflow.id}`}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function TemplateCard({ template, onUse }: { template: WorkflowTemplate; onUse: () => void }) {
  return (
    <Card className="hover-elevate cursor-pointer" onClick={onUse} data-testid={`template-card-${template.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-chart-2/10">
            {triggerIcons[template.trigger] || <Zap className="h-4 w-4 text-chart-2" />}
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-medium">{template.name}</h4>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {template.description}
            </p>
            <Badge variant="outline" className="text-xs mt-2">
              {template.category}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Workflows() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: "",
    description: "",
    trigger: "message_received",
    steps: [] as WorkflowStep[],
  });
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    trigger: "message_received",
  });

  const { data: workflows, isLoading: workflowsLoading } = useQuery<Workflow[]>({
    queryKey: ["/api/workflows"],
  });

  const { data: templates, isLoading: templatesLoading } = useQuery<WorkflowTemplate[]>({
    queryKey: ["/api/workflow-templates"],
  });

  const createWorkflowMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await apiRequest("POST", "/api/workflows", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
      setIsCreateOpen(false);
      setFormData({ name: "", description: "", trigger: "message_received" });
      toast({
        title: "Success",
        description: "Workflow created successfully.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create workflow.",
        variant: "destructive",
      });
    },
  });

  const updateWorkflowMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Workflow> }) => {
      const response = await apiRequest("PATCH", `/api/workflows/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
      setEditingWorkflow(null);
      toast({
        title: "Success",
        description: "Workflow updated successfully.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update workflow.",
        variant: "destructive",
      });
    },
  });

  const deleteWorkflowMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/workflows/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
      toast({
        title: "Success",
        description: "Workflow deleted successfully.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to delete workflow.",
        variant: "destructive",
      });
    },
  });

  const filteredWorkflows = workflows?.filter(w =>
    w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    w.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    createWorkflowMutation.mutate(formData);
  };

  const handleToggleWorkflow = (workflow: Workflow) => {
    const newStatus = workflow.status === 'active' ? 'paused' : 'active';
    updateWorkflowMutation.mutate({ id: workflow.id, data: { status: newStatus } });
  };

  const handleUseTemplate = (template: WorkflowTemplate) => {
    setFormData({
      name: template.name,
      description: template.description || "",
      trigger: template.trigger,
    });
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (workflow: Workflow) => {
    setEditingWorkflow(workflow);
    setEditFormData({
      name: workflow.name,
      description: workflow.description || "",
      trigger: workflow.trigger,
      steps: (workflow.steps as WorkflowStep[]) || [],
    });
    setIsEditOpen(true);
  };

  const handleSaveWorkflow = () => {
    if (!editingWorkflow) return;
    updateWorkflowMutation.mutate({
      id: editingWorkflow.id,
      data: {
        name: editFormData.name,
        description: editFormData.description,
        trigger: editFormData.trigger as Workflow['trigger'],
        steps: editFormData.steps,
      },
    }, {
      onSuccess: () => {
        setIsEditOpen(false);
        setEditingWorkflow(null);
      },
    });
  };

  return (
    <div className="space-y-8 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">
            Workflows
          </h1>
          <p className="text-muted-foreground">
            Automate your customer experience with powerful workflows.
          </p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-workflow">
              <Plus className="mr-2 h-4 w-4" />
              Create Workflow
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Workflow</DialogTitle>
              <DialogDescription>
                Set up a new automation workflow to enhance your customer experience.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateWorkflow} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Workflow Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter workflow name"
                  required
                  data-testid="input-workflow-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this workflow does"
                  data-testid="input-workflow-description"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trigger">Trigger</Label>
                <Select
                  value={formData.trigger}
                  onValueChange={(value) => setFormData({ ...formData, trigger: value })}
                >
                  <SelectTrigger data-testid="select-workflow-trigger">
                    <SelectValue placeholder="Select a trigger" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="message_received">Message Received</SelectItem>
                    <SelectItem value="conversation_started">Conversation Started</SelectItem>
                    <SelectItem value="keyword_match">Keyword Match</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="manual">Manual Trigger</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createWorkflowMutation.isPending}
                  data-testid="button-submit-workflow"
                >
                  {createWorkflowMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                  )}
                  Create Workflow
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search workflows..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
          data-testid="input-search-workflows"
        />
      </div>

      {/* Workflow Templates */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Quick Start Templates</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {templatesLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : templates && templates.length > 0 ? (
            templates.slice(0, 4).map((template) => (
              <TemplateCard 
                key={template.id} 
                template={template} 
                onUse={() => handleUseTemplate(template)}
              />
            ))
          ) : (
            <Card className="col-span-full">
              <CardContent className="flex flex-col items-center justify-center py-8">
                <AlertCircle className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">No templates available</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Workflows List */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Your Workflows</h2>
        <div className="space-y-4">
          {workflowsLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <Skeleton className="h-12 w-12 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-full max-w-md" />
                      <div className="flex gap-4 pt-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-6 w-12" />
                  </div>
                </CardContent>
              </Card>
            ))
          ) : filteredWorkflows && filteredWorkflows.length > 0 ? (
            filteredWorkflows.map((workflow) => (
              <WorkflowCard
                key={workflow.id}
                workflow={workflow}
                onEdit={() => handleOpenEdit(workflow)}
                onDelete={() => deleteWorkflowMutation.mutate(workflow.id)}
                onToggle={() => handleToggleWorkflow(workflow)}
              />
            ))
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Zap className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <h3 className="mb-2 text-lg font-semibold">No Workflows Yet</h3>
                <p className="mb-4 text-center text-muted-foreground">
                  Create your first workflow to automate customer interactions.
                </p>
                <Button onClick={() => setIsCreateOpen(true)} data-testid="button-empty-create">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Workflow
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Edit Workflow Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); if (!open) setEditingWorkflow(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Workflow
            </DialogTitle>
            <DialogDescription>
              Configure your workflow trigger, steps, and actions.
            </DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="settings" className="mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="settings" data-testid="tab-workflow-settings">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </TabsTrigger>
              <TabsTrigger value="steps" data-testid="tab-workflow-steps">
                <Zap className="mr-2 h-4 w-4" />
                Steps
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="settings" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Workflow Name</Label>
                <Input
                  id="edit-name"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  placeholder="Enter workflow name"
                  data-testid="input-edit-workflow-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  placeholder="Describe what this workflow does"
                  data-testid="input-edit-workflow-description"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-trigger">Trigger</Label>
                <Select
                  value={editFormData.trigger}
                  onValueChange={(value) => setEditFormData({ ...editFormData, trigger: value })}
                >
                  <SelectTrigger data-testid="select-edit-workflow-trigger">
                    <SelectValue placeholder="Select a trigger" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="message_received">Message Received</SelectItem>
                    <SelectItem value="conversation_started">Conversation Started</SelectItem>
                    <SelectItem value="keyword_match">Keyword Match</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="manual">Manual Trigger</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  {triggerIcons[editFormData.trigger]}
                </div>
                <div>
                  <p className="font-medium text-sm">{triggerLabels[editFormData.trigger]}</p>
                  <p className="text-xs text-muted-foreground">This workflow will run when this trigger fires</p>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="steps" className="pt-4">
              <WorkflowBuilder
                steps={editFormData.steps}
                onStepsChange={(steps) => setEditFormData({ ...editFormData, steps })}
              />
            </TabsContent>
          </Tabs>
          
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveWorkflow}
              disabled={updateWorkflowMutation.isPending}
              data-testid="button-save-workflow"
            >
              {updateWorkflowMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
