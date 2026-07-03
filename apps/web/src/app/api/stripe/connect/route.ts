import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

// POST /api/stripe/connect — crée (si besoin) le compte Stripe Connect Express du tenant
// et renvoie un lien d'onboarding à usage unique vers lequel rediriger l'opérateur.
export async function POST() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const stripe  = getStripe();
  const appUrl  = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const country = tenant.settings?.pays ?? "CI";

  let accountId = tenant.settings?.stripe_account_id ?? null;

  if (!accountId) {
    try {
      const account = await stripe.accounts.create({
        type:    "express",
        country,
        email:   tenant.email,
        business_type: tenant.type === "COMPANY" ? "company" : "individual",
        capabilities: {
          card_payments: { requested: true },
          transfers:     { requested: true },
        },
        metadata: { tenant_id: tenant.id },
      });
      accountId = account.id;

      await prisma.settings.upsert({
        where:  { tenant_id: tenant.id },
        update: { stripe_account_id: accountId },
        create: { tenant_id: tenant.id, stripe_account_id: accountId },
      });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Erreur Stripe Connect";
      return NextResponse.json(
        { error: `Impossible de créer le compte Stripe pour votre pays (${country}) : ${message}` },
        { status: 400 },
      );
    }
  }

  const accountLink = await stripe.accountLinks.create({
    account:     accountId,
    refresh_url: `${appUrl}/dashboard/parametres?stripe_connect=refresh`,
    return_url:  `${appUrl}/dashboard/parametres?stripe_connect=return`,
    type:        "account_onboarding",
  });

  return NextResponse.json({ url: accountLink.url });
}
