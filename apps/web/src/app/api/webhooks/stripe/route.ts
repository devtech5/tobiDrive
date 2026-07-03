import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const PRICE_TO_PLAN: Record<string, "STARTER" | "PRO" | "ENTERPRISE"> = {
  [process.env.STRIPE_PRICE_STARTER!]:    "STARTER",
  [process.env.STRIPE_PRICE_PRO!]:        "PRO",
  [process.env.STRIPE_PRICE_ENTERPRISE!]: "ENTERPRISE",
};

function mapStatus(status: Stripe.Subscription.Status): "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELLED" {
  switch (status) {
    case "trialing":   return "TRIALING";
    case "active":     return "ACTIVE";
    case "past_due":   return "PAST_DUE";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
      return "CANCELLED";
    default:           return "ACTIVE";
  }
}

async function upsertSubscription(sub: Stripe.Subscription) {
  const tenantId = sub.metadata?.tenant_id;
  if (!tenantId) return;

  const item             = sub.items.data[0];
  const priceId          = item?.price?.id ?? null;
  const plan             = (priceId && PRICE_TO_PLAN[priceId]) ?? undefined;
  const statut           = mapStatus(sub.status);
  // In API version 2026-06-24.dahlia, period dates live on the subscription item
  const periodStart      = item?.current_period_start ? new Date(item.current_period_start * 1000) : null;
  const periodEnd        = item?.current_period_end   ? new Date(item.current_period_end   * 1000) : null;

  await prisma.subscription.upsert({
    where:  { tenant_id: tenantId },
    create: {
      tenant_id:            tenantId,
      stripe_sub_id:        sub.id,
      stripe_price_id:      priceId,
      ...(plan ? { plan } : {}),
      statut,
      trial_ends_at:        sub.trial_end ? new Date(sub.trial_end * 1000) : null,
      current_period_start: periodStart,
      current_period_end:   periodEnd,
    },
    update: {
      stripe_sub_id:        sub.id,
      stripe_price_id:      priceId,
      ...(plan ? { plan } : {}),
      statut,
      trial_ends_at:        sub.trial_end ? new Date(sub.trial_end * 1000) : null,
      current_period_start: periodStart,
      current_period_end:   periodEnd,
    },
  });
}

export async function POST(req: Request) {
  const body = await req.text();
  const sig  = (await headers()).get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "Signature manquante" }, { status: 400 });
  }

  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      await upsertSubscription(sub);
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const tenantId = sub.metadata?.tenant_id;
      if (tenantId) {
        await prisma.subscription.updateMany({
          where: { tenant_id: tenantId },
          data:  { statut: "CANCELLED", cancelled_at: new Date() },
        });
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = typeof invoice.customer === "string"
        ? invoice.customer
        : invoice.customer?.id;
      if (customerId) {
        await prisma.tenant.updateMany({
          where: { stripe_customer_id: customerId },
          data:  {},
        });
        const tenant = await prisma.tenant.findFirst({
          where: { stripe_customer_id: customerId },
        });
        if (tenant) {
          await prisma.subscription.updateMany({
            where: { tenant_id: tenant.id },
            data:  { statut: "PAST_DUE" },
          });
        }
      }
      break;
    }

    case "checkout.session.completed": {
      const session   = event.data.object as Stripe.Checkout.Session;
      const tenantId  = session.metadata?.tenant_id;
      const subId     = typeof session.subscription === "string"
        ? session.subscription
        : session.subscription?.id;

      if (tenantId && subId) {
        const sub = await stripe.subscriptions.retrieve(subId);
        // ensure metadata propagated for future events
        if (!sub.metadata?.tenant_id) {
          await stripe.subscriptions.update(subId, {
            metadata: { tenant_id: tenantId },
          });
        }
        await upsertSubscription({ ...sub, metadata: { ...sub.metadata, tenant_id: tenantId } });
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
