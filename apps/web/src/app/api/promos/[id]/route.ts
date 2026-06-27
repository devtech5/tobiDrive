import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwned(tenantId: string, id: string) {
  return prisma.promoCode.findFirst({ where: { id, tenant_id: tenantId } });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const promo = await getOwned(tenant!.id, id);
  if (!promo) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (body.code             !== undefined) data.code             = String(body.code).toUpperCase().trim();
  if (body.type             !== undefined) data.type             = body.type;
  if (body.valeur           !== undefined) data.valeur           = parseFloat(body.valeur);
  if ("max_utilisations"    in body)       data.max_utilisations = body.max_utilisations ? parseInt(body.max_utilisations, 10) : null;
  if ("date_expiration"     in body)       data.date_expiration  = body.date_expiration ? new Date(body.date_expiration) : null;
  if (body.actif            !== undefined) data.actif            = body.actif;

  const updated = await prisma.promoCode.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const promo = await getOwned(tenant!.id, id);
  if (!promo) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  if (promo.utilisations === 0) {
    await prisma.promoCode.delete({ where: { id } });
    return NextResponse.json({ ok: true, deleted: true });
  }

  // Already used — deactivate instead of deleting to preserve history
  const updated = await prisma.promoCode.update({ where: { id }, data: { actif: false } });
  return NextResponse.json({ ok: true, deleted: false, promo: updated });
}
