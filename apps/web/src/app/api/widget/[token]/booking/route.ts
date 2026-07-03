import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateBookingRef } from "@/lib/refs";
import { sendBookingConfirmation, sendOperatorNotification } from "@/lib/email";
import { sendSmsBookingConfirmation, sendSmsOperatorNotification, sendWhatsAppBookingConfirmation, sendWhatsAppOperatorNotification } from "@/lib/sms";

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
      paiement_mode:  body.paiement_mode  ?? "DRIVER",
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

  // Données pour les notifications
  const notifData = {
    booking_id:    booking.id,
    client_prenom, client_nom, client_email,
    vehicule:      vehicle.nom,
    depart:        depart_adresse,
    arrivee:       arrivee_adresse,
    date_aller:    new Date(date_aller).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }),
    tarif:         (tarif_total ?? 0).toLocaleString(),
    devise,
    operateur_nom: tenant.nom,
    operateur_telephone: tenant.telephone ?? undefined,
  };

  const s = tenant.settings;
  const notifParams = { client: `${client_prenom} ${client_nom}`, vehicule: vehicle.nom, date: notifData.date_aller, tarif: notifData.tarif, devise };

  // Notifications en parallèle — fire & forget
  Promise.all([
    sendBookingConfirmation(client_email, notifData),
    sendOperatorNotification(tenant.email, notifData),
    ...(s?.notif_sms && client_telephone
      ? [sendSmsBookingConfirmation(client_telephone, { ...notifParams, operateur: tenant.nom })]
      : []
    ),
    ...(s?.notif_sms && tenant.telephone
      ? [sendSmsOperatorNotification(tenant.telephone, notifParams)]
      : []
    ),
    ...(s?.notif_whatsapp && client_telephone
      ? [sendWhatsAppBookingConfirmation(client_telephone, { ...notifParams, operateur: tenant.nom })]
      : []
    ),
    ...(s?.notif_whatsapp && (s.whatsapp_number ?? tenant.telephone)
      ? [sendWhatsAppOperatorNotification((s.whatsapp_number ?? tenant.telephone)!, notifParams)]
      : []
    ),
  ]).catch(console.error);

  return NextResponse.json({ booking_id: booking.id, statut: "PENDING" }, { status: 201, headers: CORS });
}
