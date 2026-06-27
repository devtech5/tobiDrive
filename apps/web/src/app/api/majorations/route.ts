import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const majorations = await prisma.majoration.findMany({
    where:   { tenant_id: tenant!.id },
    orderBy: { created_at: "asc" },
  });

  return NextResponse.json(majorations);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { nom, type, valeur, heure_debut, heure_fin, jours } = body;

  if (!nom || valeur === undefined) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const majoration = await prisma.majoration.create({
    data: {
      tenant_id:   tenant!.id,
      nom,
      type:        type        ?? "MULTIPLICATEUR",
      valeur,
      heure_debut: heure_debut ?? null,
      heure_fin:   heure_fin   ?? null,
      jours:       jours       ?? [],
      actif:       true,
    },
  });

  return NextResponse.json(majoration, { status: 201 });
}
