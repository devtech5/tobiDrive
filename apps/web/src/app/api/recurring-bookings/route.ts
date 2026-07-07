import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateBookingRef } from "@/lib/refs";
import { computeOccurrences, type RecurrenceRule } from "@/lib/recurring";

const HORIZON_DAYS = 60; // fenêtre de génération automatique à la création

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const rules = await prisma.recurringBooking.findMany({
    where: { tenant_id: tenant!.id },
    include: {
      vehicle: { select: { id: true, nom: true } },
      bookings: { select: { id: true, date_aller: true, statut: true }, orderBy: { date_aller: "asc" } },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(rules);
}

export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const {
    vehicle_id, client_prenom, client_nom, client_email, client_telephone,
    depart_adresse, depart_lat, depart_lng, arrivee_adresse, arrivee_lat, arrivee_lng,
    distance_km, duree_minutes, tarif_total, passagers, bagages,
    heure, frequence, jours_semaine, jour_du_mois, date_debut, date_fin, paiement_mode,
  } = body;

  if (!vehicle_id || !client_prenom || !client_nom || !client_email || !heure || !frequence || !date_debut) {
    return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
  }
  if (frequence === "WEEKLY" && (!Array.isArray(jours_semaine) || jours_semaine.length === 0)) {
    return NextResponse.json({ error: "Sélectionnez au moins un jour de la semaine" }, { status: 400 });
  }
  if (frequence === "MONTHLY" && !jour_du_mois) {
    return NextResponse.json({ error: "Sélectionnez un jour du mois" }, { status: 400 });
  }

  const vehicle = await prisma.vehicle.findFirst({ where: { id: vehicle_id, tenant_id: tenant!.id } });
  if (!vehicle) return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });

  const rule = await prisma.recurringBooking.create({
    data: {
      tenant_id: tenant!.id,
      vehicle_id,
      client_prenom, client_nom, client_email,
      client_telephone: client_telephone ?? null,
      depart_adresse, depart_lat: depart_lat ?? 0, depart_lng: depart_lng ?? 0,
      arrivee_adresse, arrivee_lat: arrivee_lat ?? 0, arrivee_lng: arrivee_lng ?? 0,
      distance_km: distance_km ?? 0,
      duree_minutes: duree_minutes ?? 0,
      tarif_total: tarif_total ?? 0,
      devise: tenant!.settings?.devise ?? "XOF",
      paiement_mode: paiement_mode ?? "DRIVER",
      passagers: passagers ?? 1,
      bagages: bagages ?? 0,
      heure,
      frequence,
      jours_semaine: frequence === "WEEKLY" ? jours_semaine : [],
      jour_du_mois: frequence === "MONTHLY" ? jour_du_mois : null,
      date_debut: new Date(date_debut),
      date_fin: date_fin ? new Date(date_fin) : null,
    },
  });

  const created = await generateForRule(rule.id, tenant!.id);

  return NextResponse.json({ rule, generated: created });
}

export async function generateForRule(ruleId: string, tenantId: string) {
  const rule = await prisma.recurringBooking.findFirst({ where: { id: ruleId, tenant_id: tenantId } });
  if (!rule || !rule.actif) return 0;

  const now = new Date();
  const from = rule.derniere_generation && rule.derniere_generation > now ? rule.derniere_generation : now;
  const to = new Date(now.getTime() + HORIZON_DAYS * 24 * 60 * 60 * 1000);

  const ruleForCompute: RecurrenceRule = {
    frequence: rule.frequence,
    jours_semaine: rule.jours_semaine,
    jour_du_mois: rule.jour_du_mois,
    date_debut: rule.date_debut,
    date_fin: rule.date_fin,
    heure: rule.heure,
  };

  const dates = computeOccurrences(ruleForCompute, from, to);
  if (dates.length === 0) return 0;

  await prisma.$transaction([
    ...dates.map((date_aller) =>
      prisma.booking.create({
        data: {
          id: generateBookingRef("VTC"),
          tenant_id: tenantId,
          vehicle_id: rule.vehicle_id,
          recurring_booking_id: rule.id,
          client_prenom: rule.client_prenom,
          client_nom: rule.client_nom,
          client_email: rule.client_email,
          client_telephone: rule.client_telephone ?? "",
          depart_adresse: rule.depart_adresse, depart_lat: rule.depart_lat, depart_lng: rule.depart_lng,
          arrivee_adresse: rule.arrivee_adresse, arrivee_lat: rule.arrivee_lat, arrivee_lng: rule.arrivee_lng,
          distance_km: rule.distance_km,
          duree_minutes: rule.duree_minutes,
          tarif_total: rule.tarif_total,
          devise: rule.devise,
          paiement_mode: rule.paiement_mode,
          passagers: rule.passagers,
          bagages: rule.bagages,
          type_trajet: "ONE_WAY",
          date_aller,
          statut: "CONFIRMED",
        },
      })
    ),
    prisma.recurringBooking.update({ where: { id: rule.id }, data: { derniere_generation: to } }),
  ]);

  return dates.length;
}
