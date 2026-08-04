import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendBookingNotifications } from "@/lib/booking-notifications";
import { getTenantStripe } from "@/lib/tenant-stripe";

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

  const stripe = await getTenantStripe(tenant.id);
  if (!stripe) {
    return NextResponse.json({ error: "Paiement en ligne indisponible pour cet opérateur" }, { status: 400, headers: CORS });
  }

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (e) {
    console.error("[widget/booking/confirm] Stripe session retrieve error:", e);
    const message = e instanceof Error ? e.message : "Erreur lors de la vérification du paiement";
    return NextResponse.json({ success: false, error: message }, { status: 502, headers: CORS });
  }
  if (session.metadata?.booking_id !== booking.id || session.payment_status !== "paid") {
    return NextResponse.json({ success: false, error: "Paiement non confirmé" }, { status: 402, headers: CORS });
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { paiement_statut: "PAID" },
  });

  const vehicle = await prisma.vehicle.findUnique({ where: { id: booking.vehicle_id } });
  if (vehicle) {
    sendBookingNotifications(tenant, tenant.settings, vehicle, updated);
  }

  return NextResponse.json({ success: true, booking_id: booking.id }, { headers: CORS });
}
