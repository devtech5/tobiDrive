import { auth } from "@clerk/nextjs/server";
import { prisma } from "./prisma";
import { NextResponse } from "next/server";

export async function getTenant() {
  const { userId } = await auth();
  if (!userId) return null;

  const tenant = await prisma.tenant.findUnique({
    where: { clerk_user_id: userId },
    include: { settings: true, subscription: true },
  });

  return tenant;
}

export async function requireTenant() {
  const tenant = await getTenant();
  if (!tenant) {
    return { tenant: null, error: NextResponse.json({ error: "Non autorisé" }, { status: 401 }) };
  }
  return { tenant, error: null };
}
