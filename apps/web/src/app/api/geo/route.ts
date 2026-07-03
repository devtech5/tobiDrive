import { NextRequest, NextResponse } from "next/server";
import { COUNTRIES } from "@/lib/countries";

// GET /api/geo — détecte le pays du visiteur à partir des en-têtes du reverse proxy
// (Cloudflare CF-IPCountry, ou l'équivalent Vercel), sans dépendance externe.
export async function GET(req: NextRequest) {
  const candidate =
    req.headers.get("cf-ipcountry") ??
    req.headers.get("x-vercel-ip-country") ??
    null;

  const code = candidate?.toUpperCase();
  const known = code ? COUNTRIES.some(c => c.code === code) : false;

  return NextResponse.json({ country: known ? code : null });
}
