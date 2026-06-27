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
  const updated = await prisma.driver.update({ where: { id }, data: body });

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
