import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const vehicleId = searchParams.get("vehicle_id");

  const blocks = await prisma.blockedSlot.findMany({
    where: {
      tenant_id: tenant!.id,
      ...(vehicleId && { vehicle_id: vehicleId }),
    },
    orderBy: { date_debut: "asc" },
  });

  return NextResponse.json(blocks);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { vehicle_id, date_debut, date_fin, motif } = body;

  if (!vehicle_id || !date_debut || !date_fin) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const vehicle = await prisma.vehicle.findFirst({
    where: { id: vehicle_id, tenant_id: tenant!.id },
  });
  if (!vehicle) return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });

  const block = await prisma.blockedSlot.create({
    data: {
      tenant_id: tenant!.id,
      vehicle_id,
      date_debut: new Date(date_debut),
      date_fin:   new Date(date_fin),
      motif:      motif ?? "autre",
    },
  });

  return NextResponse.json(block, { status: 201 });
}
