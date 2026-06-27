import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const promos = await prisma.promoCode.findMany({
    where:   { tenant_id: tenant!.id },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(promos);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { code, type, valeur, max_utilisations, date_expiration, actif } = body;

  if (!code || !type || valeur === undefined || valeur === "") {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const normalizedCode = String(code).toUpperCase().trim();

  const existing = await prisma.promoCode.findFirst({
    where: { tenant_id: tenant!.id, code: normalizedCode },
  });
  if (existing) {
    return NextResponse.json({ error: "Ce code promo existe déjà" }, { status: 409 });
  }

  const promo = await prisma.promoCode.create({
    data: {
      tenant_id:        tenant!.id,
      code:             normalizedCode,
      type,
      valeur:           parseFloat(valeur),
      max_utilisations: max_utilisations ? parseInt(max_utilisations, 10) : null,
      date_expiration:  date_expiration ? new Date(date_expiration) : null,
      actif:            actif !== undefined ? actif : true,
    },
  });

  return NextResponse.json(promo, { status: 201 });
}
