import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Plus,
  Trash2,
  GripVertical,
  MessageSquare,
  Send,
  GitBranch,
  Repeat,
  Globe,
  Clock,
  Tag,
  User,
  CheckCircle2,
  ArrowRight,
  Settings,
  Zap,
  ChevronDown,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

export interface WorkflowStep {
  id: string;
  type: 'send_message' | 'send_email' | 'condition' | 'loop' | 'api_call' | 'delay' | 'assign' | 'tag' | 'end';
  name: string;
  config: Record<string, unknown>;
  children?: WorkflowStep[];
  elseChildren?: WorkflowStep[];
}

interface StepTypeConfig {
  type: WorkflowStep['type'];
  name: string;
  description: string;
  icon: React.ReactNode;
  category: 'actions' | 'logic' | 'integrations';
  color: string;
}

const STEP_TYPES: StepTypeConfig[] = [
  {
    type: 'send_message',
    name: 'Send Message',
    description: 'Send a message to the customer',
    icon: <MessageSquare className="h-4 w-4" />,
    category: 'actions',
    color: 'bg-blue-500',
  },
  {
    type: 'send_email',
    name: 'Send Email',
    description: 'Send an email notification',
    icon: <Send className="h-4 w-4" />,
    category: 'actions',
    color: 'bg-green-500',
  },
  {
    type: 'assign',
    name: 'Assign Agent',
    description: 'Assign conversation to an agent',
    icon: <User className="h-4 w-4" />,
    category: 'actions',
    color: 'bg-purple-500',
  },
  {
    type: 'tag',
    name: 'Add Tag',
    description: 'Add a tag to the conversation',
    icon: <Tag className="h-4 w-4" />,
    category: 'actions',
    color: 'bg-orange-500',
  },
  {
    type: 'delay',
    name: 'Wait/Delay',
    description: 'Wait for a specified duration',
    icon: <Clock className="h-4 w-4" />,
    category: 'actions',
    color: 'bg-gray-500',
  },
  {
    type: 'condition',
    name: 'If/Else Condition',
    description: 'Branch based on conditions',
    icon: <GitBranch className="h-4 w-4" />,
    category: 'logic',
    color: 'bg-yellow-500',
  },
  {
    type: 'loop',
    name: 'Loop',
    description: 'Repeat actions multiple times',
    icon: <Repeat className="h-4 w-4" />,
    category: 'logic',
    color: 'bg-cyan-500',
  },
  {
    type: 'api_call',
    name: 'API Request',
    description: 'Make an external API call',
    icon: <Globe className="h-4 w-4" />,
    category: 'integrations',
    color: 'bg-pink-500',
  },
  {
    type: 'end',
    name: 'End Workflow',
    description: 'Terminate the workflow',
    icon: <CheckCircle2 className="h-4 w-4" />,
    category: 'actions',
    color: 'bg-red-500',
  },
];

