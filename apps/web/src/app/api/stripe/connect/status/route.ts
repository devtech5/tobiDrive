import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";

// GET /api/stripe/connect/status — statut en direct du compte Stripe Connect du tenant (pas de cache DB, toujours à jour)
export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const accountId = tenant.settings?.stripe_account_id;
  if (!accountId) {
    return NextResponse.json({ connected: false });
  }

  const stripe = getStripe();

  try {
    const account = await stripe.accounts.retrieve(accountId);
    return NextResponse.json({
      connected:        true,
      charges_enabled:  account.charges_enabled,
      payouts_enabled:  account.payouts_enabled,
      details_submitted: account.details_submitted,
      requirements_due: account.requirements?.currently_due ?? [],
    });
  } catch {
    return NextResponse.json({ connected: false });
  }
}
