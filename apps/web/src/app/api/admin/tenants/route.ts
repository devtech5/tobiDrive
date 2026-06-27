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
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const statut = searchParams.get("statut");
  const plan   = searchParams.get("plan");
  const type   = searchParams.get("type");
  const q      = searchParams.get("q");

  const tenants = await prisma.tenant.findMany({
    where: {
      ...(statut && { statut: statut as never }),
      ...(plan   && { plan:   plan   as never }),
      ...(type   && { type:   type   as never }),
      ...(q && {
        OR: [
          { nom:   { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { slug:  { contains: q, mode: "insensitive" } },
        ],
      }),
    },
    include: {
      subscription: { select: { statut: true, plan: true, trial_ends_at: true, current_period_end: true } },
      _count: { select: { bookings: true, rentals: true, packages: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(tenants);
}