function StepConfigForm({ 
  step, 
  onUpdate 
}: { 
  step: WorkflowStep; 
  onUpdate: (config: Record<string, unknown>) => void;
}) {
  const [config, setConfig] = useState(step.config);

  const handleChange = (key: string, value: unknown) => {
    const newConfig = { ...config, [key]: value };
    setConfig(newConfig);
    onUpdate(newConfig);
  };

  switch (step.type) {
    case 'send_message':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Message Content</Label>
            <Textarea
              value={(config.message as string) || ''}
              onChange={(e) => handleChange('message', e.target.value)}
              placeholder="Enter the message to send..."
              rows={4}
            />
            <p className="text-xs text-muted-foreground">
              Use variables like {'{{customer_name}}'}, {'{{conversation_id}}'}, etc.
            </p>
          </div>
          <div className="space-y-2">
            <Label>Message Type</Label>
            <Select
              value={(config.messageType as string) || 'text'}
              onValueChange={(value) => handleChange('messageType', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Text Message</SelectItem>
                <SelectItem value="ai">AI Generated Response</SelectItem>
                <SelectItem value="template">Template Message</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );

    case 'send_email':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Recipient Email</Label>
            <Input
              value={(config.to as string) || ''}
              onChange={(e) => handleChange('to', e.target.value)}
              placeholder="{{customer_email}} or enter email"
            />
          </div>
          <div className="space-y-2">
            <Label>Subject</Label>
            <Input
              value={(config.subject as string) || ''}
              onChange={(e) => handleChange('subject', e.target.value)}
              placeholder="Email subject"
            />
          </div>
          <div className="space-y-2">
            <Label>Body</Label>
            <Textarea
              value={(config.body as string) || ''}
              onChange={(e) => handleChange('body', e.target.value)}
              placeholder="Email body content..."
              rows={4}
            />
          </div>
        </div>
      );

    case 'condition':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Condition Field</Label>
            <Select
              value={(config.field as string) || 'message'}
              onValueChange={(value) => handleChange('field', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="message">Message Content</SelectItem>
                <SelectItem value="channel">Channel</SelectItem>
                <SelectItem value="customer_email">Customer Email</SelectItem>
                <SelectItem value="conversation_status">Conversation Status</SelectItem>
                <SelectItem value="tag">Has Tag</SelectItem>
                <SelectItem value="custom">Custom Expression</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Operator</Label>
            <Select
              value={(config.operator as string) || 'contains'}
              onValueChange={(value) => handleChange('operator', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="equals">Equals</SelectItem>
                <SelectItem value="not_equals">Does Not Equal</SelectItem>
                <SelectItem value="contains">Contains</SelectItem>
                <SelectItem value="not_contains">Does Not Contain</SelectItem>
                <SelectItem value="starts_with">Starts With</SelectItem>
                <SelectItem value="ends_with">Ends With</SelectItem>
                <SelectItem value="regex">Matches Regex</SelectItem>
                <SelectItem value="exists">Exists</SelectItem>
                <SelectItem value="not_exists">Does Not Exist</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Value</Label>
            <Input
              value={(config.value as string) || ''}
              onChange={(e) => handleChange('value', e.target.value)}
              placeholder="Value to compare"
            />
          </div>
        </div>
      );

    case 'loop':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Loop Type</Label>
            <Select
              value={(config.loopType as string) || 'count'}
              onValueChange={(value) => handleChange('loopType', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="count">Fixed Count</SelectItem>
                <SelectItem value="while">While Condition</SelectItem>
                <SelectItem value="foreach">For Each Item</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {config.loopType === 'count' && (
            <div className="space-y-2">
              <Label>Number of Iterations</Label>
              <Input
                type="number"
                value={(config.count as number) || 3}
                onChange={(e) => handleChange('count', parseInt(e.target.value))}
                min={1}
                max={100}
              />
            </div>
          )}
          {config.loopType === 'while' && (
            <div className="space-y-2">
              <Label>Continue While</Label>
              <Input
                value={(config.condition as string) || ''}
                onChange={(e) => handleChange('condition', e.target.value)}
                placeholder="Condition expression"
              />
            </div>
          )}
          {config.loopType === 'foreach' && (
            <div className="space-y-2">
              <Label>Iterate Over</Label>
              <Input
                value={(config.collection as string) || ''}
                onChange={(e) => handleChange('collection', e.target.value)}
                placeholder="Array or collection variable"
              />
            </div>
          )}
          <div className="space-y-2">
            <Label>Max Iterations (Safety Limit)</Label>
            <Input
              type="number"
              value={(config.maxIterations as number) || 10}
              onChange={(e) => handleChange('maxIterations', parseInt(e.target.value))}
              min={1}
              max={1000}
            />
          </div>
        </div>
      );

    case 'api_call':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>HTTP Method</Label>
            <Select
              value={(config.method as string) || 'GET'}
              onValueChange={(value) => handleChange('method', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="GET">GET</SelectItem>
                <SelectItem value="POST">POST</SelectItem>
                <SelectItem value="PUT">PUT</SelectItem>
                <SelectItem value="PATCH">PATCH</SelectItem>
                <SelectItem value="DELETE">DELETE</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>URL</Label>
            <Input
              value={(config.url as string) || ''}
              onChange={(e) => handleChange('url', e.target.value)}
              placeholder="https://api.example.com/endpoint"
            />
          </div>
          <div className="space-y-2">
            <Label>Headers (JSON)</Label>
            <Textarea
              value={(config.headers as string) || '{}'}
              onChange={(e) => handleChange('headers', e.target.value)}
              placeholder='{"Authorization": "Bearer token"}'
              rows={2}
            />
          </div>
          <div className="space-y-2">
            <Label>Request Body (JSON)</Label>
            <Textarea
              value={(config.body as string) || '{}'}
              onChange={(e) => handleChange('body', e.target.value)}
              placeholder='{"key": "value"}'
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Store Response In Variable</Label>
            <Input
              value={(config.responseVariable as string) || ''}
              onChange={(e) => handleChange('responseVariable', e.target.value)}
              placeholder="api_response"
            />
          </div>
        </div>
      );

    case 'delay':
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Duration</Label>
              <Input
                type="number"
                value={(config.duration as number) || 1}
                onChange={(e) => handleChange('duration', parseInt(e.target.value))}
                min={1}
              />
            </div>
            <div className="space-y-2">
              <Label>Unit</Label>
              <Select
                value={(config.unit as string) || 'minutes'}
                onValueChange={(value) => handleChange('unit', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="seconds">Seconds</SelectItem>
                  <SelectItem value="minutes">Minutes</SelectItem>
                  <SelectItem value="hours">Hours</SelectItem>
                  <SelectItem value="days">Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      );

    case 'assign':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Assignment Type</Label>
            <Select
              value={(config.assignType as string) || 'specific'}
              onValueChange={(value) => handleChange('assignType', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="specific">Specific Agent</SelectItem>
                <SelectItem value="round_robin">Round Robin</SelectItem>
                <SelectItem value="least_busy">Least Busy Agent</SelectItem>
                <SelectItem value="team">Team Queue</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {config.assignType === 'specific' && (
            <div className="space-y-2">
              <Label>Agent ID or Email</Label>
              <Input
                value={(config.agentId as string) || ''}
                onChange={(e) => handleChange('agentId', e.target.value)}
                placeholder="agent@example.com"
              />
            </div>
          )}
        </div>
      );

    case 'tag':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Tag Name</Label>
            <Input
              value={(config.tagName as string) || ''}
              onChange={(e) => handleChange('tagName', e.target.value)}
              placeholder="urgent, vip, feedback, etc."
            />
          </div>
          <div className="space-y-2">
            <Label>Action</Label>
            <Select
              value={(config.action as string) || 'add'}
              onValueChange={(value) => handleChange('action', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">Add Tag</SelectItem>
                <SelectItem value="remove">Remove Tag</SelectItem>
                <SelectItem value="toggle">Toggle Tag</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );

    case 'end':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>End Status</Label>
            <Select
              value={(config.status as string) || 'completed'}
              onValueChange={(value) => handleChange('status', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="completed">Completed Successfully</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Final Message (Optional)</Label>
            <Input
              value={(config.message as string) || ''}
              onChange={(e) => handleChange('message', e.target.value)}
              placeholder="Workflow completed"
            />
          </div>
        </div>
      );

    default:
      return (
        <p className="text-muted-foreground">No configuration options available.</p>
      );
  }
}

function StepCard({
  step,
  onDelete,
  onUpdate,
  onAddChild,
  depth = 0,
}: {
  step: WorkflowStep;
  onDelete: () => void;
  onUpdate: (step: WorkflowStep) => void;
  onAddChild: (parentId: string, branch?: 'if' | 'else') => void;
  depth?: number;
}) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const stepType = STEP_TYPES.find((t) => t.type === step.type);

  const hasChildren = step.type === 'condition' || step.type === 'loop';

  return (
    <div className="relative" style={{ marginLeft: depth * 24 }}>
      <div className="flex items-start gap-2">
        <div className="flex items-center gap-1 pt-3">
          <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
          {hasChildren && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </Button>
          )}
        </div>
        <Card className="flex-1 border-l-4" style={{ borderLeftColor: stepType?.color.replace('bg-', '') || 'hsl(var(--border))' }}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-8 w-8 items-center justify-center rounded-md ${stepType?.color} text-white`}>
                  {stepType?.icon}
                </div>
                <div>
                  <p className="font-medium text-sm">{step.name || stepType?.name}</p>
                  <p className="text-xs text-muted-foreground">{stepType?.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsConfigOpen(true)}
                  data-testid={`step-config-${step.id}`}
                >
                  <Settings className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onDelete}
                  className="text-destructive"
                  data-testid={`step-delete-${step.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {hasChildren && isExpanded && (
        <div className="mt-2 space-y-2">
          {step.type === 'condition' && (
            <>
              <div className="ml-8 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-green-50 dark:bg-green-950">
                    If True
                  </Badge>
                </div>
                {step.children?.map((child, index) => (
                  <StepCard
                    key={child.id}
                    step={child}
                    depth={1}
                    onDelete={() => {
                      const newChildren = step.children?.filter((_, i) => i !== index) || [];
                      onUpdate({ ...step, children: newChildren });
                    }}
                    onUpdate={(updatedChild) => {
                      const newChildren = step.children?.map((c, i) =>
                        i === index ? updatedChild : c
                      ) || [];
                      onUpdate({ ...step, children: newChildren });
                    }}
                    onAddChild={onAddChild}
                  />
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-12"
                  onClick={() => onAddChild(step.id, 'if')}
                  data-testid={`add-if-step-${step.id}`}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Add Step
                </Button>
              </div>
              <div className="ml-8 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-red-50 dark:bg-red-950">
                    Else
                  </Badge>
                </div>
                {step.elseChildren?.map((child, index) => (
                  <StepCard
                    key={child.id}
                    step={child}
                    depth={1}
                    onDelete={() => {
                      const newElseChildren = step.elseChildren?.filter((_, i) => i !== index) || [];
                      onUpdate({ ...step, elseChildren: newElseChildren });
                    }}
                    onUpdate={(updatedChild) => {
                      const newElseChildren = step.elseChildren?.map((c, i) =>
                        i === index ? updatedChild : c
                      ) || [];
                      onUpdate({ ...step, elseChildren: newElseChildren });
                    }}
                    onAddChild={onAddChild}
                  />
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-12"
                  onClick={() => onAddChild(step.id, 'else')}
                  data-testid={`add-else-step-${step.id}`}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Add Step
                </Button>
              </div>
            </>
          )}

          {step.type === 'loop' && (
            <div className="ml-8 space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-cyan-50 dark:bg-cyan-950">
                  Loop Body
                </Badge>
              </div>
              {step.children?.map((child, index) => (
                <StepCard
                  key={child.id}
                  step={child}
                  depth={1}
                  onDelete={() => {
                    const newChildren = step.children?.filter((_, i) => i !== index) || [];
                    onUpdate({ ...step, children: newChildren });
                  }}
                  onUpdate={(updatedChild) => {
                    const newChildren = step.children?.map((c, i) =>
                      i === index ? updatedChild : c
                    ) || [];
                    onUpdate({ ...step, children: newChildren });
                  }}
                  onAddChild={onAddChild}
                />
              ))}
              <Button
                variant="outline"
                size="sm"
                className="ml-12"
                onClick={() => onAddChild(step.id, 'if')}
                data-testid={`add-loop-step-${step.id}`}
              >
                <Plus className="mr-1 h-3 w-3" />
                Add Step
              </Button>
            </div>
          )}
        </div>
      )}

      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className={`flex h-8 w-8 items-center justify-center rounded-md ${stepType?.color} text-white`}>
                {stepType?.icon}
              </div>
              Configure {stepType?.name}
            </DialogTitle>
            <DialogDescription>{stepType?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Step Name</Label>
              <Input
                value={step.name}
                onChange={(e) => onUpdate({ ...step, name: e.target.value })}
                placeholder={stepType?.name}
              />
            </div>
            <Separator />
            <StepConfigForm
              step={step}
              onUpdate={(config) => onUpdate({ ...step, config })}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfigOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface WorkflowBuilderProps {
  steps: WorkflowStep[];
  onStepsChange: (steps: WorkflowStep[]) => void;
}

export function WorkflowBuilder({ steps, onStepsChange }: WorkflowBuilderProps) {
  const [isAddStepOpen, setIsAddStepOpen] = useState(false);
  const [addStepTarget, setAddStepTarget] = useState<{ parentId?: string; branch?: 'if' | 'else' } | null>(null);

  const generateId = () => `step_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const addStep = (type: WorkflowStep['type']) => {
    const stepType = STEP_TYPES.find((t) => t.type === type);
    const newStep: WorkflowStep = {
      id: generateId(),
      type,
      name: stepType?.name || type,
      config: {},
      children: type === 'condition' || type === 'loop' ? [] : undefined,
      elseChildren: type === 'condition' ? [] : undefined,
    };

    if (addStepTarget?.parentId) {
      const addToParent = (items: WorkflowStep[]): WorkflowStep[] => {
        return items.map((item) => {
          if (item.id === addStepTarget.parentId) {
            if (addStepTarget.branch === 'else') {
              return { ...item, elseChildren: [...(item.elseChildren || []), newStep] };
            } else {
              return { ...item, children: [...(item.children || []), newStep] };
            }
          }
          if (item.children) {
            return { ...item, children: addToParent(item.children) };
          }
          return item;
        });
      };
      onStepsChange(addToParent(steps));
    } else {
      onStepsChange([...steps, newStep]);
    }

    setIsAddStepOpen(false);
    setAddStepTarget(null);
  };

  const deleteStep = (stepId: string) => {
    const removeStep = (items: WorkflowStep[]): WorkflowStep[] => {
      return items
        .filter((item) => item.id !== stepId)
        .map((item) => ({
          ...item,
          children: item.children ? removeStep(item.children) : undefined,
          elseChildren: item.elseChildren ? removeStep(item.elseChildren) : undefined,
        }));
    };
    onStepsChange(removeStep(steps));
  };

  const updateStep = (stepId: string, updatedStep: WorkflowStep) => {
    const updateInList = (items: WorkflowStep[]): WorkflowStep[] => {
      return items.map((item) => {
        if (item.id === stepId) {
          return updatedStep;
        }
        return {
          ...item,
          children: item.children ? updateInList(item.children) : undefined,
          elseChildren: item.elseChildren ? updateInList(item.elseChildren) : undefined,
        };
      });
    };
    onStepsChange(updateInList(steps));
  };

  const openAddStep = (parentId?: string, branch?: 'if' | 'else') => {
    setAddStepTarget({ parentId, branch });
    setIsAddStepOpen(true);
  };

  const groupedStepTypes = {
    actions: STEP_TYPES.filter((t) => t.category === 'actions'),
    logic: STEP_TYPES.filter((t) => t.category === 'logic'),
    integrations: STEP_TYPES.filter((t) => t.category === 'integrations'),
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Workflow Steps</h3>
          <Badge variant="secondary">{steps.length} steps</Badge>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => openAddStep()}
          data-testid="button-add-step"
        >
          <Plus className="mr-1 h-4 w-4" />
          Add Step
        </Button>
      </div>

      {steps.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="mb-4 h-12 w-12 text-muted-foreground/50" />
            <h4 className="mb-2 text-lg font-medium">No Steps Yet</h4>
            <p className="mb-4 text-center text-muted-foreground">
              Add your first step to define what this workflow does.
            </p>
            <Button onClick={() => openAddStep()} data-testid="button-add-first-step">
              <Plus className="mr-2 h-4 w-4" />
              Add First Step
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="max-h-[600px]">
          <div className="space-y-3">
            {steps.map((step) => (
              <StepCard
                key={step.id}
                step={step}
                onDelete={() => deleteStep(step.id)}
                onUpdate={(updated) => updateStep(step.id, updated)}
                onAddChild={openAddStep}
              />
            ))}
          </div>
        </ScrollArea>
      )}

      <Dialog open={isAddStepOpen} onOpenChange={setIsAddStepOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Workflow Step</DialogTitle>
            <DialogDescription>
              Choose an action to add to your workflow.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground">Actions</h4>
              {groupedStepTypes.actions.map((type) => (
                <Card
                  key={type.type}
                  className="cursor-pointer hover-elevate"
                  onClick={() => addStep(type.type)}
                  data-testid={`add-step-${type.type}`}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-md ${type.color} text-white`}>
                        {type.icon}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{type.name}</p>
                        <p className="text-xs text-muted-foreground">{type.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground">Logic</h4>
              {groupedStepTypes.logic.map((type) => (
                <Card
                  key={type.type}
                  className="cursor-pointer hover-elevate"
                  onClick={() => addStep(type.type)}
                  data-testid={`add-step-${type.type}`}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-md ${type.color} text-white`}>
                        {type.icon}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{type.name}</p>
                        <p className="text-xs text-muted-foreground">{type.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground">Integrations</h4>
              {groupedStepTypes.integrations.map((type) => (
                <Card
                  key={type.type}
                  className="cursor-pointer hover-elevate"
                  onClick={() => addStep(type.type)}
                  data-testid={`add-step-${type.type}`}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-md ${type.color} text-white`}>
                        {type.icon}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{type.name}</p>
                        <p className="text-xs text-muted-foreground">{type.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
