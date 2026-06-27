import { NextRequest, NextResponse } from "next/server";
import { getTenant } from "@/lib/auth";
import { createClient } from "@supabase/supabase-js";

// Service role bypasse les RLS — upload sécurisé côté serveur
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
const MAX_SIZE = 10 * 1024 * 1024; // 10 Mo

export async function POST(req: NextRequest) {
  const tenant = await getTenant();
  if (!tenant) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  const docType = form.get("type") as string | null;

  if (!file || !docType) {
    return NextResponse.json({ error: "Fichier et type requis" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Format non accepté (JPEG, PNG, PDF)" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "Fichier trop lourd (max 10 Mo)" }, { status: 400 });
  }

  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `kyc/${tenant.id}/${Date.now()}_${docType}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error: upErr } = await supabaseAdmin.storage
    .from("documents")
    .upload(path, buffer, { contentType: file.type, upsert: true });

  if (upErr) {
    console.error("[kyc/upload] Supabase error:", upErr.message);
    return NextResponse.json({ error: "Erreur de stockage : " + upErr.message }, { status: 502 });
  }

  const { data: { publicUrl } } = supabaseAdmin.storage.from("documents").getPublicUrl(path);

  return NextResponse.json({ url: publicUrl });
}
