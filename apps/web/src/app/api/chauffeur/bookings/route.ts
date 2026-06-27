import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/chauffeur/bookings?driver_id=xxx — historique complet pour un chauffeur
export async function GET(req: NextRequest) {
  const driverId = req.nextUrl.searchParams.get("driver_id");
  if (!driverId) {
    return NextResponse.json({ error: "driver_id requis" }, { status: 400 });
  }

  const bookings = await prisma.booking.findMany({
    where: {
      driver_id: driverId,
      statut: { not: "CANCELLED" },
    },
    include: {
      vehicle: { select: { id: true, nom: true } },
    },
    orderBy: { date_aller: "desc" },
    take: 50,
  });

  return NextResponse.json(bookings);
}
