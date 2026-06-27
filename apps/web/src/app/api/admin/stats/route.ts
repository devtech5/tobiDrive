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

  return NextResponse.json({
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
