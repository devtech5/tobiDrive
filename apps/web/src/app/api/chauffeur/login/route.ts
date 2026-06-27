import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DEMO_DRIVER = {
  id: "demo-d1",
  prenom: "Kouamé",
  nom: "Bamba",
  telephone: "+225 00 00 00 00",
  photo: null,
  statut: "DISPONIBLE",
  bookings: [
    {
      id: "TBD-VTC-A3F8K2M",
      client_prenom: "Jean",
      client_nom: "Kouassi",
      client_telephone: "+225 07 12 34 56",
      depart_adresse: "Aéroport FHB, Abidjan",
      arrivee_adresse: "Hotel Ivoire, Cocody",
      date_aller: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
      passagers: 2,
      bagages: 2,
      client_notes: "Vol AF702 — arrivée à 14h30",
      tarif_total: 9200,
      devise: "FCFA",
      statut: "CONFIRMED",
      vehicle: { id: "v1", nom: "Berline Confort" },
    },
    {
      id: "TBD-VTC-B7C1D9E",
      client_prenom: "Marie",
      client_nom: "Diallo",
      client_telephone: "+225 05 98 76 54",
      depart_adresse: "Cocody, Abidjan",
      arrivee_adresse: "Plateau, Abidjan",
      date_aller: new Date(Date.now() - 3600 * 1000).toISOString(),
      passagers: 1,
      bagages: 0,
      client_notes: null,
      tarif_total: 4500,
      devise: "FCFA",
      statut: "COMPLETED",
      vehicle: { id: "v1", nom: "Berline Confort" },
    },
  ],
};

// GET /api/chauffeur/login?telephone=+22507... — authentification chauffeur par téléphone
export async function GET(req: NextRequest) {
  const telephone = req.nextUrl.searchParams.get("telephone");
  if (!telephone) {
    return NextResponse.json({ error: "Téléphone requis" }, { status: 400 });
  }

  if (process.env.NODE_ENV === "development" && telephone === "+225 00 00 00 00") {
    return NextResponse.json(DEMO_DRIVER);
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
