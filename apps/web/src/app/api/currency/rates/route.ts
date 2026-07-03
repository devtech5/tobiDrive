import { NextRequest, NextResponse } from "next/server";
import { fetchRates } from "@/lib/currency";

const CORS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { headers: CORS });
}

// GET /api/currency/rates?base=XOF — taux de change publics, mis en cache (no auth, appelé depuis le widget cross-origin)
export async function GET(req: NextRequest) {
  const base = (req.nextUrl.searchParams.get("base") ?? "XOF").toUpperCase();

  try {
    const rates = await fetchRates(base);
    return NextResponse.json({ base, rates }, { headers: CORS });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur taux de change" },
      { status: 502, headers: CORS },
    );
  }
}
