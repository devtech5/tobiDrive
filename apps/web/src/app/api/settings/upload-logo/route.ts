import { NextRequest, NextResponse } from "next/server";
import { getTenant } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { prisma } from "@/lib/prisma";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
const MAX_SIZE = 5 * 1024 * 1024; // 5 Mo

export async function POST(req: NextRequest) {
  const tenant = await getTenant();
  if (!tenant) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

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
  const path = `logos/${tenant.id}/logo.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error: upErr } = await getSupabaseAdmin().storage
    .from("documents")
    .upload(path, buffer, { contentType: file.type, upsert: true });

  if (upErr) {
    return NextResponse.json({ error: "Erreur de stockage : " + upErr.message }, { status: 502 });
  }

  const { data: { publicUrl } } = getSupabaseAdmin().storage.from("documents").getPublicUrl(path);

  // Persiste immédiatement l'URL dans les settings
  await prisma.settings.upsert({
    where:  { tenant_id: tenant.id },
    update: { logo_url: publicUrl },
    create: { tenant_id: tenant.id, logo_url: publicUrl },
  });

  return NextResponse.json({ url: publicUrl });
}
