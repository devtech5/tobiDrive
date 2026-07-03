import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { convertAmount } from "@/lib/currency";

async function requireSuperAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const tenant = await prisma.tenant.findFirst({ where: { clerk_user_id: userId } });
  if (!tenant || tenant.email !== process.env.SUPER_ADMIN_EMAIL) return null;
  return tenant;
}

// Additionne des totaux par devise (ex. { XOF: 12000, EUR: 340 }) en un seul objet cumulatif
function mergeByDevise(groups: { devise: string; _sum: { tarif_total: number | null } }[], into: Record<string, number>) {
  for (const g of groups) {
    const amount = g._sum.tarif_total ?? 0;
    into[g.devise] = (into[g.devise] ?? 0) + amount;
  }
}

// Convertit un total par devise vers une devise de référence (best-effort : une devise qui échoue est ignorée plutôt que de faire échouer tout le calcul)
async function convertToReference(byDevise: Record<string, number>, ref: string) {
  let total = 0;
  const breakdown: { devise: string; amount: number; converted: number }[] = [];
  for (const [devise, amount] of Object.entries(byDevise)) {
    try {
      const converted = await convertAmount(amount, devise, ref);
      total += converted;
      breakdown.push({ devise, amount, converted });
    } catch {
      breakdown.push({ devise, amount, converted: 0 });
    }
  }
  return { total, breakdown };
}

export async function GET(req: NextRequest) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const ref = (req.nextUrl.searchParams.get("ref") ?? "XOF").toUpperCase();

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalTenants,
    particulierCount,
    entrepriseCount,
    activeCount,
    pendingKycCount,
    suspendedCount,
    trialingCount,
    activeSubCount,
    pastDueCount,
    cancelledCount,
    bookingsTotal,
    bookingsThisMonth,
    rentalsTotal,
    rentalsThisMonth,
    deliveriesTotal,
    deliveriesThisMonth,
    newTenants30d,
  ] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { type: "PARTICULAR" } }),
    prisma.tenant.count({ where: { type: "COMPANY" } }),
    prisma.tenant.count({ where: { statut: "ACTIVE" } }),
    prisma.tenant.count({ where: { statut: "PENDING_KYC" } }),
    prisma.tenant.count({ where: { statut: "SUSPENDED" } }),
    prisma.subscription.count({ where: { statut: "TRIALING" } }),
    prisma.subscription.count({ where: { statut: "ACTIVE" } }),
    prisma.subscription.count({ where: { statut: "PAST_DUE" } }),
    prisma.subscription.count({ where: { statut: "CANCELLED" } }),
    prisma.booking.count(),
    prisma.booking.count({ where: { created_at: { gte: startOfMonth } } }),
    prisma.rentalOrder.count(),
    prisma.rentalOrder.count({ where: { created_at: { gte: startOfMonth } } }),
    prisma.deliveryOrder.count(),
    prisma.deliveryOrder.count({ where: { created_at: { gte: startOfMonth } } }),
    prisma.tenant.count({ where: { created_at: { gte: thirtyDaysAgo } } }),
  ]);

  const [
    bookingRevenueTotal,
    bookingRevenueMonth,
    rentalRevenueTotal,
    rentalRevenueMonth,
    deliveryRevenueTotal,
    deliveryRevenueMonth,
  ] = await Promise.all([
    prisma.booking.groupBy({ by: ["devise"], where: { statut: { not: "CANCELLED" } }, _sum: { tarif_total: true } }),
    prisma.booking.groupBy({ by: ["devise"], where: { statut: { not: "CANCELLED" }, created_at: { gte: startOfMonth } }, _sum: { tarif_total: true } }),
    prisma.rentalOrder.groupBy({ by: ["devise"], where: { statut: { not: "CANCELLED" } }, _sum: { tarif_total: true } }),
    prisma.rentalOrder.groupBy({ by: ["devise"], where: { statut: { not: "CANCELLED" }, created_at: { gte: startOfMonth } }, _sum: { tarif_total: true } }),
    prisma.deliveryOrder.groupBy({ by: ["devise"], where: { statut: { notIn: ["FAILED", "RETURNED"] } }, _sum: { tarif_total: true } }),
    prisma.deliveryOrder.groupBy({ by: ["devise"], where: { statut: { notIn: ["FAILED", "RETURNED"] }, created_at: { gte: startOfMonth } }, _sum: { tarif_total: true } }),
  ]);

  const revenueTotalByDevise: Record<string, number> = {};
  const revenueMonthByDevise: Record<string, number> = {};
  mergeByDevise(bookingRevenueTotal, revenueTotalByDevise);
  mergeByDevise(rentalRevenueTotal, revenueTotalByDevise);
  mergeByDevise(deliveryRevenueTotal, revenueTotalByDevise);
  mergeByDevise(bookingRevenueMonth, revenueMonthByDevise);
  mergeByDevise(rentalRevenueMonth, revenueMonthByDevise);
  mergeByDevise(deliveryRevenueMonth, revenueMonthByDevise);

  const [totalConverted, monthConverted] = await Promise.all([
    convertToReference(revenueTotalByDevise, ref),
    convertToReference(revenueMonthByDevise, ref),
  ]);

  return NextResponse.json({
    revenue: {
      reference_devise: ref,
      total: totalConverted.total,
      total_by_devise: totalConverted.breakdown,
      this_month: monthConverted.total,
      this_month_by_devise: monthConverted.breakdown,
    },
    tenants: {
      total: totalTenants,
      particulier: particulierCount,
      entreprise: entrepriseCount,
      active: activeCount,
      pending_kyc: pendingKycCount,
      suspended: suspendedCount,
    },
    subscriptions: {
      trialing: trialingCount,
      active: activeSubCount,
      past_due: pastDueCount,
      cancelled: cancelledCount,
    },
    activity: {
      bookings_total: bookingsTotal,
      bookings_this_month: bookingsThisMonth,
      rentals_total: rentalsTotal,
      rentals_this_month: rentalsThisMonth,
      deliveries_total: deliveriesTotal,
      deliveries_this_month: deliveriesThisMonth,
    },
    new_tenants_last_30_days: newTenants30d,
  });
}
