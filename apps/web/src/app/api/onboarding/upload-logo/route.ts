import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
const MAX_SIZE = 5 * 1024 * 1024; // 5 Mo

// POST /api/onboarding/upload-logo — upload du logo pendant l'inscription, avant que le tenant existe.
// Auth Clerk seule (pas de tenant à vérifier) : on stocke sous l'id Clerk, repris tel quel à la création du tenant.
export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "Fichier requis" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Format non accepté (JPEG, PNG, WebP, SVG)" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "Fichier trop lourd (max 5 Mo)" }, { status: 400 });
  }

  const ext = file.type === "image/svg+xml" ? "svg" : file.name.split(".").pop() ?? "png";
  const path = `logos/onboarding/${userId}/logo.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error: upErr } = await getSupabaseAdmin().storage
    .from("documents")
    .upload(path, buffer, { contentType: file.type, upsert: true });

  if (upErr) {
    return NextResponse.json({ error: "Erreur de stockage : " + upErr.message }, { status: 502 });
  }

  const { data: { publicUrl } } = getSupabaseAdmin().storage.from("documents").getPublicUrl(path);

  return NextResponse.json({ url: publicUrl });
}
