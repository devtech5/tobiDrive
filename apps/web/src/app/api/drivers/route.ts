import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { driverAccessCode } from "@/lib/driver-auth";

export async function GET(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const type   = searchParams.get("type");
  const statut = searchParams.get("statut");

  const drivers = await prisma.driver.findMany({
    where: {
      tenant_id: tenant!.id,
      ...(type   && { type:   type   as never }),
      ...(statut && { statut: statut as never }),
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(drivers.map(d => ({ ...d, access_code: driverAccessCode(d) })));
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { prenom, nom, telephone, email, photo, numero_licence, adresse, type, statut, zone, vehicle_types } = body;

  if (!prenom || !nom || !telephone) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }

  const driver = await prisma.driver.create({
    data: {
      tenant_id:       tenant!.id,
      prenom, nom,
      telephone:      String(telephone).trim(),
      email:          email          ?? null,
      photo:          photo          ?? null,
      numero_licence: numero_licence ?? null,
      adresse:        adresse        ?? null,
      type:           type           ?? "CHAUFFEUR",
      zone:           zone           ?? null,
      vehicle_types:  vehicle_types  ?? [],
      statut:         statut         ?? "DISPONIBLE",
    },
  });

  return NextResponse.json(driver, { status: 201 });
}
