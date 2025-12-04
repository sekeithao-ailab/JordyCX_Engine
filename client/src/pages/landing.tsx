import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { 
  MessageSquare, 
  Zap, 
  BarChart3, 
  Users, 
  Bot, 
  Workflow,
  Shield,
  Globe,
  ArrowRight,
  CheckCircle2
} from "lucide-react";

export default function Landing() {
  const features = [
    {
      icon: MessageSquare,
      title: "Multi-Channel Messaging",
      description: "Unified inbox for web chat, email, and more. Engage customers on their preferred channel.",
    },
    {
      icon: Bot,
      title: "AI-Powered Responses",
      description: "Intelligent AI assistant that understands context and provides accurate, helpful responses.",
    },
    {
      icon: Workflow,
      title: "Workflow Automation",
      description: "Build powerful automation workflows with our visual editor. No coding required.",
    },
    {
      icon: BarChart3,
      title: "Real-Time Analytics",
      description: "Track conversations, response times, and customer satisfaction with detailed dashboards.",
    },
    {
      icon: Users,
      title: "Team Collaboration",
      description: "Assign conversations, share notes, and collaborate seamlessly with your team.",
    },
    {
      icon: Shield,
      title: "Enterprise Security",
      description: "SOC 2 compliant with data encryption, role-based access, and audit logging.",
    },
  ];

  const benefits = [
    "Reduce response time by 80%",
    "Handle 10x more conversations",
    "Improve customer satisfaction",
    "Lower support costs",
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-semibold tracking-tight">HeyJordy</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild data-testid="link-login">
              <a href="/api/login">Sign In</a>
            </Button>
            <Button asChild data-testid="button-get-started">
              <a href="/api/login">
                Get Started
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5" />
        <div className="container relative mx-auto px-6 py-24 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-muted/50 px-4 py-1.5 text-sm">
              <Globe className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">Trusted by 1,000+ businesses worldwide</span>
            </div>
            <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              AI-Powered Customer Experience
              <span className="block text-primary">That Actually Works</span>
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground sm:text-xl">
              HeyJordy is the all-in-one CX platform that helps you deliver exceptional 
              customer support with AI automation, workflow management, and real-time analytics.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button size="lg" className="min-w-[180px]" asChild data-testid="button-hero-cta">
                <a href="/api/login">
                  Start Free Trial
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button size="lg" variant="outline" className="min-w-[180px]" data-testid="button-watch-demo">
                Watch Demo
              </Button>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-sm text-muted-foreground">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-chart-1" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard Preview */}
      <section className="border-y bg-muted/30 py-16">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-5xl">
            <Card className="overflow-hidden border-2">
              <CardContent className="p-0">
                <div className="bg-sidebar p-4">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-destructive/60" />
                    <div className="h-3 w-3 rounded-full bg-chart-4/60" />
                    <div className="h-3 w-3 rounded-full bg-chart-1/60" />
                    <span className="ml-4 text-sm text-muted-foreground">HeyJordy Dashboard</span>
                  </div>
                </div>
                <div className="grid grid-cols-12 divide-x">
                  {/* Sidebar Preview */}
                  <div className="col-span-3 bg-sidebar p-4">
                    <div className="space-y-2">
                      <div className="h-8 rounded-md bg-sidebar-accent" />
                      <div className="h-8 rounded-md bg-transparent" />
                      <div className="h-8 rounded-md bg-transparent" />
                      <div className="h-8 rounded-md bg-transparent" />
                    </div>
                  </div>
                  {/* Main Content Preview */}
                  <div className="col-span-9 bg-background p-6">
                    <div className="mb-6 grid grid-cols-4 gap-4">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="rounded-lg border bg-card p-4">
                          <div className="mb-2 h-3 w-16 rounded bg-muted" />
                          <div className="h-6 w-12 rounded bg-primary/20" />
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-lg border bg-card p-4">
                        <div className="mb-4 h-3 w-24 rounded bg-muted" />
                        <div className="h-32 rounded bg-muted/50" />
                      </div>
                      <div className="rounded-lg border bg-card p-4">
                        <div className="mb-4 h-3 w-24 rounded bg-muted" />
                        <div className="space-y-2">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="h-8 rounded bg-muted/50" />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything You Need to Deliver
              <span className="block">Exceptional Customer Experience</span>
            </h2>
            <p className="text-lg text-muted-foreground">
              Powerful features designed to help your team provide faster, smarter support.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <Card key={index} className="group transition-all hover-elevate">
                <CardContent className="p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t bg-primary py-20">
        <div className="container mx-auto px-6 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
            Ready to Transform Your Customer Experience?
          </h2>
          <p className="mx-auto mb-8 max-w-xl text-lg text-primary-foreground/80">
            Join thousands of businesses using HeyJordy to deliver exceptional support.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" variant="secondary" className="min-w-[180px]" asChild data-testid="button-cta-trial">
              <a href="/api/login">
                Start Free Trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="min-w-[180px] border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
              data-testid="button-cta-demo"
            >
              Schedule Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-12">
        <div className="container mx-auto px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                  <Zap className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="text-lg font-semibold">HeyJordy</span>
              </div>
              <p className="text-sm text-muted-foreground">
                AI-powered customer experience platform for modern businesses.
              </p>
            </div>
            <div>
              <h4 className="mb-4 text-sm font-semibold">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Features</li>
                <li>Pricing</li>
                <li>Integrations</li>
                <li>API</li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 text-sm font-semibold">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>About</li>
                <li>Blog</li>
                <li>Careers</li>
                <li>Contact</li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 text-sm font-semibold">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
                <li>Security</li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t pt-8 text-center text-sm text-muted-foreground">
            <p>2024 HeyJordy. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
