import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/chauffeur/bookings?driver_id=xxx&telephone=yyy
// Requires both driver_id AND telephone to prevent IDOR enumeration
export async function GET(req: NextRequest) {
  const driverId  = req.nextUrl.searchParams.get("driver_id");
  const telephone = req.nextUrl.searchParams.get("telephone");

  if (!driverId || !telephone) {
    return NextResponse.json({ error: "driver_id et telephone requis" }, { status: 400 });
  }

  // Verify the driver exists and both identifiers match
  const driver = await prisma.driver.findFirst({
    where: { id: driverId, telephone, statut: { not: "SUSPENDU" } },
  });
  if (!driver) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  const bookings = await prisma.booking.findMany({
    where: {
      driver_id: driverId,
      tenant_id: driver.tenant_id,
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
