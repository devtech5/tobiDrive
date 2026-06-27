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
  const { statut, admin_note } = body as { statut: "APPROVED" | "REJECTED"; admin_note?: string };

  if (!statut || !["APPROVED", "REJECTED"].includes(statut)) {
    return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
  }

  const doc = await prisma.kycDocument.update({
    where: { id },
    data: {
      statut: statut as never,
      admin_note: admin_note ?? null,
      reviewed_at: new Date(),
    },
    include: { tenant: true },
  });

  // If approved, check if all docs for this tenant are approved → activate tenant
  if (statut === "APPROVED") {
    const allDocs = await prisma.kycDocument.findMany({
      where: { tenant_id: doc.tenant_id },
    });
    const allApproved = allDocs.every((d) => d.statut === "APPROVED");
    if (allApproved) {
      await prisma.tenant.update({
        where: { id: doc.tenant_id },
        data: { statut: "ACTIVE" },
      });
    }
  }

  return NextResponse.json(doc);
}
