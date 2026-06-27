import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwnedDriver(tenantId: string, id: string) {
  return prisma.driver.findFirst({ where: { id, tenant_id: tenantId } });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const driver = await getOwnedDriver(tenant!.id, id);
  if (!driver) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  // Whitelist — prevent tenant_id or id overwrite
  const data: Record<string, unknown> = {};
  if (body.prenom    !== undefined) data.prenom    = String(body.prenom).trim();
  if (body.nom       !== undefined) data.nom       = String(body.nom).trim();
  if (body.telephone !== undefined) data.telephone = String(body.telephone).trim();
  if (body.email     !== undefined) data.email     = String(body.email).trim();
  if (body.type      !== undefined) data.type      = body.type;
  if (body.statut    !== undefined) data.statut    = body.statut;
  if (body.photo     !== undefined) data.photo     = body.photo;

  const updated = await prisma.driver.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const driver = await getOwnedDriver(tenant!.id, id);
  if (!driver) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.driver.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
