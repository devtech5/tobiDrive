import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const request = await prisma.modeChangeRequest.findFirst({
    where: { tenant_id: tenant.id, statut: "PENDING" },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(request ?? null);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const existing = await prisma.modeChangeRequest.findFirst({
    where: { tenant_id: tenant.id, statut: "PENDING" },
  });

  if (existing) {
    return NextResponse.json({ error: "Une demande est déjà en attente" }, { status: 409 });
  }

  const body = await req.json();
  const { mode_demande, message } = body as {
    mode_demande: string[];
    message?: string;
  };

  if (!mode_demande || !Array.isArray(mode_demande) || mode_demande.length === 0) {
    return NextResponse.json({ error: "mode_demande requis" }, { status: 400 });
  }

  const validModes = ["VTC", "LOCATION", "DELIVERY"];
  if (!mode_demande.every(m => validModes.includes(m))) {
    return NextResponse.json({ error: "Mode invalide" }, { status: 400 });
  }

  const request = await prisma.modeChangeRequest.create({
    data: {
      tenant_id:   tenant.id,
      mode_actuel: tenant.mode as never,
      mode_demande: mode_demande as never,
      message:     message ?? null,
      statut:      "PENDING",
    },
  });

  return NextResponse.json(request, { status: 201 });
}
