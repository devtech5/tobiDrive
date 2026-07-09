import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const forfaits = await prisma.forfait.findMany({
    where:   { tenant_id: tenant!.id },
    orderBy: { created_at: "asc" },
  });

  return NextResponse.json(forfaits);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { nom, depart, arrivee, depart_lat, depart_lng, arrivee_lat, arrivee_lng, vehicle_id, prix, sens, devise, actif, rayon_km } = body;

  if (!nom || !depart || !arrivee || prix === undefined || !vehicle_id) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const forfait = await prisma.forfait.create({
    data: {
      tenant_id:  tenant!.id,
      nom, depart, arrivee,
      depart_lat:  depart_lat  ?? null,
      depart_lng:  depart_lng  ?? null,
      arrivee_lat: arrivee_lat ?? null,
      arrivee_lng: arrivee_lng ?? null,
      vehicle_id,
      prix,
      devise:     devise ?? "XOF",
      sens:       sens   ?? "BOTH",
      actif:      actif  ?? true,
      rayon_km:   rayon_km !== undefined ? Number(rayon_km) : 1.5,
    },
  });

  return NextResponse.json(forfait, { status: 201 });
}
