import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwned(tenantId: string, id: string) {
  return prisma.majoration.findFirst({ where: { id, tenant_id: tenantId } });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  if (!await getOwned(tenant!.id, id)) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.nom        !== undefined) data.nom        = String(body.nom).trim();
  if (body.heure_debut !== undefined) data.heure_debut = body.heure_debut;
  if (body.heure_fin  !== undefined) data.heure_fin  = body.heure_fin;
  if (body.jours      !== undefined) data.jours      = body.jours;
  if (body.type       !== undefined) data.type       = body.type;
  if (body.valeur     !== undefined) data.valeur     = Number(body.valeur);
  if (body.vehicle_id !== undefined) data.vehicle_id = body.vehicle_id;
  if (body.actif      !== undefined) data.actif      = Boolean(body.actif);

  const updated = await prisma.majoration.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  if (!await getOwned(tenant!.id, id)) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.majoration.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
