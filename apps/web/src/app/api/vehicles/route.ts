import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const vehicles = await prisma.vehicle.findMany({
    where:   { tenant_id: tenant!.id },
    orderBy: [{ ordre: "asc" }, { created_at: "desc" }],
  });

  return NextResponse.json(vehicles);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { nom, type, module, passagers, bagages, quantite, tarif_base, tarif_km,
    tarif_minute, tarif_passager, tarif_minimum, prix_jour, prix_semaine, prix_mois,
    caution, km_inclus, supplement_km, photos } = body;

  if (!nom || !type || !module) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const vehicle = await prisma.vehicle.create({
    data: {
      tenant_id: tenant!.id,
      nom, type, module,
      passagers:     passagers     ?? null,
      bagages:       bagages       ?? null,
      quantite:      quantite      ?? 1,
      tarif_base:    tarif_base    ?? 0,
      tarif_km:      tarif_km      ?? null,
      tarif_minute:  tarif_minute  ?? null,
      tarif_passager: tarif_passager ?? null,
      tarif_minimum: tarif_minimum ?? null,
      prix_jour:     prix_jour     ?? null,
      prix_semaine:  prix_semaine  ?? null,
      prix_mois:     prix_mois     ?? null,
      caution:       caution       ?? null,
      km_inclus:     km_inclus     ?? null,
      supplement_km: supplement_km ?? null,
      photos:        photos        ?? [],
    },
  });

  return NextResponse.json(vehicle, { status: 201 });
}
