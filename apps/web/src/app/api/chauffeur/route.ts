import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/chauffeur — liste les chauffeurs avec leurs courses du jour (dashboard opérateur)
export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const drivers = await prisma.driver.findMany({
    where: { tenant_id: tenant!.id, statut: { not: "SUSPENDU" } },
    include: {
      bookings: {
        where: {
          date_aller: { gte: today, lt: tomorrow },
          statut: { not: "CANCELLED" },
        },
        include: { vehicle: { select: { id: true, nom: true } } },
        orderBy: { date_aller: "asc" },
      },
    },
    orderBy: { prenom: "asc" },
  });

  return NextResponse.json(drivers);
}
