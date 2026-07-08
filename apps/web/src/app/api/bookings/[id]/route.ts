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

  // Whitelist — mutable operational + editable trip/client fields; block tenant_id rewrite
  const data: Record<string, unknown> = {};
  if (body.statut    !== undefined) data.statut    = body.statut;
  if (body.driver_id !== undefined) {
    if (body.driver_id !== null) {
      const driver = await prisma.driver.findFirst({ where: { id: body.driver_id, tenant_id: tenant!.id } });
      if (!driver) return NextResponse.json({ error: "Chauffeur introuvable" }, { status: 404 });
    }
    data.driver_id = body.driver_id;
  }
  if (body.vehicle_id !== undefined) {
    const vehicle = await prisma.vehicle.findFirst({ where: { id: body.vehicle_id, tenant_id: tenant!.id } });
    if (!vehicle) return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    data.vehicle_id = body.vehicle_id;
  }
  if (body.notes            !== undefined) data.client_notes    = String(body.notes ?? "").trim();
  if (body.client_prenom    !== undefined) data.client_prenom    = String(body.client_prenom).trim();
  if (body.client_nom       !== undefined) data.client_nom       = String(body.client_nom).trim();
  if (body.client_telephone !== undefined) data.client_telephone = String(body.client_telephone).trim();
  if (body.depart_adresse   !== undefined) data.depart_adresse   = String(body.depart_adresse).trim();
  if (body.arrivee_adresse  !== undefined) data.arrivee_adresse  = String(body.arrivee_adresse).trim();
  if (body.depart_lat       !== undefined) data.depart_lat       = Number(body.depart_lat);
  if (body.depart_lng       !== undefined) data.depart_lng       = Number(body.depart_lng);
  if (body.arrivee_lat      !== undefined) data.arrivee_lat      = Number(body.arrivee_lat);
  if (body.arrivee_lng      !== undefined) data.arrivee_lng      = Number(body.arrivee_lng);
  if (body.passagers        !== undefined) data.passagers        = Number(body.passagers);
  if (body.bagages          !== undefined) data.bagages          = Number(body.bagages);
  if (body.siege_auto       !== undefined) data.siege_auto       = body.siege_auto;
  if (body.distance_km      !== undefined) data.distance_km      = Number(body.distance_km);
  if (body.tarif_total      !== undefined) data.tarif_total      = Number(body.tarif_total);
  if (body.devise           !== undefined) data.devise           = body.devise;
  if (body.date_aller       !== undefined) data.date_aller       = new Date(body.date_aller);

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
