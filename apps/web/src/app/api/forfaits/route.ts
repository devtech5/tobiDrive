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
  const { nom, depart, arrivee, vehicule_id, prix, sens, devise } = body;

  if (!nom || !depart || !arrivee || prix === undefined) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const forfait = await prisma.forfait.create({
    data: {
      tenant_id:  tenant!.id,
      nom, depart, arrivee,
      vehicle_id: vehicule_id ?? null,
      prix,
      devise:     devise ?? "XOF",
      sens:       sens   ?? "BOTH",
      actif:      true,
    },
  });

  return NextResponse.json(forfait, { status: 201 });
}
