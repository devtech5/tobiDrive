import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const booking = await prisma.booking.findUnique({
    where: { tracking_token: token },
    include: {
      driver: { select: { prenom: true, nom: true } },
      vehicle: { select: { nom: true } },
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Lien de tracking introuvable" }, { status: 404 });
  }

  return NextResponse.json({
    tracking_active: booking.tracking_active,
    driver_lat: booking.driver_lat,
    driver_lng: booking.driver_lng,
    driver_name: booking.driver
      ? `${booking.driver.prenom} ${booking.driver.nom}`
      : null,
    vehicle_name: booking.vehicle?.nom ?? null,
    depart_adresse: booking.depart_adresse,
    arrivee_adresse: booking.arrivee_adresse,
    statut: booking.statut,
    client_prenom: booking.client_prenom,
  });
}
