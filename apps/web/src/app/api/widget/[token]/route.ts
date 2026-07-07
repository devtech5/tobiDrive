import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface WidgetFraisApproche {
  actif: boolean;
  ville: string;
  lat: number | null;
  lng: number | null;
  prix_km: number;
  distance_min: number;
}

// Centre géographique (capitale / ville principale) par code pays
const COUNTRY_MAP_CENTER: Record<string, { lat: number; lng: number; zoom: number }> = {
  CI: { lat: 5.3599517,  lng: -4.0082563, zoom: 12 }, // Abidjan
  SN: { lat: 14.6928,    lng: -17.4467,   zoom: 12 }, // Dakar
  ML: { lat: 12.6392,    lng: -8.0029,    zoom: 12 }, // Bamako
  BF: { lat: 12.3647,    lng: -1.5331,    zoom: 12 }, // Ouagadougou
  NE: { lat: 13.5137,    lng: 2.1098,     zoom: 12 }, // Niamey
  TG: { lat: 6.1375,     lng: 1.2123,     zoom: 12 }, // Lomé
  BJ: { lat: 6.3654,     lng: 2.4183,     zoom: 12 }, // Cotonou
  GN: { lat: 9.5370,     lng: -13.6773,   zoom: 12 }, // Conakry
  GW: { lat: 11.8636,    lng: -15.5977,   zoom: 12 }, // Bissau
  MR: { lat: 18.0735,    lng: -15.9582,   zoom: 11 }, // Nouakchott
  GH: { lat: 5.5502,     lng: -0.2174,    zoom: 12 }, // Accra
  NG: { lat: 6.5244,     lng: 3.3792,     zoom: 12 }, // Lagos
  LR: { lat: 6.3005,     lng: -10.7969,   zoom: 12 }, // Monrovia
  SL: { lat: 8.4657,     lng: -13.2317,   zoom: 12 }, // Freetown
  GM: { lat: 13.4549,    lng: -16.5790,   zoom: 12 }, // Banjul
  CV: { lat: 14.9330,    lng: -23.5133,   zoom: 12 }, // Praia
  CM: { lat: 3.8676,     lng: 11.5163,    zoom: 12 }, // Yaoundé
  GA: { lat: 0.3924,     lng: 9.4536,     zoom: 12 }, // Libreville
  CG: { lat: -4.2694,    lng: 15.2714,    zoom: 12 }, // Brazzaville
  CD: { lat: -4.3276,    lng: 15.3136,    zoom: 11 }, // Kinshasa
  CF: { lat: 4.3612,     lng: 18.5550,    zoom: 12 }, // Bangui
  TD: { lat: 12.1048,    lng: 15.0445,    zoom: 12 }, // N'Djamena
  GQ: { lat: 3.7523,     lng: 8.7741,     zoom: 12 }, // Malabo
  KE: { lat: -1.2921,    lng: 36.8219,    zoom: 12 }, // Nairobi
  TZ: { lat: -6.7924,    lng: 39.2083,    zoom: 12 }, // Dar es Salaam
  ET: { lat: 9.0192,     lng: 38.7525,    zoom: 12 }, // Addis-Abeba
  RW: { lat: -1.9441,    lng: 30.0619,    zoom: 12 }, // Kigali
  UG: { lat: 0.3163,     lng: 32.5822,    zoom: 12 }, // Kampala
  ZA: { lat: -26.2041,   lng: 28.0473,    zoom: 11 }, // Johannesburg
  MG: { lat: -18.8792,   lng: 47.5079,    zoom: 12 }, // Antananarivo
  MU: { lat: -20.1654,   lng: 57.4896,    zoom: 13 }, // Port Louis
  MA: { lat: 33.9716,    lng: -6.8498,    zoom: 12 }, // Rabat
  DZ: { lat: 36.7372,    lng: 3.0865,     zoom: 12 }, // Alger
  TN: { lat: 36.8065,    lng: 10.1815,    zoom: 12 }, // Tunis
  EG: { lat: 30.0444,    lng: 31.2357,    zoom: 11 }, // Le Caire
  FR: { lat: 48.8566,    lng: 2.3522,     zoom: 12 }, // Paris
  BE: { lat: 50.8503,    lng: 4.3517,     zoom: 12 }, // Bruxelles
  CH: { lat: 46.9481,    lng: 7.4474,     zoom: 12 }, // Berne
  LU: { lat: 49.6116,    lng: 6.1319,     zoom: 13 }, // Luxembourg
  DE: { lat: 52.5200,    lng: 13.4050,    zoom: 12 }, // Berlin
  ES: { lat: 40.4168,    lng: -3.7038,    zoom: 12 }, // Madrid
  IT: { lat: 41.9028,    lng: 12.4964,    zoom: 12 }, // Rome
  PT: { lat: 38.7169,    lng: -9.1399,    zoom: 12 }, // Lisbonne
  NL: { lat: 52.3676,    lng: 4.9041,     zoom: 12 }, // Amsterdam
  GB: { lat: 51.5074,    lng: -0.1278,    zoom: 12 }, // Londres
  US: { lat: 40.7128,    lng: -74.0060,   zoom: 11 }, // New York
  CA: { lat: 43.6532,    lng: -79.3832,   zoom: 11 }, // Toronto
  AE: { lat: 25.2048,    lng: 55.2708,    zoom: 12 }, // Dubaï
};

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
      payment_gateways: {
        where: { actif: true },
        select: { id: true },
      },
      forfaits: {
        where: { actif: true },
      },
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: "Token invalide" }, { status: 404 });
  }
  if (tenant.statut !== "ACTIVE") {
    return NextResponse.json({ error: "Ce compte n'est pas encore actif" }, { status: 403 });
  }

  const s = tenant.settings;
  const countryCode = s?.pays ?? s?.pays_restriction ?? "CI";
  const mapCenter   = COUNTRY_MAP_CENTER[countryCode] ?? COUNTRY_MAP_CENTER["CI"];
  // Le paiement en ligne dépend désormais des passerelles réellement connectées, plus d'un simple interrupteur manuel
  const paiementEnLigne = !!s?.stripe_account_id || tenant.payment_gateways.length > 0;

  const config = {
    token,
    nom:              tenant.nom,
    titre:            s?.titre            ?? `Réservez votre VTC — ${tenant.nom}`,
    logo_url:         s?.logo_url         ?? null,
    remove_branding:  s?.remove_branding  ?? false,
    devise:           s?.devise           ?? "XOF",
    mode_vacances:      s?.mode_vacances      ?? false,
    msg_mode_vacances:  s?.msg_mode_vacances  ?? null,
    paiement_chauffeur: s?.paiement_chauffeur ?? true,
    paiement_en_ligne:  paiementEnLigne,
    country_code:     countryCode,
    map_center:       mapCenter,
    delai_reservation_minutes: s?.delai_reservation_minutes ?? 30,
    afficher_carte:   s?.afficher_carte   ?? true,
    rehausseur_max:   s?.rehausseur_max   ?? 3,
    rehausseur_prix:  s?.rehausseur_prix  ?? 0,
    siege_auto_max:   s?.siege_auto_max   ?? 3,
    siege_auto_prix:  s?.siege_auto_prix  ?? 0,
    distance_min_km:  s?.distance_min_km  ?? null,
    distance_max_km:  s?.distance_max_km  ?? null,
    frais_approche:   (s?.frais_approche as WidgetFraisApproche | null) ?? null,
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
    forfaits: tenant.forfaits
      // Un forfait doit être lié à un véhicule précis pour être exploitable — jamais "tous véhicules".
      .filter(f => f.vehicle_id != null && f.depart_lat != null && f.depart_lng != null && f.arrivee_lat != null && f.arrivee_lng != null)
      .map(f => ({
        id:          f.id,
        vehicle_id:  f.vehicle_id,
        depart_lat:  f.depart_lat!,
        depart_lng:  f.depart_lng!,
        arrivee_lat: f.arrivee_lat!,
        arrivee_lng: f.arrivee_lng!,
        prix:        f.prix,
        sens:        f.sens,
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
