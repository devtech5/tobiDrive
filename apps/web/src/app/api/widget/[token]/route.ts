import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/widget/[token] — config publique de l'opérateur (no auth)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  const tenant = await prisma.tenant.findUnique({
    where: { widget_token: token },
    include: {
      settings: true,
      vehicles: {
        where: { actif: true, module: "VTC" },
        orderBy: { ordre: "asc" },
      },
      options: {
        where: { actif: true },
        orderBy: { ordre: "asc" },
      },
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: "Token invalide" }, { status: 404 });
  }

  const s = tenant.settings;

  const config = {
    token,
    titre:            s?.titre            ?? `Réservez votre VTC — ${tenant.nom}`,
    logo_url:         s?.logo_url         ?? null,
    remove_branding:  s?.remove_branding  ?? false,
    devise:           s?.devise           ?? "XOF",
    paiement_chauffeur: s?.paiement_chauffeur ?? true,
    paiement_en_ligne:  s?.paiement_en_ligne  ?? false,
    delai_reservation_minutes: s?.delai_reservation_minutes ?? 30,
    afficher_carte:   s?.afficher_carte   ?? true,
    google_maps_key:  s?.google_maps_key  ?? process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "",
    theme: {
      couleur_principale: s?.couleur_principale ?? "#0F172A",
      couleur_bouton:     s?.couleur_bouton     ?? "#2563EB",
      couleur_icones:     s?.couleur_icones     ?? "#2563EB",
      couleur_texte:      s?.couleur_texte      ?? "#0F172A",
      couleur_fond:       s?.couleur_fond       ?? "#FFFFFF",
      police:             s?.police             ?? "Inter",
    },
    vehicles: tenant.vehicles.map(v => ({
      id:            v.id,
      nom:           v.nom,
      type:          v.type,
      passagers:     v.passagers  ?? 4,
      bagages:       v.bagages    ?? 2,
      tarif_base:    v.tarif_base,
      tarif_km:      v.tarif_km   ?? 0,
      tarif_minute:  v.tarif_minute ?? 0,
      tarif_minimum: v.tarif_minimum ?? 0,
      photos:        v.photos,
      actif:         v.actif,
    })),
    options_extras: tenant.options.map(o => ({
      id:    o.id,
      label: o.nom,
      prix:  o.prix,
      description: o.description ?? undefined,
    })),
  };

  return NextResponse.json(config, {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}

export async function OPTIONS() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
