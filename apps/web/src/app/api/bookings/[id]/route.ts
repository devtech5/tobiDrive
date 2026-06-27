import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  notifyBookingConfirmed,
  notifyBookingCancelled,
  notifyDriverAssigned,
} from "@/lib/notifications";

async function getOwnedBooking(tenantId: string, id: string) {
  return prisma.booking.findFirst({
    where: { id, tenant_id: tenantId },
    include: {
      vehicle: { select: { nom: true } },
      tenant:  { select: { nom: true, email: true, telephone: true } },
    },
  });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const booking = await prisma.booking.findFirst({
    where: { id, tenant_id: tenant!.id },
    include: {
      vehicle: true,
      driver:  true,
    },
  });
  if (!booking) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  return NextResponse.json(booking);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const booking = await getOwnedBooking(tenant!.id, id);
  if (!booking) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();

  // Whitelist — only mutable operational fields; block tenant_id / financial rewrites
  const data: Record<string, unknown> = {};
  if (body.statut    !== undefined) data.statut    = body.statut;
  if (body.driver_id !== undefined) {
    if (body.driver_id !== null) {
      const driver = await prisma.driver.findFirst({ where: { id: body.driver_id, tenant_id: tenant!.id } });
      if (!driver) return NextResponse.json({ error: "Chauffeur introuvable" }, { status: 404 });
    }
    data.driver_id = body.driver_id;
  }
  if (body.notes     !== undefined) data.client_notes = String(body.notes ?? "").trim();

  const updated = await prisma.booking.update({ where: { id }, data });

  const newStatut = body.statut as string | undefined;
  if (newStatut && newStatut !== booking.statut) {
    if (newStatut === "CONFIRMED") {
      notifyBookingConfirmed(id).catch(console.error);
    } else if (newStatut === "CANCELLED") {
      notifyBookingCancelled(id).catch(console.error);
    }
  }

  if (body.driver_id !== undefined && body.driver_id !== null && booking.driver_id === null) {
    notifyDriverAssigned(id).catch(console.error);
  }

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const booking = await getOwnedBooking(tenant!.id, id);
  if (!booking) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  await prisma.booking.update({ where: { id }, data: { statut: "CANCELLED" } });

  return NextResponse.json({ ok: true });
}
