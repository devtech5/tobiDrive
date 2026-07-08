import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getOwnedVehicle(tenantId: string, id: string) {
  return prisma.vehicle.findFirst({ where: { id, tenant_id: tenantId } });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const vehicle = await getOwnedVehicle(tenant!.id, id);
  if (!vehicle) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  return NextResponse.json(vehicle);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const vehicle = await getOwnedVehicle(tenant!.id, id);
  if (!vehicle) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  // Whitelist — prevent tenant_id or id overwrite
  const data: Record<string, unknown> = {};
  if (body.nom           !== undefined) data.nom           = String(body.nom).trim();
  if (body.type          !== undefined) data.type          = body.type;
  if (body.passagers     !== undefined) data.passagers     = body.passagers !== null ? Number(body.passagers) : null;
  if (body.bagages       !== undefined) data.bagages       = body.bagages !== null ? Number(body.bagages) : null;
  if (body.quantite      !== undefined) data.quantite      = Number(body.quantite);
  if (body.tarif_km      !== undefined) data.tarif_km      = Number(body.tarif_km);
  if (body.tarif_minute  !== undefined) data.tarif_minute  = Number(body.tarif_minute);
  if (body.prix_jour     !== undefined) data.prix_jour     = body.prix_jour !== null ? Number(body.prix_jour) : null;
  if (body.prix_semaine  !== undefined) data.prix_semaine  = body.prix_semaine !== null ? Number(body.prix_semaine) : null;
  if (body.caution       !== undefined) data.caution       = body.caution !== null ? Number(body.caution) : null;
  if (body.km_inclus     !== undefined) data.km_inclus     = body.km_inclus !== null ? Number(body.km_inclus) : null;
  if (body.supplement_km !== undefined) data.supplement_km = body.supplement_km !== null ? Number(body.supplement_km) : null;
  if (body.photos        !== undefined) data.photos        = body.photos;
  if (body.actif         !== undefined) data.actif         = Boolean(body.actif);
  if (body.module        !== undefined) data.module        = body.module;

  const updated = await prisma.vehicle.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const vehicle = await getOwnedVehicle(tenant!.id, id);
  if (!vehicle) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.vehicle.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
