import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;
  const { id } = await params;

  const order = await prisma.deliveryOrder.findFirst({ where: { id, tenant_id: tenant!.id } });
  if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });

  const stops = await prisma.deliveryStop.findMany({
    where: { delivery_order_id: id },
    orderBy: { ordre: "asc" },
  });
  return NextResponse.json(stops);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;
  const { id } = await params;

  const order = await prisma.deliveryOrder.findFirst({ where: { id, tenant_id: tenant!.id } });
  if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });

  const body = await req.json();
  const { dest_prenom, dest_nom, dest_telephone, dest_adresse, dest_lat, dest_lng, dest_instructions } = body;

  if (!dest_prenom || !dest_nom || !dest_telephone || !dest_adresse) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const count = await prisma.deliveryStop.count({ where: { delivery_order_id: id } });

  const stop = await prisma.deliveryStop.create({
    data: {
      delivery_order_id: id,
      ordre: count,
      dest_prenom, dest_nom, dest_telephone, dest_adresse,
      dest_lat: dest_lat ?? 0,
      dest_lng: dest_lng ?? 0,
      dest_instructions: dest_instructions ?? null,
    },
  });

  return NextResponse.json(stop, { status: 201 });
}
