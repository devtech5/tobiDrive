import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/chauffeur/login?telephone=+22507... — authentification chauffeur par téléphone
export async function GET(req: NextRequest) {
  const telephone = req.nextUrl.searchParams.get("telephone");
  if (!telephone) {
    return NextResponse.json({ error: "Téléphone requis" }, { status: 400 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const driver = await prisma.driver.findFirst({
    where: {
      telephone,
      statut: { not: "SUSPENDU" },
    },
    include: {
      bookings: {
        where: {
          date_aller: { gte: today, lt: tomorrow },
          statut: { not: "CANCELLED" },
        },
        include: {
          vehicle: { select: { id: true, nom: true } },
        },
        orderBy: { date_aller: "asc" },
      },
    },
  });

  if (!driver) {
    return NextResponse.json({ error: "Chauffeur introuvable" }, { status: 404 });
  }

  return NextResponse.json(driver);
}
