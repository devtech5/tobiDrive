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

export async function GET(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const statut = searchParams.get("statut") || "";
  const tenant_id = searchParams.get("tenant_id") || "";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit = 50;

  const where: Record<string, unknown> = {};
  if (statut) where.statut = statut;
  if (tenant_id) where.tenant_id = tenant_id;

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        driver: { select: { id: true, prenom: true, nom: true, telephone: true, statut: true } },
        vehicle: { select: { id: true, nom: true, type: true } },
        tenant: { select: { id: true, nom: true, email: true } },
      },
      orderBy: { created_at: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.booking.count({ where }),
  ]);

  return NextResponse.json({ bookings, total, page, limit });
}
