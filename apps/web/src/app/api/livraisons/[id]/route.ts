import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const INCLUDE = {
  vehicle: { select: { id: true, nom: true, type: true } },
  driver:  { select: { id: true, prenom: true, nom: true } },
} as const;

async function getOwnedLivraison(tenantId: string, id: string) {
  return prisma.deliveryOrder.findFirst({
    where: { id, tenant_id: tenantId },
    include: INCLUDE,
  });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const livraison = await getOwnedLivraison(tenant!.id, id);
  if (!livraison) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  return NextResponse.json(livraison);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const exists = await prisma.deliveryOrder.findFirst({ where: { id, tenant_id: tenant!.id } });
  if (!exists) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  // If a driver_id is being set, verify it belongs to the same tenant
  if (body.driver_id) {
    const driver = await prisma.driver.findFirst({
      where: { id: body.driver_id, tenant_id: tenant!.id },
    });
    if (!driver) return NextResponse.json({ error: "Livreur introuvable" }, { status: 404 });
  }

  // Whitelist — prevent tenant_id or financial field overwrites
  const data: Record<string, unknown> = {};
  if (body.statut       !== undefined) data.statut       = body.statut;
  if (body.driver_id    !== undefined) data.driver_id    = body.driver_id;
  if (body.vehicle_id   !== undefined) data.vehicle_id   = body.vehicle_id;
  if (body.nb_tentatives !== undefined) data.nb_tentatives = Number(body.nb_tentatives);
  if (body.photo_collecte   !== undefined) data.photo_collecte   = body.photo_collecte;
  if (body.photo_livraison  !== undefined) data.photo_livraison  = body.photo_livraison;
  if (body.signature        !== undefined) data.signature        = body.signature;

  const updated = await prisma.deliveryOrder.update({
    where: { id },
    data,
    include: INCLUDE,
  });

  return NextResponse.json(updated);
}
