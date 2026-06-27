import { NextRequest, NextResponse } from "next/server";
import { getTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const tenant = await getTenant();
  if (!tenant) return NextResponse.json({ tenant: null }, { status: 404 });
  return NextResponse.json({ tenant });
}

export async function PATCH(req: NextRequest) {
  const tenant = await getTenant();
  if (!tenant) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { nom, telephone } = await req.json();

  const updated = await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      ...(nom       !== undefined && { nom }),
      ...(telephone !== undefined && { telephone }),
    },
  });

  return NextResponse.json({ tenant: updated });
}
