import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateBookingRef } from "@/lib/refs";
import { notifyNewBooking } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const statut    = searchParams.get("statut");
  const vehicleId = searchParams.get("vehicle_id");
  const driverId  = searchParams.get("driver_id");
  const from      = searchParams.get("from");
  const to        = searchParams.get("to");

  const bookings = await prisma.booking.findMany({
    where: {
      tenant_id:  tenant!.id,
      ...(statut    && { statut: statut as never }),
      ...(vehicleId && { vehicle_id: vehicleId }),
      ...(driverId  && { driver_id: driverId }),
      ...(from      && { date_aller: { gte: new Date(from) } }),
      ...(to        && { date_aller: { lte: new Date(to) } }),
    },
    include: {
      vehicle: { select: { id: true, nom: true, type: true } },
      driver:  { select: { id: true, prenom: true, nom: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(bookings);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const {
    vehicle_id, client_prenom, client_nom, client_email, client_telephone,
    depart_adresse, depart_lat, depart_lng, arrivee_adresse, arrivee_lat, arrivee_lng,
    distance_km, duree_minutes, tarif_total, date_aller, passagers,
  } = body;

  if (!vehicle_id || !client_prenom || !client_nom || !date_aller) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicle_id, tenant_id: tenant!.id },
  });
  if (!vehicle) return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });

  if (body.driver_id) {
    const driver = await prisma.driver.findFirst({ where: { id: body.driver_id, tenant_id: tenant!.id } });
    if (!driver) return NextResponse.json({ error: "Chauffeur introuvable" }, { status: 404 });
  }

  const booking = await prisma.booking.create({
    data: {
      id: generateBookingRef("VTC"),
      tenant_id: tenant!.id,
      vehicle_id,
      driver_id: body.driver_id || null,
      client_prenom, client_nom,
      client_email:      client_email               ?? "",
      client_telephone:  body.client_telephone     ?? "",
      client_entreprise: body.client_entreprise    ?? null,
      client_notes:      body.client_notes         ?? null,
      depart_adresse, depart_lat: depart_lat ?? 0, depart_lng: depart_lng ?? 0,
      arrivee_adresse, arrivee_lat: arrivee_lat ?? 0, arrivee_lng: arrivee_lng ?? 0,
      distance_km:   distance_km   ?? 0,
      duree_minutes: duree_minutes ?? 0,
      tarif_total:   tarif_total   ?? 0,
      devise:        body.devise        ?? tenant!.settings?.devise ?? "XOF",
      paiement_mode: body.paiement_mode ?? "DRIVER",
      passagers:     passagers          ?? 1,
      bagages:       body.bagages       ?? 0,
      siege_auto:    body.siege_auto    ?? null,
      pmr:           body.pmr           ?? null,
      options:       body.options       ?? null,
      type_trajet:   body.type_trajet   ?? "ONE_WAY",
      date_aller:    new Date(date_aller),
      date_retour:   body.date_retour   ? new Date(body.date_retour) : null,
      numero_vol:    body.numero_vol    ?? null,
      code_promo:    body.code_promo    ?? null,
      remise:        body.remise        ?? null,
      statut:        "PENDING",
      tracking_token: crypto.randomUUID(),
    },
    include: {
      vehicle: { select: { id: true, nom: true, type: true } },
    },
  });

  notifyNewBooking(booking.id).catch(console.error);

  return NextResponse.json(booking, { status: 201 });
}
