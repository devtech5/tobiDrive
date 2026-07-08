import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const statut     = searchParams.get("statut");
  const vehicleId  = searchParams.get("vehicle_id");
  const from       = searchParams.get("from");
  const to         = searchParams.get("to");

  const rentals = await prisma.rentalOrder.findMany({
    where: {
      tenant_id: tenant!.id,
      ...(statut    && { statut: statut as never }),
      ...(vehicleId && { vehicle_id: vehicleId }),
      ...(from      && { pickup_datetime: { gte: new Date(from) } }),
      ...(to        && { pickup_datetime: { lte: new Date(to) } }),
    },
    include: {
      vehicle: { select: { id: true, nom: true, type: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(rentals);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const {
    vehicle_id,
    conducteur_prenom, conducteur_nom, conducteur_telephone, conducteur_permis,
    pickup_datetime, return_datetime,
    pickup_adresse, pickup_lat, pickup_lng,
    return_adresse, return_lat, return_lng,
    duree_jours, tarif_total,
  } = body;

  if (!vehicle_id || !conducteur_prenom || !conducteur_nom || !conducteur_telephone ||
      !conducteur_permis || !pickup_datetime || !return_datetime) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicle_id, tenant_id: tenant!.id, module: "LOCATION" },
  });
  if (!vehicle) return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });

  // Refuser si le véhicule est bloqué (maintenance, congés...) sur une partie de la période demandée
  const conflictingBlock = await prisma.blockedSlot.findFirst({
    where: {
      vehicle_id,
      tenant_id: tenant!.id,
      date_debut: { lte: new Date(return_datetime) },
      date_fin:   { gte: new Date(pickup_datetime) },
    },
  });
  if (conflictingBlock) {
    return NextResponse.json({ error: "Véhicule indisponible sur cette période (créneau bloqué)" }, { status: 409 });
  }

  const rental = await prisma.rentalOrder.create({
    data: {
      tenant_id: tenant!.id,
      vehicle_id,
      conducteur_prenom,
      conducteur_nom,
      conducteur_telephone,
      conducteur_email:    body.conducteur_email   ?? null,
      conducteur_permis,
      pickup_datetime:     new Date(pickup_datetime),
      return_datetime:     new Date(return_datetime),
      pickup_adresse:      pickup_adresse           ?? "",
      pickup_lat:          pickup_lat               ?? 0,
      pickup_lng:          pickup_lng               ?? 0,
      return_adresse:      return_adresse           ?? "",
      return_lat:          return_lat               ?? 0,
      return_lng:          return_lng               ?? 0,
      meme_lieu_retour:    body.meme_lieu_retour    ?? true,
      duree_jours:         duree_jours              ?? 1,
      tarif_total:         tarif_total              ?? 0,
      caution:             body.caution             ?? null,
      devise:              body.devise              ?? tenant!.settings?.devise ?? "XOF",
      paiement_mode:       body.paiement_mode       ?? "ONLINE",
      statut:              "PENDING",
    },
    include: {
      vehicle: { select: { id: true, nom: true, type: true } },
    },
  });

  return NextResponse.json(rental, { status: 201 });
}
