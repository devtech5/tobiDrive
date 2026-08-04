import type { Booking, Settings, Tenant, Vehicle } from "@prisma/client";
import { sendBookingConfirmation, sendOperatorNotification } from "./email";
import {
  sendSmsBookingConfirmation, sendSmsOperatorNotification,
  sendWhatsAppBookingConfirmation, sendWhatsAppOperatorNotification,
} from "./sms";

// Notifications de réservation (email/SMS/WhatsApp au client + à l'opérateur) — fire & forget
export function sendBookingNotifications(
  tenant: Tenant,
  settings: Settings | null,
  vehicle: Pick<Vehicle, "nom">,
  booking: Booking,
) {
  const notifData = {
    booking_id: booking.id,
    client_prenom: booking.client_prenom,
    client_nom: booking.client_nom,
    client_email: booking.client_email,
    vehicule: vehicle.nom,
    depart: booking.depart_adresse,
    arrivee: booking.arrivee_adresse,
    date_aller: booking.date_aller.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }),
    tarif: booking.tarif_total.toLocaleString(),
    devise: booking.devise,
    operateur_nom: tenant.nom,
    operateur_telephone: tenant.telephone ?? undefined,
  };

  const notifParams = {
    client: `${booking.client_prenom} ${booking.client_nom}`,
    vehicule: vehicle.nom,
    date: notifData.date_aller,
    tarif: notifData.tarif,
    devise: booking.devise,
  };

  return Promise.all([
    sendBookingConfirmation(booking.client_email, notifData),
    sendOperatorNotification(tenant.email, notifData),
    ...(settings?.notif_sms && booking.client_telephone
      ? [sendSmsBookingConfirmation(booking.client_telephone, { ...notifParams, operateur: tenant.nom })]
      : []
    ),
    ...(settings?.notif_sms && tenant.telephone
      ? [sendSmsOperatorNotification(tenant.telephone, notifParams)]
      : []
    ),
    ...(settings?.notif_whatsapp && booking.client_telephone
      ? [sendWhatsAppBookingConfirmation(booking.client_telephone, { ...notifParams, operateur: tenant.nom })]
      : []
    ),
    ...(settings?.notif_whatsapp && (settings.whatsapp_number ?? tenant.telephone)
      ? [sendWhatsAppOperatorNotification((settings.whatsapp_number ?? tenant.telephone)!, notifParams)]
      : []
    ),
  ]).catch(console.error);
}
