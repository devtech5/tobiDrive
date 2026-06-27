import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const settings = await prisma.settings.findUnique({
    where: { tenant_id: tenant!.id },
  });

  return NextResponse.json(settings ?? {});
}

export async function PUT(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();

  // Extraire les champs qui ne vont pas dans la table settings
  const { nom_organisation, ...settingsBody } = body;

  // Mettre à jour le nom de l'organisation sur le tenant si fourni
  if (nom_organisation && nom_organisation !== tenant!.nom) {
    await prisma.tenant.update({
      where: { id: tenant!.id },
      data:  { nom: nom_organisation },
    });
  }

  const settings = await prisma.settings.upsert({
    where:  { tenant_id: tenant!.id },
    update: settingsBody,
    create: { tenant_id: tenant!.id, ...settingsBody },
  });

  return NextResponse.json(settings);
}
