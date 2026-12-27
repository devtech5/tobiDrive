import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDriver } from "@/lib/driver-auth";

export async function PATCH(req: NextRequest) {
  const { driver, error } = await requireDriver(req);
  if (error) return error;

  const body = await req.json();
  const { booking_id, lat, lng, active } = body;

  if (!booking_id || lat == null || lng == null || active == null) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const booking = await prisma.booking.findFirst({
    where: { id: booking_id, driver_id: driver.id, tenant_id: driver.tenant_id },
  });

  if (!booking) {
    return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
  }

  const updated = await prisma.booking.update({
    where: { id: booking_id },
    data: {
      driver_lat: lat,
      driver_lng: lng,
      tracking_active: active,
    },
  });

  return NextResponse.json({ success: true, tracking_active: updated.tracking_active });
}
