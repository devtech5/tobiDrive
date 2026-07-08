import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwned(tenantId: string, id: string) {
  return prisma.extraOption.findFirst({ where: { id, tenant_id: tenantId } });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  if (!await getOwned(tenant!.id, id)) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.nom         !== undefined) data.nom         = String(body.nom).trim();
  if (body.description !== undefined) data.description = body.description !== null ? String(body.description).trim() : null;
  if (body.type        !== undefined) data.type        = body.type;
  if (body.prix        !== undefined) data.prix        = Number(body.prix);
  if (body.actif       !== undefined) data.actif       = Boolean(body.actif);
  if (body.ordre       !== undefined) data.ordre       = Number(body.ordre);

  const updated = await prisma.extraOption.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  if (!await getOwned(tenant!.id, id)) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.extraOption.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
