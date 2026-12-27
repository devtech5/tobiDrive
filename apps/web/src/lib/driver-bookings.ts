import type { Driver, Prisma } from "@prisma/client";
import { prisma } from "./prisma";

// Champs d'une course visibles par le chauffeur — rien d'autre ne quitte le serveur
const BOOKING_FIELDS = {
  id: true,
  client_prenom: true,
  client_nom: true,
  client_telephone: true,
  depart_adresse: true,
  arrivee_adresse: true,
  date_aller: true,
  passagers: true,
  bagages: true,
  client_notes: true,
  tarif_total: true,
  devise: true,
  statut: true,
  vehicle: { select: { id: true, nom: true } },
} satisfies Prisma.BookingSelect;

export function driverHistory(driver: Driver) {
  return prisma.booking.findMany({
    where: { driver_id: driver.id, tenant_id: driver.tenant_id, statut: { not: "CANCELLED" } },
    select: BOOKING_FIELDS,
    orderBy: { date_aller: "desc" },
    take: 50,
  });
}

// Profil du chauffeur + ses courses du jour (écran d'accueil de l'espace chauffeur)
export async function driverHome(driver: Driver) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const bookings = await prisma.booking.findMany({
    where: {
      driver_id: driver.id,
      tenant_id: driver.tenant_id,
      date_aller: { gte: today, lt: tomorrow },
      statut: { not: "CANCELLED" },
    },
    select: BOOKING_FIELDS,
    orderBy: { date_aller: "asc" },
  });

  return {
    id: driver.id,
    prenom: driver.prenom,
    nom: driver.nom,
    telephone: driver.telephone,
    photo: driver.photo,
    statut: driver.statut,
    bookings,
  };
}
