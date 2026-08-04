import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

// GET /api/stripe/connect/status — état de la connexion Stripe du tenant courant
export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const settings = await prisma.settings.findUnique({ where: { tenant_id: tenant!.id } });
  const accountId = settings?.stripe_account_id;
  if (!accountId) {
    return NextResponse.json({ connected: false });
  }

  try {
    const account = await getStripe().accounts.retrieve(accountId);
    return NextResponse.json({
      connected: true,
      account_id: accountId,
      charges_enabled: account.charges_enabled,
      details_submitted: account.details_submitted,
      email: account.email,
    });
  } catch (e) {
    console.error("[stripe/connect/status] retrieve a échoué:", e);
    return NextResponse.json({
      connected: true,
      account_id: accountId,
      charges_enabled: false,
      details_submitted: false,
    });
  }
}
