import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { readConnectState } from "@/lib/stripe-connect";

// GET /api/stripe/connect/callback — retour de Stripe après connexion OAuth du compte du tenant
export async function GET(req: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const redirectTo = (status: "success" | "error") =>
    NextResponse.redirect(`${appUrl}/dashboard/parametres?tab=paiements&stripe_connect=${status}`);

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const oauthError = req.nextUrl.searchParams.get("error");
  if (oauthError || !code || !state) return redirectTo("error");

  const parsed = readConnectState(state);
  if (!parsed) return redirectTo("error");

  try {
    const stripe = getStripe();
    const token = await stripe.oauth.token({ grant_type: "authorization_code", code });
    if (!token.stripe_user_id) return redirectTo("error");

    await prisma.settings.upsert({
      where: { tenant_id: parsed.tenant_id },
      update: { stripe_account_id: token.stripe_user_id },
      create: { tenant_id: parsed.tenant_id, stripe_account_id: token.stripe_user_id },
    });
  } catch (e) {
    console.error("[stripe/connect/callback] échange du code OAuth échoué:", e);
    return redirectTo("error");
  }

  return redirectTo("success");
}
