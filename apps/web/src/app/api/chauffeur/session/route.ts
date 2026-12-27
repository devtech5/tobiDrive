import { NextRequest, NextResponse } from "next/server";
import { DRIVER_COOKIE, requireDriver } from "@/lib/driver-auth";
import { driverHome } from "@/lib/driver-bookings";

// GET /api/chauffeur/session — chauffeur connecté et ses courses du jour
export async function GET(req: NextRequest) {
  const { driver, error } = await requireDriver(req);
  if (error) return error;
  return NextResponse.json(await driverHome(driver));
}

// DELETE /api/chauffeur/session — déconnexion
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DRIVER_COOKIE);
  return res;
}
