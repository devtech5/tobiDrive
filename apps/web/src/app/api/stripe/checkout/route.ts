import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

const PRICE_MAP: Record<string, string | undefined> = {
  STARTER:    process.env.STRIPE_PRICE_STARTER,
  PRO:        process.env.STRIPE_PRICE_PRO,
  ENTERPRISE: process.env.STRIPE_PRICE_ENTERPRISE,
};

export async function POST(req: Request) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json() as { plan?: string };
  const plan = body.plan as "STARTER" | "PRO" | "ENTERPRISE" | undefined;

  if (!plan || !PRICE_MAP[plan]) {
    return NextResponse.json({ error: "Plan invalide" }, { status: 400 });
  }

  const priceId = PRICE_MAP[plan]!;
  const appUrl  = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const stripe  = getStripe();

  let customerId = tenant.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: tenant.email,
      name:  tenant.nom,
      metadata: { tenant_id: tenant.id },
    });
    customerId = customer.id;
    await prisma.tenant.update({
      where: { id: tenant.id },
      data:  { stripe_customer_id: customerId },
    });
  }

  const isAlreadyTrialed = tenant.subscription?.statut !== "TRIALING";

  const session = await stripe.checkout.sessions.create({
    mode:      "subscription",
    customer:  customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/dashboard/abonnement?success=1`,
    cancel_url:  `${appUrl}/dashboard/abonnement`,
    ...(isAlreadyTrialed
      ? {}
      : { subscription_data: { trial_period_days: 14 } }),
    metadata: { tenant_id: tenant.id, plan },
  });

  return NextResponse.json({ url: session.url });
}
