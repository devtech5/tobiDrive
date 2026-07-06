import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

// POST /api/me/activate — active le tenant (PENDING → ACTIVE) une fois l'email vérifié via Clerk.
// La vérification est revalidée côté serveur via Clerk — on ne fait pas confiance au client.
// Idempotent : ne fait rien si le compte est déjà ACTIVE (ou SUSPENDED, jamais réactivé ici).
export async function POST() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const emailVerified = user.primaryEmailAddress?.verification?.status === "verified";
  if (!emailVerified) {
    return NextResponse.json({ error: "Email non vérifié" }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({ where: { clerk_user_id: user.id } });
  if (!tenant) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

  if (tenant.statut === "PENDING") {
    await prisma.tenant.update({ where: { id: tenant.id }, data: { statut: "ACTIVE" } });
  }

  return NextResponse.json({ ok: true });
}
