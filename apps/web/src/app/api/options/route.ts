import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const options = await prisma.extraOption.findMany({
    where:   { tenant_id: tenant!.id },
    orderBy: { ordre: "asc" },
  });

  return NextResponse.json(options);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { nom, description, prix, type, actif, ordre } = body;

  if (!nom || prix === undefined) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const option = await prisma.extraOption.create({
    data: {
      tenant_id:   tenant!.id,
      nom,
      description: description ?? null,
      prix:        Number(prix),
      type:        type ?? "FIXE",
      actif:       actif ?? true,
      ordre:       ordre ?? 0,
    },
  });

  return NextResponse.json(option, { status: 201 });
}
