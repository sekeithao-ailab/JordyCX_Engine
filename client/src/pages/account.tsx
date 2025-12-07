import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useLocation } from "wouter";
import {
  User,
  Building2,
  Bell,
  Shield,
  LogOut,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Zap,
  Check,
  ExternalLink,
} from "lucide-react";

interface Plan {
  name: string;
  priceId: string | null;
  price: number;
  conversations: number;
  workflows: number;
  aiResponses: number;
  features: string[];
}

interface SubscriptionData {
  subscription: {
    id: string;
    plan: string;
    status: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
    stripeCustomerId?: string;
  } | null;
  plan: string;
}

export default function Account() {
  const { toast } = useToast();
  const { user, isLoading } = useAuth();
  const [location] = useLocation();
  
  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    email: "",
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    conversationAlerts: true,
    workflowAlerts: false,
    weeklyDigest: true,
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
      });
    }
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('billing') === 'success') {
      toast({
        title: "Subscription activated!",
        description: "Your plan has been upgraded successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/billing/subscription"] });
      window.history.replaceState({}, '', '/account');
    } else if (params.get('billing') === 'cancelled') {
      toast({
        title: "Checkout cancelled",
        description: "Your subscription was not changed.",
        variant: "destructive",
      });
      window.history.replaceState({}, '', '/account');
    }
  }, [toast]);

  const { data: plans } = useQuery<Record<string, Plan>>({
    queryKey: ["/api/billing/plans"],
  });

  const { data: subscriptionData, isLoading: isLoadingSubscription } = useQuery<SubscriptionData>({
    queryKey: ["/api/billing/subscription"],
    enabled: !!user,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: typeof profileData) => {
      const response = await apiRequest("PATCH", "/api/auth/user", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Success",
        description: "Your profile has been updated.",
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
        description: "Failed to update profile.",
        variant: "destructive",
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async (plan: string) => {
      const response = await apiRequest("POST", "/api/billing/create-checkout-session", { plan });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.sessionUrl) {
        window.location.href = data.sessionUrl;
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start checkout",
        variant: "destructive",
      });
    },
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/billing/create-portal-session", {});
      return response.json();
    },
    onSuccess: (data) => {
      if (data.portalUrl) {
        window.location.href = data.portalUrl;
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to open billing portal",
        variant: "destructive",
      });
    },
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileData);
  };

  const getInitials = () => {
    if (profileData.firstName && profileData.lastName) {
      return `${profileData.firstName[0]}${profileData.lastName[0]}`.toUpperCase();
    }
    if (profileData.email) {
      return profileData.email[0].toUpperCase();
    }
    return "U";
  };

  const currentPlan = subscriptionData?.plan || 'free';

  if (isLoading) {
    return (
      <div className="space-y-8 p-6 lg:p-8">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-6">
                  <Skeleton className="h-20 w-20 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-48" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardContent className="p-6 space-y-4">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">
          Account Settings
        </h1>
        <p className="text-muted-foreground">
          Manage your profile, preferences, and billing.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profile Information
              </CardTitle>
              <CardDescription>
                Update your personal information and profile picture.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="flex items-center gap-6">
                  <Avatar className="h-20 w-20">
                    <AvatarImage 
                      src={user?.profileImageUrl || undefined} 
                      alt="Profile"
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                      {getInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium" data-testid="text-profile-name">
                      {profileData.firstName && profileData.lastName 
                        ? `${profileData.firstName} ${profileData.lastName}`
                        : profileData.email || "User"
                      }
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Your profile picture is managed by your login provider.
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      value={profileData.firstName}
                      onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                      placeholder="Enter your first name"
                      data-testid="input-first-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      value={profileData.lastName}
                      onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                      placeholder="Enter your last name"
                      data-testid="input-last-name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profileData.email}
                    disabled
                    className="bg-muted"
                    data-testid="input-email"
                  />
                  <p className="text-xs text-muted-foreground">
                    Email is managed by your login provider and cannot be changed here.
                  </p>
                </div>

                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={updateProfileMutation.isPending}
                    data-testid="button-save-profile"
                  >
                    {updateProfileMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Subscription & Billing
              </CardTitle>
              <CardDescription>
                Manage your subscription plan and billing details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium">Current Plan</p>
                  <p className="text-sm text-muted-foreground">
                    {plans?.[currentPlan]?.name || 'Free'} Plan
                  </p>
                </div>
                <Badge variant={currentPlan === 'free' ? 'secondary' : 'default'}>
                  {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}
                </Badge>
              </div>

              {subscriptionData?.subscription?.currentPeriodEnd && (
                <div className="text-sm text-muted-foreground">
                  {subscriptionData.subscription.cancelAtPeriodEnd 
                    ? `Your subscription will end on ${new Date(subscriptionData.subscription.currentPeriodEnd).toLocaleDateString()}`
                    : `Next billing date: ${new Date(subscriptionData.subscription.currentPeriodEnd).toLocaleDateString()}`
                  }
                </div>
              )}

              {subscriptionData?.subscription?.stripeCustomerId && (
                <Button 
                  variant="outline" 
                  onClick={() => portalMutation.mutate()}
                  disabled={portalMutation.isPending}
                  data-testid="button-manage-billing"
                >
                  {portalMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="mr-2 h-4 w-4" />
                  )}
                  Manage Billing
                </Button>
              )}

              <Separator />

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {plans && Object.entries(plans).map(([key, plan]) => (
                  <Card key={key} className={`relative ${currentPlan === key ? 'border-primary' : ''}`}>
                    {key === 'pro' && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="bg-primary">Popular</Badge>
                      </div>
                    )}
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">{plan.name}</CardTitle>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold">${plan.price}</span>
                        {plan.price > 0 && <span className="text-muted-foreground">/mo</span>}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <ul className="space-y-2 text-sm">
                        {plan.features.slice(0, 4).map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                    <CardFooter>
                      {currentPlan === key ? (
                        <Button variant="outline" className="w-full" disabled>
                          Current Plan
                        </Button>
                      ) : key === 'free' ? (
                        <Button variant="ghost" className="w-full" disabled>
                          Downgrade
                        </Button>
                      ) : (
                        <Button 
                          className="w-full"
                          onClick={() => checkoutMutation.mutate(key)}
                          disabled={checkoutMutation.isPending}
                          data-testid={`button-upgrade-${key}`}
                        >
                          {checkoutMutation.isPending ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Zap className="mr-2 h-4 w-4" />
                          )}
                          Upgrade
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notification Preferences
              </CardTitle>
              <CardDescription>
                Choose how you want to be notified about activity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive email notifications for important updates.
                  </p>
                </div>
                <Switch
                  checked={notifications.emailNotifications}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, emailNotifications: checked })
                  }
                  data-testid="switch-email-notifications"
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Conversation Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Get notified when new conversations are assigned to you.
                  </p>
                </div>
                <Switch
                  checked={notifications.conversationAlerts}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, conversationAlerts: checked })
                  }
                  data-testid="switch-conversation-alerts"
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Workflow Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications when workflows fail or need attention.
                  </p>
                </div>
                <Switch
                  checked={notifications.workflowAlerts}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, workflowAlerts: checked })
                  }
                  data-testid="switch-workflow-alerts"
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Weekly Digest</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive a weekly summary of your CX performance.
                  </p>
                </div>
                <Switch
                  checked={notifications.weeklyDigest}
                  onCheckedChange={(checked) => 
                    setNotifications({ ...notifications, weeklyDigest: checked })
                  }
                  data-testid="switch-weekly-digest"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Account Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">Plan</span>
                <Badge variant="secondary">
                  {plans?.[currentPlan]?.name || 'Free'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">Status</span>
                <Badge className="bg-chart-1/10 text-chart-1">
                  {subscriptionData?.subscription?.status === 'active' ? 'Active' : 'Free Tier'}
                </Badge>
              </div>
              <Separator />
              {currentPlan === 'free' && (
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => checkoutMutation.mutate('starter')}
                  disabled={checkoutMutation.isPending}
                  data-testid="button-upgrade"
                >
                  <Zap className="mr-2 h-4 w-4" />
                  Upgrade Plan
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <CheckCircle2 className="h-5 w-5 text-chart-1" />
                <div>
                  <p className="text-sm font-medium">Secure Login</p>
                  <p className="text-xs text-muted-foreground">
                    Your account is protected
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Security settings are managed through your login provider.
              </p>
            </CardContent>
          </Card>

          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                Danger Zone
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                variant="outline" 
                className="w-full text-destructive hover:bg-destructive/10"
                asChild
                data-testid="button-logout"
              >
                <a href="/api/logout">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
