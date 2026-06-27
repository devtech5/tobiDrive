import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const statut   = searchParams.get("statut");
  const driverId = searchParams.get("driver_id");
  const from     = searchParams.get("from");
  const to       = searchParams.get("to");

  const livraisons = await prisma.deliveryOrder.findMany({
    where: {
      tenant_id: tenant!.id,
      ...(statut   && { statut: statut as never }),
      ...(driverId && { driver_id: driverId }),
      ...(from     && { date_collecte: { gte: new Date(from) } }),
      ...(to       && { date_collecte: { lte: new Date(to) } }),
    },
    include: {
      vehicle: { select: { id: true, nom: true, type: true } },
      driver:  { select: { id: true, prenom: true, nom: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(livraisons);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const {
    vehicle_id,
    cmd_prenom, cmd_nom, cmd_telephone, cmd_email,
    exp_prenom, exp_nom, exp_telephone, exp_adresse,
    dest_prenom, dest_nom, dest_telephone, dest_adresse,
    description, date_collecte,
  } = body;

  if (
    !vehicle_id || !cmd_prenom || !cmd_nom || !cmd_telephone || !cmd_email ||
    !exp_prenom || !exp_nom || !exp_telephone || !exp_adresse ||
    !dest_prenom || !dest_nom || !dest_telephone || !dest_adresse ||
    !description || !date_collecte
  ) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicle_id, tenant_id: tenant!.id },
  });
  if (!vehicle) return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });

  const livraison = await prisma.deliveryOrder.create({
    data: {
      tenant_id: tenant!.id,
      vehicle_id,
      // Commanditaire
      cmd_prenom, cmd_nom, cmd_telephone, cmd_email,
      // Expéditeur
      exp_prenom, exp_nom, exp_telephone, exp_adresse,
      exp_lat:           body.exp_lat           ?? 0,
      exp_lng:           body.exp_lng           ?? 0,
      exp_instructions:  body.exp_instructions  ?? null,
      // Destinataire
      dest_prenom, dest_nom, dest_telephone, dest_adresse,
      dest_lat:          body.dest_lat          ?? 0,
      dest_lng:          body.dest_lng          ?? 0,
      dest_instructions: body.dest_instructions ?? null,
      // Colis
      description,
      poids_kg:         body.poids_kg         ?? null,
      taille:           body.taille           ?? null,
      fragile:          body.fragile          ?? false,
      valeur_declaree:  body.valeur_declaree  ?? null,
      photos_colis:     body.photos_colis     ?? [],
      // Livraison
      date_collecte:   new Date(date_collecte),
      type_livraison:  body.type_livraison    ?? "STANDARD",
      // Tarif
      tarif_total:     body.tarif_total       ?? 0,
      devise:          body.devise            ?? tenant!.settings?.devise ?? "XOF",
      paiement_mode:   body.paiement_mode     ?? "DRIVER",
    },
    include: {
      vehicle: { select: { id: true, nom: true, type: true } },
      driver:  { select: { id: true, prenom: true, nom: true } },
    },
  });

  return NextResponse.json(livraison, { status: 201 });
}
