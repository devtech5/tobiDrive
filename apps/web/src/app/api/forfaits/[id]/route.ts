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
  if (body.nom            !== undefined) data.nom            = String(body.nom).trim();
  if (body.adresse_depart !== undefined) data.adresse_depart = String(body.adresse_depart).trim();
  if (body.adresse_arrivee !== undefined) data.adresse_arrivee = String(body.adresse_arrivee).trim();
  if (body.vehicle_id     !== undefined) data.vehicle_id     = body.vehicle_id;
  if (body.prix_fixe      !== undefined) data.prix_fixe      = Number(body.prix_fixe);
  if (body.sens           !== undefined) data.sens           = body.sens;
  if (body.actif          !== undefined) data.actif          = Boolean(body.actif);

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
