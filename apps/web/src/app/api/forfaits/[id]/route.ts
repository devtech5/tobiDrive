import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwned(tenantId: string, id: string) {
  return prisma.forfait.findFirst({ where: { id, tenant_id: tenantId } });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  if (!await getOwned(tenant!.id, id)) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.nom          !== undefined) data.nom          = String(body.nom).trim();
  if (body.depart       !== undefined) data.depart       = String(body.depart).trim();
  if (body.arrivee      !== undefined) data.arrivee      = String(body.arrivee).trim();
  if (body.depart_lat   !== undefined) data.depart_lat   = body.depart_lat;
  if (body.depart_lng   !== undefined) data.depart_lng   = body.depart_lng;
  if (body.arrivee_lat  !== undefined) data.arrivee_lat  = body.arrivee_lat;
  if (body.arrivee_lng  !== undefined) data.arrivee_lng  = body.arrivee_lng;
  if (body.vehicle_id   !== undefined) data.vehicle_id   = body.vehicle_id;
  if (body.prix         !== undefined) data.prix         = Number(body.prix);
  if (body.sens         !== undefined) data.sens         = body.sens;
  if (body.actif        !== undefined) data.actif        = Boolean(body.actif);
  if (body.rayon_km     !== undefined) data.rayon_km     = Number(body.rayon_km);

  const updated = await prisma.forfait.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  if (!await getOwned(tenant!.id, id)) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.forfait.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
