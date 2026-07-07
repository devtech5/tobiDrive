import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;
  const { id } = await params;

  const existing = await prisma.recurringBooking.findFirst({ where: { id, tenant_id: tenant!.id } });
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (typeof body.actif === "boolean") data.actif = body.actif;
  if (body.tarif_total !== undefined) data.tarif_total = Number(body.tarif_total);
  if (body.heure !== undefined) data.heure = body.heure;
  if (body.date_fin !== undefined) data.date_fin = body.date_fin ? new Date(body.date_fin) : null;

  const updated = await prisma.recurringBooking.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;
  const { id } = await params;

  const existing = await prisma.recurringBooking.findFirst({ where: { id, tenant_id: tenant!.id } });
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.recurringBooking.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
