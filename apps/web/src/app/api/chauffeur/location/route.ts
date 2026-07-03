import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// POST /api/chauffeur/location — chauffeur broadcasts position
export async function POST(req: NextRequest) {
  const token = req.headers.get("x-driver-token");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { driver_id, tenant_id, lat, lng, statut } = body;

  if (!driver_id || !tenant_id || lat == null || lng == null) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  // Broadcast via Supabase Realtime using postgres_changes workaround:
  // We upsert into a driver_locations table-like channel
  const { error } = await getSupabaseAdmin()
    .from("driver_locations")
    .upsert({
      driver_id,
      tenant_id,
      lat,
      lng,
      statut: statut ?? "EN_COURSE",
      updated_at: new Date().toISOString(),
    }, { onConflict: "driver_id" });

  if (error) {
    // Table may not exist yet — return ok anyway (graceful degradation)
    return NextResponse.json({ ok: true, warning: error.message });
  }

  return NextResponse.json({ ok: true });
}
