import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DRIVER_COOKIE, DRIVER_SESSION_SECONDS, createDriverSession, isValidAccessCode } from "@/lib/driver-auth";
import { driverHome } from "@/lib/driver-bookings";

// POST /api/chauffeur/login — connexion par téléphone + code d'accès remis par l'opérateur
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const telephone = typeof body?.telephone === "string" ? body.telephone.trim() : "";
  const code      = typeof body?.code      === "string" ? body.code : "";
  if (!telephone || !code) {
    return NextResponse.json({ error: "Téléphone et code requis" }, { status: 400 });
  }

  // Un même numéro peut exister chez plusieurs opérateurs : le code désigne la bonne fiche
  const candidates = await prisma.driver.findMany({
    where: { telephone, statut: { not: "SUSPENDU" } },
  });
  const driver = candidates.find(d => isValidAccessCode(d, code));
  if (!driver) {
    // Même réponse que le numéro existe ou non
    return NextResponse.json({ error: "Numéro ou code incorrect" }, { status: 401 });
  }

  const res = NextResponse.json(await driverHome(driver));
  res.cookies.set(DRIVER_COOKIE, createDriverSession(driver), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DRIVER_SESSION_SECONDS,
  });
  return res;
}
