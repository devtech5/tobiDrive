import { NextRequest, NextResponse } from "next/server";
import { requireDriver } from "@/lib/driver-auth";
import { driverHistory } from "@/lib/driver-bookings";

// GET /api/chauffeur/bookings — historique des courses du chauffeur connecté
export async function GET(req: NextRequest) {
  const { driver, error } = await requireDriver(req);
  if (error) return error;
  return NextResponse.json(await driverHistory(driver));
}
