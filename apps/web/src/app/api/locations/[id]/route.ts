import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwnedRental(tenantId: string, id: string) {
  return prisma.rentalOrder.findFirst({ where: { id, tenant_id: tenantId } });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const rental = await getOwnedRental(tenant!.id, id);
  if (!rental) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.statut         !== undefined) data.statut         = body.statut;
  if (body.caution_statut !== undefined) data.caution_statut = body.caution_statut;

  const updated = await prisma.rentalOrder.update({
    where: { id },
    data,
    include: {
      vehicle: { select: { id: true, nom: true, type: true } },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const rental = await getOwnedRental(tenant!.id, id);
  if (!rental) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.rentalOrder.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
