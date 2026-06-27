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
  const { statut, plan } = body;

  const updated = await prisma.tenant.update({
    where: { id },
    data: {
      ...(statut && { statut: statut as never }),
      ...(plan   && { plan:   plan   as never }),
    },
    include: {
      subscription: true,
      _count: { select: { bookings: true, rentals: true, packages: true } },
    },
  });

  return NextResponse.json(updated);
}
