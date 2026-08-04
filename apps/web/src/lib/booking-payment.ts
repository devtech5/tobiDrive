import type { Booking, Settings, Tenant } from "@prisma/client";
import { prisma } from "./prisma";
import { sendBookingNotifications } from "./booking-notifications";

// Marque une réservation comme payée et notifie — appelable à la fois depuis le webhook Stripe
// Connect (source de vérité) et depuis le retour navigateur du client (fast-path UX) : le update
// conditionnel garantit qu'un seul des deux appels concurrents déclenche les notifications.
export async function finalizeBookingPayment(
  tenant: Tenant & { settings: Settings | null },
  booking: Booking,
): Promise<void> {
  const { count } = await prisma.booking.updateMany({
    where: { id: booking.id, paiement_statut: { not: "PAID" } },
    data: { paiement_statut: "PAID" },
  });
  if (count === 0) return; // déjà finalisée par l'autre chemin

  const [updated, vehicle] = await Promise.all([
    prisma.booking.findUniqueOrThrow({ where: { id: booking.id } }),
    prisma.vehicle.findUnique({ where: { id: booking.vehicle_id } }),
  ]);
  if (vehicle) {
    sendBookingNotifications(tenant, tenant.settings, vehicle, updated);
  }
}
