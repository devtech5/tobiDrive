import { Resend } from "resend";
import twilio from "twilio";
import { render } from "@react-email/render";
import { prisma } from "@/lib/prisma";
import { sendBookingCancelled } from "@/lib/email";
import BookingConfirmation from "@/emails/BookingConfirmation";
import NewBookingOperator from "@/emails/NewBookingOperator";
import { NOREPLY_EMAIL } from "@/lib/constants";

function getResend() { return new Resend(process.env.RESEND_API_KEY); }
function getTwilio() { return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN); }

const FROM = () => process.env.RESEND_FROM_EMAIL ?? NOREPLY_EMAIL;
const TWILIO_SMS = () => process.env.TWILIO_PHONE_NUMBER ?? "";
const TWILIO_WA = () => process.env.TWILIO_WHATSAPP_NUMBER ?? "";
const APP_URL = () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

function fmt(date: Date): string {
  return date.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const { error } = await getResend().emails.send({ from: FROM(), to, subject, html });
  if (error) console.error("[notify] email error:", error);
}

async function sendSms(to: string, body: string): Promise<void> {
  await getTwilio().messages.create({ body, from: TWILIO_SMS(), to });
}

async function sendWhatsApp(to: string, body: string): Promise<void> {
  await getTwilio().messages.create({ body, from: TWILIO_WA(), to: `whatsapp:${to}` });
}

async function loadBooking(id: string) {
  return prisma.booking.findUnique({
    where: { id },
    include: {
      vehicle: true,
      driver: true,
      tenant: { include: { settings: true } },
    },
  });
}

export async function notifyNewBooking(bookingId: string): Promise<void> {
  try {
    const booking = await loadBooking(bookingId);
    if (!booking) return;

    const { tenant, vehicle } = booking;
    const s = tenant.settings;
    const date = fmt(booking.date_aller);
    const notifEmail = s?.notif_email ?? true;
    const notifSms = s?.notif_sms ?? true;
    const notifWa = s?.notif_whatsapp ?? true;

    const tasks: Promise<void>[] = [];

    if (notifEmail && tenant.email) {
      const html = await render(
        <NewBookingOperator
          operator_prenom={tenant.nom.split(" ")[0]}
          client_prenom={booking.client_prenom}
          client_nom={booking.client_nom}
          client_telephone={booking.client_telephone}
          depart_adresse={booking.depart_adresse}
          arrivee_adresse={booking.arrivee_adresse}
          date_aller={date}
          vehicle_nom={vehicle.nom}
          tarif_total={booking.tarif_total}
          devise={booking.devise}
          dashboard_url={`${APP_URL()}/dashboard/reservations/${bookingId}`}
        />,
      );
      tasks.push(
        sendEmail(
          tenant.email,
          `Nouvelle réservation — ${booking.client_prenom} ${booking.client_nom}`,
          html,
        ),
      );
    }

    const msg = `Nouvelle réservation de ${booking.client_prenom} ${booking.client_nom} le ${date}. Départ : ${booking.depart_adresse}. Tarif : ${booking.tarif_total} ${booking.devise}.`;

    if (notifSms && tenant.telephone) tasks.push(sendSms(tenant.telephone, msg));
    if (notifWa && tenant.telephone) tasks.push(sendWhatsApp(tenant.telephone, msg));

    await Promise.all(tasks);
  } catch (err) {
    console.error("[notify] notifyNewBooking:", err);
  }
}

export async function notifyBookingConfirmed(bookingId: string): Promise<void> {
  try {
    const booking = await loadBooking(bookingId);
    if (!booking) return;

    const { tenant, vehicle, driver } = booking;
    const s = tenant.settings;
    const date = fmt(booking.date_aller);
    const notifEmail = s?.notif_email ?? true;
    const notifSms = s?.notif_sms ?? true;

    const tasks: Promise<void>[] = [];

    if (notifEmail) {
      const html = await render(
        <BookingConfirmation
          client_prenom={booking.client_prenom}
          depart_adresse={booking.depart_adresse}
          arrivee_adresse={booking.arrivee_adresse}
          date_aller={date}
          vehicle_nom={vehicle.nom}
          tarif_total={booking.tarif_total}
          devise={booking.devise}
          driver_nom={driver ? `${driver.prenom} ${driver.nom}` : undefined}
          driver_telephone={driver?.telephone ?? undefined}
          operator_nom={tenant.nom}
        />,
      );
      tasks.push(
        sendEmail(
          booking.client_email,
          `Réservation confirmée — ${tenant.nom}`,
          html,
        ),
      );
    }

    if (notifSms && booking.client_telephone) {
      const driverInfo = driver
        ? `${driver.prenom} ${driver.nom} - ${driver.telephone}`
        : tenant.nom;
      tasks.push(
        sendSms(
          booking.client_telephone,
          `Votre réservation Tobi Drive est confirmée. Chauffeur : ${driverInfo}. Le ${date} de ${booking.depart_adresse}.`,
        ),
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.error("[notify] notifyBookingConfirmed:", err);
  }
}

export async function notifyBookingCancelled(bookingId: string): Promise<void> {
  try {
    const booking = await loadBooking(bookingId);
    if (!booking) return;

    const { tenant } = booking;
    const s = tenant.settings;
    const date = fmt(booking.date_aller);
    const notifEmail = s?.notif_email ?? true;
    const notifSms = s?.notif_sms ?? true;

    const tasks: Promise<void>[] = [];

    if (notifEmail) {
      tasks.push(
        sendBookingCancelled(booking.client_email, {
          booking_id: booking.id,
          client_prenom: booking.client_prenom,
          client_nom: booking.client_nom,
          client_email: booking.client_email,
          vehicule: booking.vehicle.nom,
          depart: booking.depart_adresse,
          arrivee: booking.arrivee_adresse,
          date_aller: date,
          tarif: booking.tarif_total.toLocaleString("fr-FR"),
          devise: booking.devise,
          operateur_nom: tenant.nom,
          operateur_telephone: tenant.telephone ?? undefined,
        }),
      );
    }

    if (notifSms && booking.client_telephone) {
      tasks.push(
        sendSms(
          booking.client_telephone,
          `Votre réservation Tobi Drive du ${date} a été annulée. Contactez l'opérateur pour plus d'info.`,
        ),
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.error("[notify] notifyBookingCancelled:", err);
  }
}

export async function notifyDriverAssigned(bookingId: string): Promise<void> {
  try {
    const booking = await loadBooking(bookingId);
    if (!booking?.driver) return;

    const { tenant, driver } = booking;
    const s = tenant.settings;
    const date = fmt(booking.date_aller);
    const notifSms = s?.notif_sms ?? true;
    const notifWa = s?.notif_whatsapp ?? true;

    const msg = `Nouvelle course assignée. Client : ${booking.client_prenom} - ${booking.client_telephone}. Départ : ${booking.depart_adresse}. Le ${date}.`;

    const tasks: Promise<void>[] = [];
    if (notifSms) tasks.push(sendSms(driver.telephone, msg));
    if (notifWa) tasks.push(sendWhatsApp(driver.telephone, msg));

    await Promise.all(tasks);
  } catch (err) {
    console.error("[notify] notifyDriverAssigned:", err);
  }
}
