import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;

  const booking = await prisma.booking.findFirst({
    where: { id, tenant_id: tenant!.id },
  });
  if (!booking) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }
  if (booking.statut !== "COMPLETED") {
    return NextResponse.json(
      { error: "Seules les réservations terminées peuvent être notées" },
      { status: 400 },
    );
  }

  const body = await req.json();
  const { note, avis } = body as { note: number; avis?: string };

  if (!note || typeof note !== "number" || note < 1 || note > 5) {
    return NextResponse.json(
      { error: "Note invalide — valeur entre 1 et 5 requise" },
      { status: 400 },
    );
  }

  const updated = await prisma.booking.update({
    where: { id },
    data: {
      note_client: Math.round(note),
      avis_client: avis?.trim() || null,
      avis_at: new Date(),
    },
  });

  // Recalculate driver note_moyenne if a driver was assigned
  if (booking.driver_id) {
    const ratedBookings = await prisma.booking.findMany({
      where: { driver_id: booking.driver_id, note_client: { not: null } },
      select: { note_client: true },
    });
    const avg =
      ratedBookings.reduce((sum, b) => sum + (b.note_client ?? 0), 0) /
      ratedBookings.length;
    await prisma.driver.update({
      where: { id: booking.driver_id },
      data: {
        note_moyenne: Math.round(avg * 10) / 10,
        nb_courses: ratedBookings.length,
      },
    });
  }

  return NextResponse.json(updated);
}
