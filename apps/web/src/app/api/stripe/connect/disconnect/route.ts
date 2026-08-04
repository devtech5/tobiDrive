import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

// POST /api/stripe/connect/disconnect — révoque la connexion au compte Stripe du tenant
export async function POST() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const settings = await prisma.settings.findUnique({ where: { tenant_id: tenant!.id } });
  const accountId = settings?.stripe_account_id;
  if (!accountId) {
    return NextResponse.json({ error: "Aucun compte Stripe connecté" }, { status: 400 });
  }

  try {
    await getStripe().oauth.deauthorize({
      client_id: process.env.STRIPE_CONNECT_CLIENT_ID!,
      stripe_user_id: accountId,
    });
  } catch (e) {
    // On efface quand même la référence locale même si la révocation côté Stripe échoue
    // (compte déjà déconnecté manuellement par le tenant, par ex.)
    console.error("[stripe/connect/disconnect] deauthorize a échoué:", e);
  }

  await prisma.settings.update({
    where: { tenant_id: tenant!.id },
    data: { stripe_account_id: null },
  });

  return NextResponse.json({ success: true });
}
