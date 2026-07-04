import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const settings = await prisma.settings.findUnique({
    where: { tenant_id: tenant!.id },
  });

  return NextResponse.json(settings ?? {});
}

export async function PUT(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();

  const { nom_organisation, ...raw } = body;

  if (nom_organisation && nom_organisation !== tenant!.nom) {
    await prisma.tenant.update({
      where: { id: tenant!.id },
      data:  { nom: String(nom_organisation).trim() },
    });
  }

  // Whitelist — block overwriting admin-controlled or billing fields
  const settingsBody: Record<string, unknown> = {};
  if (raw.url_site               !== undefined) settingsBody.url_site               = raw.url_site;
  if (raw.titre                  !== undefined) settingsBody.titre                  = raw.titre;
  if (raw.logo_url               !== undefined) settingsBody.logo_url               = raw.logo_url;
  if (raw.favicon_url            !== undefined) settingsBody.favicon_url            = raw.favicon_url;
  if (raw.couleur_principale     !== undefined) settingsBody.couleur_principale     = raw.couleur_principale;
  if (raw.couleur_bouton         !== undefined) settingsBody.couleur_bouton         = raw.couleur_bouton;
  if (raw.couleur_icones         !== undefined) settingsBody.couleur_icones         = raw.couleur_icones;
  if (raw.couleur_texte          !== undefined) settingsBody.couleur_texte          = raw.couleur_texte;
  if (raw.couleur_fond           !== undefined) settingsBody.couleur_fond           = raw.couleur_fond;
  if (raw.police                 !== undefined) settingsBody.police                 = raw.police;
  if (raw.afficher_carte         !== undefined) settingsBody.afficher_carte         = Boolean(raw.afficher_carte);
  if (raw.google_maps_key        !== undefined) settingsBody.google_maps_key        = raw.google_maps_key;
  if (raw.timezone               !== undefined) settingsBody.timezone               = raw.timezone;
  if (raw.devise                 !== undefined) settingsBody.devise                 = raw.devise;
  if (raw.pays                   !== undefined) settingsBody.pays                   = raw.pays;
  if (raw.pays_restriction       !== undefined) settingsBody.pays_restriction       = raw.pays_restriction;
  if (raw.delai_reservation_minutes !== undefined) settingsBody.delai_reservation_minutes = Number(raw.delai_reservation_minutes);
  if (raw.distance_min_km        !== undefined) settingsBody.distance_min_km        = raw.distance_min_km !== null ? Number(raw.distance_min_km) : null;
  if (raw.distance_max_km        !== undefined) settingsBody.distance_max_km        = raw.distance_max_km !== null ? Number(raw.distance_max_km) : null;
  if (raw.zone_acceptation       !== undefined) settingsBody.zone_acceptation       = raw.zone_acceptation;
  if (raw.frais_approche         !== undefined) settingsBody.frais_approche         = raw.frais_approche;
  if (raw.arrondir_tarifs        !== undefined) settingsBody.arrondir_tarifs        = Boolean(raw.arrondir_tarifs);
  if (raw.rehausseur_max         !== undefined) settingsBody.rehausseur_max         = Number(raw.rehausseur_max);
  if (raw.rehausseur_prix        !== undefined) settingsBody.rehausseur_prix        = Number(raw.rehausseur_prix);
  if (raw.siege_auto_max         !== undefined) settingsBody.siege_auto_max         = Number(raw.siege_auto_max);
  if (raw.siege_auto_prix        !== undefined) settingsBody.siege_auto_prix        = Number(raw.siege_auto_prix);
  if (raw.msg_mode_vacances      !== undefined) settingsBody.msg_mode_vacances      = raw.msg_mode_vacances;
  if (raw.msg_vehicule_reserve   !== undefined) settingsBody.msg_vehicule_reserve   = raw.msg_vehicule_reserve;
  if (raw.paiement_chauffeur     !== undefined) settingsBody.paiement_chauffeur     = Boolean(raw.paiement_chauffeur);
  if (raw.paiement_en_ligne      !== undefined) settingsBody.paiement_en_ligne      = Boolean(raw.paiement_en_ligne);
  if (raw.mode_vacances          !== undefined) settingsBody.mode_vacances          = Boolean(raw.mode_vacances);
  if (raw.msg_mode_vacances      !== undefined) settingsBody.msg_mode_vacances      = raw.msg_mode_vacances;
  if (raw.notif_email            !== undefined) settingsBody.notif_email            = Boolean(raw.notif_email);
  if (raw.notif_sms              !== undefined) settingsBody.notif_sms              = Boolean(raw.notif_sms);
  if (raw.notif_whatsapp         !== undefined) settingsBody.notif_whatsapp         = Boolean(raw.notif_whatsapp);
  // remove_branding and stripe_account_id intentionally excluded (admin-controlled add-ons)

  const settings = await prisma.settings.upsert({
    where:  { tenant_id: tenant!.id },
    update: settingsBody,
    create: { tenant_id: tenant!.id, ...settingsBody },
  });

  return NextResponse.json(settings);
}
