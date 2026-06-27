import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

async function requireSuperAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const tenant = await prisma.tenant.findFirst({ where: { clerk_user_id: userId } });
  if (!tenant || tenant.email !== process.env.SUPER_ADMIN_EMAIL) return null;
  return tenant;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const { statut, admin_message } = body as {
    statut: "APPROVED" | "REJECTED";
    admin_message?: string;
  };

  if (!statut || !["APPROVED", "REJECTED"].includes(statut)) {
    return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
  }

  const request = await prisma.modeChangeRequest.update({
    where: { id },
    data: {
      statut: statut as never,
      admin_message: admin_message ?? null,
      resolved_at: new Date(),
    },
  });

  // If approved, update the tenant's mode
  if (statut === "APPROVED") {
    await prisma.tenant.update({
      where: { id: request.tenant_id },
      data: { mode: request.mode_demande },
    });
  }

  return NextResponse.json(request);
}
