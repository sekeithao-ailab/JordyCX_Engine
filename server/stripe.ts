import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

export const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export const PLANS = {
  free: {
    name: 'Free',
    priceId: null,
    price: 0,
    conversations: 100,
    workflows: 3,
    aiResponses: 50,
    features: ['Basic AI responses', 'Web chat channel', '3 workflows', '100 conversations/mo'],
  },
  starter: {
    name: 'Starter',
    priceId: process.env.STRIPE_STARTER_PRICE_ID,
    price: 29,
    conversations: 1000,
    workflows: 10,
    aiResponses: 500,
    features: ['500 AI responses/mo', 'Email channel', '10 workflows', '1,000 conversations/mo', 'Basic analytics'],
  },
  pro: {
    name: 'Pro',
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    price: 99,
    conversations: 10000,
    workflows: 50,
    aiResponses: 5000,
    features: ['5,000 AI responses/mo', 'All channels', '50 workflows', '10,000 conversations/mo', 'Advanced analytics', 'Priority support'],
  },
  enterprise: {
    name: 'Enterprise',
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    price: 299,
    conversations: -1,
    workflows: -1,
    aiResponses: -1,
    features: ['Unlimited AI responses', 'All channels', 'Unlimited workflows', 'Unlimited conversations', 'Custom integrations', 'Dedicated support', 'SLA guarantee'],
  },
};

export type PlanType = keyof typeof PLANS;

export async function createStripeCustomer(email: string, name: string, tenantId: string): Promise<Stripe.Customer | null> {
  if (!stripe) return null;
  
  const customer = await stripe.customers.create({
    email,
    name,
    metadata: { tenantId },
  });
  
  return customer;
}

export async function createCheckoutSession(
  customerId: string,
  priceId: string,
  successUrl: string,
  cancelUrl: string
): Promise<Stripe.Checkout.Session | null> {
  if (!stripe) return null;
  
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: successUrl,
    cancel_url: cancelUrl,
    allow_promotion_codes: true,
  });
  
  return session;
}

export async function createBillingPortalSession(
  customerId: string,
  returnUrl: string
): Promise<Stripe.BillingPortal.Session | null> {
  if (!stripe) return null;
  
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });
  
  return session;
}

export async function getSubscription(subscriptionId: string): Promise<Stripe.Subscription | null> {
  if (!stripe || !subscriptionId) return null;
  
  try {
    return await stripe.subscriptions.retrieve(subscriptionId);
  } catch {
    return null;
  }
}

export async function cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription | null> {
  if (!stripe) return null;
  
  return await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });
}

export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  webhookSecret: string
): Stripe.Event | null {
  if (!stripe) return null;
  
  try {
    return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch {
    return null;
  }
}
