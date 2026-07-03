import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";

export async function POST() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const stripe = getStripe();

  if (!tenant.stripe_customer_id) {
    return NextResponse.json(
      { error: "Aucun abonnement Stripe associé à ce compte" },
      { status: 400 },
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const session = await stripe.billingPortal.sessions.create({
    customer:   tenant.stripe_customer_id,
    return_url: `${appUrl}/dashboard/abonnement`,
  });

  return NextResponse.json({ url: session.url });
}
