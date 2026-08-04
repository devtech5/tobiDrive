import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantStripeAccountId } from "@/lib/tenant-stripe";
import { getStripe } from "@/lib/stripe";
import { finalizeBookingPayment } from "@/lib/booking-payment";

const CORS = { "Access-Control-Allow-Origin": "*" };

// GET /api/widget/[token]/booking/[id]/confirm?session_id=... — vérifie une session Stripe Checkout
// et finalise la réservation (statut paiement + notifications) une fois le paiement confirmé côté Stripe
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string; id: string }> },
) {
  const { token, id } = await params;
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (!sessionId) {
    return NextResponse.json({ error: "session_id manquant" }, { status: 400, headers: CORS });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { widget_token: token },
    include: { settings: true },
  });
  if (!tenant) {
    return NextResponse.json({ error: "Token invalide" }, { status: 404, headers: CORS });
  }

  const booking = await prisma.booking.findFirst({
    where: { id, tenant_id: tenant.id },
  });
  if (!booking) {
    return NextResponse.json({ error: "Réservation introuvable" }, { status: 404, headers: CORS });
  }

  // Idempotent — si déjà confirmée (ex. rechargement de la page), on ne renvoie pas de nouvelles notifications
  if (booking.paiement_statut === "PAID") {
    return NextResponse.json({ success: true, booking_id: booking.id }, { headers: CORS });
  }

  const stripeAccountId = await getTenantStripeAccountId(tenant.id);
  if (!stripeAccountId) {
    return NextResponse.json({ error: "Paiement en ligne indisponible pour cet opérateur" }, { status: 400, headers: CORS });
  }

  // Fast-path UX au retour du navigateur — le webhook Connect (/api/webhooks/stripe/connect)
  // reste la source de vérité si ce retour n'a jamais lieu (onglet fermé, réseau coupé, etc.)
  let session;
  try {
    session = await getStripe().checkout.sessions.retrieve(sessionId, {}, { stripeAccount: stripeAccountId });
  } catch (e) {
    console.error("[widget/booking/confirm] Stripe session retrieve error:", e);
    const message = e instanceof Error ? e.message : "Erreur lors de la vérification du paiement";
    return NextResponse.json({ success: false, error: message }, { status: 502, headers: CORS });
  }
  if (session.metadata?.booking_id !== booking.id || session.payment_status !== "paid") {
    return NextResponse.json({ success: false, error: "Paiement non confirmé" }, { status: 402, headers: CORS });
  }

  await finalizeBookingPayment(tenant, booking);

  return NextResponse.json({ success: true, booking_id: booking.id }, { headers: CORS });
}
