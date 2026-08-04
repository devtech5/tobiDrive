import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { buildConnectState, getConnectAuthorizeUrl } from "@/lib/stripe-connect";

// GET /api/stripe/connect/authorize — démarre la connexion OAuth au compte Stripe du tenant
export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const state = buildConnectState(tenant!.id);
  return NextResponse.redirect(getConnectAuthorizeUrl(state));
}
