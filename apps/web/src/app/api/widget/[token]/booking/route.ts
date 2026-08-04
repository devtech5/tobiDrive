import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateBookingRef } from "@/lib/refs";
import { sendBookingNotifications } from "@/lib/booking-notifications";
import { getTenantStripeAccountId, toStripeAmount } from "@/lib/tenant-stripe";
import { getStripe } from "@/lib/stripe";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { headers: CORS });
}

// POST /api/widget/[token]/booking — réservation publique depuis le widget
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  const tenant = await prisma.tenant.findUnique({
    where: { widget_token: token },
    include: { settings: true },
  });
  if (!tenant) {
    return NextResponse.json({ error: "Token invalide" }, { status: 404, headers: CORS });
  }
  if (tenant.statut !== "ACTIVE") {
    return NextResponse.json({ error: "Ce compte n'est pas encore actif" }, { status: 403, headers: CORS });
  }

  const body = await req.json();
  const {
    vehicle_id, client_prenom, client_nom, client_email, client_telephone,
    depart_adresse, depart_lat, depart_lng,
    arrivee_adresse, arrivee_lat, arrivee_lng,
    distance_km, duree_minutes, tarif_total,
    date_aller, passagers, bagages,
  } = body;

  if (!vehicle_id || !client_prenom || !client_nom || !client_email || !date_aller || !depart_adresse || !arrivee_adresse) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400, headers: CORS });
  }

  // Vérifier que le véhicule appartient bien à cet opérateur
  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicle_id, tenant_id: tenant.id, actif: true },
  });
  if (!vehicle) {
    return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404, headers: CORS });
  }

  const devise = body.devise ?? tenant.settings?.devise ?? "XOF";
  const paiementMode = body.paiement_mode === "ONLINE" ? "ONLINE" : "DRIVER";

  // Le paiement en ligne exige un compte Stripe connecté côté tenant — sinon on refuse plutôt que d'accepter une réservation non payable
  const stripeAccountId = paiementMode === "ONLINE" ? await getTenantStripeAccountId(tenant.id) : null;
  if (paiementMode === "ONLINE" && !stripeAccountId) {
    return NextResponse.json({ error: "Paiement en ligne indisponible pour cet opérateur" }, { status: 400, headers: CORS });
  }

  const booking = await prisma.booking.create({
    data: {
      id: generateBookingRef("VTC"),
      tenant_id: tenant.id,
      vehicle_id,
      client_prenom, client_nom, client_email,
      client_telephone:  client_telephone  ?? "",
      client_entreprise: body.client_entreprise ?? null,
      client_notes:      body.client_notes      ?? null,
      depart_adresse, depart_lat:  depart_lat  ?? 0, depart_lng:  depart_lng  ?? 0,
      arrivee_adresse, arrivee_lat: arrivee_lat ?? 0, arrivee_lng: arrivee_lng ?? 0,
      distance_km:   distance_km   ?? 0,
      duree_minutes: duree_minutes ?? 0,
      tarif_total:   tarif_total   ?? 0,
      devise,
      paiement_mode:  paiementMode,
      paiement_statut: "PENDING",
      passagers: passagers ?? 1,
      bagages:   bagages   ?? 0,
      siege_auto: body.siege_auto ?? null,
      pmr:        body.pmr        ?? null,
      options:    body.options    ?? null,
      type_trajet: body.type_trajet ?? "ONE_WAY",
      date_aller:  new Date(date_aller),
      date_retour: body.date_retour ? new Date(body.date_retour) : null,
      numero_vol:  body.numero_vol  ?? null,
      code_promo:  body.code_promo  ?? null,
      remise:      body.remise      ?? null,
      statut: "PENDING",
    },
  });

  // Paiement au chauffeur : réservation confirmée immédiatement, notifications tout de suite
  if (paiementMode === "DRIVER") {
    sendBookingNotifications(tenant, tenant.settings, vehicle, booking);
    return NextResponse.json({ booking_id: booking.id, statut: "PENDING" }, { status: 201, headers: CORS });
  }

  // Paiement en ligne : on ne notifie qu'une fois le paiement confirmé (voir /booking/[id]/confirm) —
  // ici on crée juste la session Stripe Checkout sur le compte propre du tenant
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  try {
    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        customer_email: client_email,
        line_items: [{
          price_data: {
            currency: devise.toLowerCase(),
            product_data: { name: `Réservation VTC — ${vehicle.nom}` },
            unit_amount: toStripeAmount(tarif_total ?? 0, devise),
          },
          quantity: 1,
        }],
        success_url: `${appUrl}/paiement/confirmation?token=${token}&booking_id=${booking.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url:  `${appUrl}/paiement/annule?token=${token}&booking_id=${booking.id}`,
        metadata: { booking_id: booking.id, tenant_id: tenant.id },
      },
      { stripeAccount: stripeAccountId! },
    );

    return NextResponse.json(
      { booking_id: booking.id, statut: "PENDING", checkout_url: session.url },
      { status: 201, headers: CORS },
    );
  } catch (e) {
    console.error("[widget/booking] Stripe checkout session error:", e);
    const message = e instanceof Error ? e.message : "Erreur lors de la création du paiement";
    return NextResponse.json({ error: `Paiement en ligne indisponible : ${message}` }, { status: 502, headers: CORS });
  }
}
