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

function centroid(points: { lat: number; lng: number }[]) {
  if (points.length === 0) return null;
  const lat = points.reduce((s, p) => s + p.lat, 0) / points.length;
  const lng = points.reduce((s, p) => s + p.lng, 0) / points.length;
  return { lat, lng };
}

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      nom: true,
      email: true,
      plan: true,
      statut: true,
      mode: true,
      slug: true,
      created_at: true,
      bookings: {
        select: { depart_lat: true, depart_lng: true },
        take: 500,
      },
      rentals: {
        select: { pickup_lat: true, pickup_lng: true },
        take: 200,
      },
      packages: {
        select: { exp_lat: true, exp_lng: true },
        take: 200,
      },
      _count: {
        select: { bookings: true, rentals: true, packages: true },
      },
    },
    orderBy: { created_at: "desc" },
  });

  // Aggregate all departure points for heatmap
  const heatmapPoints: { lat: number; lng: number }[] = [];

  const operators = tenants.map((t) => {
    const pts = [
      ...t.bookings.map((b) => ({ lat: b.depart_lat, lng: b.depart_lng })),
      ...t.rentals.map((r) => ({ lat: r.pickup_lat, lng: r.pickup_lng })),
      ...t.packages.map((p) => p.exp_lat && p.exp_lng
        ? { lat: p.exp_lat, lng: p.exp_lng }
        : null
      ).filter(Boolean) as { lat: number; lng: number }[],
    ];

    heatmapPoints.push(...pts);

    const c = centroid(pts);
    return {
      id: t.id,
      nom: t.nom,
      email: t.email,
      plan: t.plan,
      statut: t.statut,
      mode: t.mode,
      slug: t.slug,
      lat: c?.lat ?? null,
      lng: c?.lng ?? null,
      bookings_count: t._count.bookings + t._count.rentals + t._count.packages,
    };
  });

  return NextResponse.json({ operators, heatmap: heatmapPoints });
}
