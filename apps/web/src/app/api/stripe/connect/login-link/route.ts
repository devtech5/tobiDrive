import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";

// POST /api/stripe/connect/login-link — lien à usage unique vers le dashboard Express du compte connecté
export async function POST() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const accountId = tenant.settings?.stripe_account_id;
  if (!accountId) {
    return NextResponse.json({ error: "Aucun compte Stripe connecté" }, { status: 400 });
  }

  const stripe = getStripe();

  try {
    const link = await stripe.accounts.createLoginLink(accountId);
    return NextResponse.json({ url: link.url });
  } catch {
    return NextResponse.json({ error: "Impossible d'ouvrir le dashboard Stripe" }, { status: 400 });
  }
}
