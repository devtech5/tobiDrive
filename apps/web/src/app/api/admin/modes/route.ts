import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

async function requireSuperAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const tenant = await prisma.tenant.findFirst({ where: { clerk_user_id: userId } });
  if (!tenant || tenant.email !== process.env.SUPER_ADMIN_EMAIL) return null;
  return tenant;
}

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const requests = await prisma.modeChangeRequest.findMany({
    where: { statut: "PENDING" },
    include: {
      tenant: { select: { id: true, nom: true, email: true, mode: true } },
    },
    orderBy: { created_at: "asc" },
  });

  return NextResponse.json(requests);
}
