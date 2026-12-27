import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateBookingRef } from "@/lib/refs";
import { sendBookingNotifications } from "@/lib/booking-notifications";
import { getTenantStripeAccountId, toStripeAmount } from "@/lib/tenant-stripe";
import { getStripe } from "@/lib/stripe";
import { computeBookingPrice, isPlausibleDistance, parsePoint, parseQuantity } from "@/lib/booking-pricing";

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
    include: {
      settings: true,
      forfaits: { where: { actif: true } },
      options:  { where: { actif: true } },
    },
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
    depart_adresse, arrivee_adresse, duree_minutes,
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

  // Le prix et la devise viennent des réglages de l'opérateur, jamais du navigateur
  const settings   = tenant.settings;
  const devise     = settings?.devise ?? "XOF";
  const depart     = parsePoint(body.depart_lat, body.depart_lng);
  const arrivee    = parsePoint(body.arrivee_lat, body.arrivee_lng);
  const distanceKm = Number.isFinite(body.distance_km) && body.distance_km > 0 ? Number(body.distance_km) : 0;
  const roundTrip  = body.type_trajet === "ROUND_TRIP";
  const optionIds: unknown[] = Array.isArray(body.options) ? body.options : [];
  const options    = tenant.options.filter(o => optionIds.includes(o.id));
  const rehausseur = parseQuantity(body.siege_auto?.rehausseur, settings?.rehausseur_max ?? 3);
  const siegeAuto  = parseQuantity(body.siege_auto?.siege_auto, settings?.siege_auto_max ?? 3);
  const tarifTotal = computeBookingPrice({
    vehicleId: vehicle.id,
    tarifKm: vehicle.tarif_km ?? 0,
    distanceKm,
    roundTrip,
    optionsPrix: options.map(o => o.prix),
    rehausseurQty: rehausseur,
    rehausseurPrix: settings?.rehausseur_prix ?? 0,
    siegeAutoQty: siegeAuto,
    siegeAutoPrix: settings?.siege_auto_prix ?? 0,
    depart,
    arrivee,
    fraisApproche: settings?.frais_approche ?? null,
    forfaits: tenant.forfaits,
  });

  const paiementMode = body.paiement_mode === "ONLINE" ? "ONLINE" : "DRIVER";

  // Le paiement en ligne exige un compte Stripe connecté côté tenant — sinon on refuse plutôt que d'accepter une réservation non payable
  const stripeAccountId = paiementMode === "ONLINE" ? await getTenantStripeAccountId(tenant.id) : null;
  if (paiementMode === "ONLINE" && !stripeAccountId) {
    return NextResponse.json({ error: "Paiement en ligne indisponible pour cet opérateur" }, { status: 400, headers: CORS });
  }

  if (paiementMode === "ONLINE" && (!depart || !arrivee || distanceKm === 0 || tarifTotal <= 0)) {
    return NextResponse.json({ error: "Le prix de cette course n'a pas pu être calculé. Vérifiez les adresses ou choisissez le paiement au chauffeur." }, { status: 400, headers: CORS });
  }

  // Le client ne paie jamais un autre prix que celui qu'il a vu
  if (body.tarif_total != null && !(Math.abs(Number(body.tarif_total) - tarifTotal) <= 1)) {
    return NextResponse.json({ error: "Le prix de la course a changé. Revenez en arrière et choisissez à nouveau votre véhicule, ou rechargez la page." }, { status: 409, headers: CORS });
  }

  if (depart && arrivee && distanceKm > 0) {
    const mapsKey = paiementMode === "ONLINE"
      ? process.env.GOOGLE_MAPS_SERVER_KEY || settings?.google_maps_key || process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || null
      : null; // paiement au chauffeur : la vérification à vol d'oiseau suffit
    if (!(await isPlausibleDistance(distanceKm, depart, arrivee, mapsKey))) {
      return NextResponse.json({ error: "La distance du trajet n'a pas pu être vérifiée. Saisissez à nouveau les adresses." }, { status: 400, headers: CORS });
    }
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
      depart_adresse,  depart_lat:  depart?.lat  ?? 0, depart_lng:  depart?.lng  ?? 0,
      arrivee_adresse, arrivee_lat: arrivee?.lat ?? 0, arrivee_lng: arrivee?.lng ?? 0,
      distance_km:   distanceKm,
      duree_minutes: duree_minutes ?? 0,
      tarif_total:   tarifTotal,
      devise,
      paiement_mode:  paiementMode,
      paiement_statut: "PENDING",
      passagers: passagers ?? 1,
      bagages:   bagages   ?? 0,
      siege_auto: rehausseur + siegeAuto > 0 ? { rehausseur, siege_auto: siegeAuto } : undefined,
      pmr:        body.pmr        ?? null,
      options:    options.length > 0 ? options.map(o => o.id) : undefined,
      type_trajet: roundTrip ? "ROUND_TRIP" : "ONE_WAY",
      date_aller:  new Date(date_aller),
      date_retour: roundTrip && body.date_retour ? new Date(body.date_retour) : null,
      numero_vol:  body.numero_vol  ?? null,
      code_promo:  body.code_promo  ?? null,
      remise:      null,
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
            unit_amount: toStripeAmount(tarifTotal, devise),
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
