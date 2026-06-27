import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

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
  const { error } = await supabase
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
