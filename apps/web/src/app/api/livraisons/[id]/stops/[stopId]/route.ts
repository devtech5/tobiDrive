import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function assertOwnership(orderId: string, stopId: string, tenantId: string) {
  const order = await prisma.deliveryOrder.findFirst({ where: { id: orderId, tenant_id: tenantId } });
  if (!order) return false;
  const stop = await prisma.deliveryStop.findFirst({ where: { id: stopId, delivery_order_id: orderId } });
  return !!stop;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; stopId: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;
  const { id, stopId } = await params;

  if (!(await assertOwnership(id, stopId, tenant!.id))) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.statut !== undefined) {
    data.statut = body.statut;
    if (body.statut === "DELIVERED") data.delivered_at = new Date();
  }
  if (body.photo_livraison !== undefined) data.photo_livraison = body.photo_livraison;
  if (body.signature !== undefined) data.signature = body.signature;

  const updated = await prisma.deliveryStop.update({ where: { id: stopId }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; stopId: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;
  const { id, stopId } = await params;

  if (!(await assertOwnership(id, stopId, tenant!.id))) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  await prisma.deliveryStop.delete({ where: { id: stopId } });
  return NextResponse.json({ ok: true });
}
