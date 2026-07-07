import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  let referralCode = await prisma.referralCode.findUnique({ where: { tenant_id: tenant!.id } });
  if (!referralCode) {
    referralCode = await prisma.referralCode.create({ data: { tenant_id: tenant!.id } });
  }

  const referrals = await prisma.referral.findMany({
    where: { referrer_tenant_id: tenant!.id },
    include: { referred: { select: { nom: true, created_at: true, subscription: { select: { statut: true } } } } },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json({
    code: referralCode.code,
    referrals: referrals.map(r => ({
      id: r.id,
      nom: r.referred.nom,
      inscrit_le: r.referred.created_at,
      abonnement_statut: r.referred.subscription?.statut ?? null,
      statut: r.statut,
      rewarded_at: r.rewarded_at,
    })),
  });
}
