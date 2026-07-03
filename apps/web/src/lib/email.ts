import { Resend } from "resend";
import { NOREPLY_EMAIL, APP_DOMAIN } from "./constants";

const FROM = process.env.RESEND_FROM_EMAIL ?? NOREPLY_EMAIL;

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "placeholder");
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BookingEmailData {
  booking_id: string;
  client_prenom: string;
  client_nom: string;
  client_email: string;
  vehicule: string;
  depart: string;
  arrivee: string;
  date_aller: string;
  tarif: string;
  devise: string;
  operateur_nom: string;
  operateur_telephone?: string;
}

// ─── Templates ────────────────────────────────────────────────────────────────

function bookingConfirmationHtml(d: BookingEmailData): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirmation de réservation</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08);">
        <!-- Header -->
        <tr><td style="background:#1e293b;padding:28px 32px;">
          <p style="margin:0;color:#ffffff;font-size:20px;font-weight:700;">🚗 Tobi Drive</p>
          <p style="margin:6px 0 0;color:#94a3b8;font-size:13px;">Votre réservation est confirmée</p>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:32px;">
          <p style="margin:0 0 6px;font-size:15px;color:#1e293b;">Bonjour <strong>${d.client_prenom}</strong>,</p>
          <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Votre réservation a bien été reçue. Voici le récapitulatif :</p>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;padding:20px;margin-bottom:24px;">
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;width:40%;">Référence</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;font-weight:600;">#${d.booking_id.slice(-8).toUpperCase()}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Véhicule</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;font-weight:600;">${d.vehicule}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Départ</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.depart}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Arrivée</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.arrivee}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Date</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.date_aller}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;margin-top:8px;">Montant</td>
                <td style="padding:6px 0;font-size:16px;color:#1e293b;font-weight:700;border-top:1px solid #e2e8f0;">${d.tarif} ${d.devise}</td></tr>
          </table>

          <p style="margin:0 0 4px;font-size:13px;color:#64748b;">Opérateur : <strong style="color:#1e293b;">${d.operateur_nom}</strong>${d.operateur_telephone ? ` — ${d.operateur_telephone}` : ""}</p>
          <p style="margin:16px 0 0;font-size:13px;color:#64748b;">En cas de question, contactez directement votre opérateur.</p>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f1f5f9;padding:16px 32px;">
          <p style="margin:0;font-size:11px;color:#94a3b8;text-align:center;">Propulsé par <strong>Tobi Drive</strong> — ${APP_DOMAIN}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function operatorNotificationHtml(d: BookingEmailData): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><title>Nouvelle réservation</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08);">
        <tr><td style="background:#2563eb;padding:24px 32px;">
          <p style="margin:0;color:#ffffff;font-size:18px;font-weight:700;">🔔 Nouvelle réservation reçue</p>
        </td></tr>
        <tr><td style="padding:28px 32px;">
          <p style="margin:0 0 20px;font-size:14px;color:#1e293b;">Une nouvelle réservation vient d'être effectuée sur votre widget :</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;padding:20px;">
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;width:40%;">Client</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;font-weight:600;">${d.client_prenom} ${d.client_nom}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Email</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.client_email}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Véhicule</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.vehicule}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Départ</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.depart}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Arrivée</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.arrivee}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Date</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.date_aller}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#64748b;border-top:1px solid #e2e8f0;">Montant</td>
                <td style="padding:6px 0;font-size:16px;color:#2563eb;font-weight:700;border-top:1px solid #e2e8f0;">${d.tarif} ${d.devise}</td></tr>
          </table>
          <p style="margin:20px 0 0;font-size:13px;color:#64748b;">Connectez-vous à votre dashboard pour affecter un chauffeur.</p>
        </td></tr>
        <tr><td style="background:#f1f5f9;padding:14px 32px;">
          <p style="margin:0;font-size:11px;color:#94a3b8;text-align:center;">Tobi Drive — ${APP_DOMAIN}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function bookingConfirmedByOperatorHtml(d: BookingEmailData): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Réservation confirmée</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08);">
        <!-- Header vert = confirmé -->
        <tr><td style="background:#16a34a;padding:28px 32px;">
          <p style="margin:0;color:#ffffff;font-size:20px;font-weight:700;">✅ Réservation confirmée</p>
          <p style="margin:6px 0 0;color:#bbf7d0;font-size:13px;">Votre chauffeur est réservé — bonne route !</p>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:32px;">
          <p style="margin:0 0 6px;font-size:15px;color:#1e293b;">Bonjour <strong>${d.client_prenom}</strong>,</p>
          <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
            Bonne nouvelle ! <strong>${d.operateur_nom}</strong> a confirmé votre réservation.
            Voici votre récapitulatif :
          </p>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:20px;margin-bottom:24px;">
            <tr><td style="padding:6px 0;font-size:13px;color:#166534;width:40%;font-weight:600;">Référence</td>
                <td style="padding:6px 0;font-size:13px;color:#14532d;font-weight:700;">${d.booking_id}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#166534;">Véhicule</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;font-weight:600;">${d.vehicule}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#166534;">Départ</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.depart}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#166534;">Arrivée</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.arrivee}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#166534;">Date</td>
                <td style="padding:6px 0;font-size:13px;color:#1e293b;">${d.date_aller}</td></tr>
            <tr><td style="padding:6px 0;font-size:13px;color:#166534;border-top:1px solid #bbf7d0;">Montant</td>
                <td style="padding:6px 0;font-size:16px;color:#16a34a;font-weight:700;border-top:1px solid #bbf7d0;">${d.tarif} ${d.devise}</td></tr>
          </table>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;padding:16px;margin-bottom:24px;">
            <tr><td style="font-size:13px;color:#64748b;">
              <strong style="color:#1e293b;">Votre opérateur :</strong> ${d.operateur_nom}
              ${d.operateur_telephone ? `<br>📞 <a href="tel:${d.operateur_telephone}" style="color:#2563eb;">${d.operateur_telephone}</a>` : ""}
            </td></tr>
          </table>

          <p style="margin:0;font-size:13px;color:#64748b;">
            Conservez cet email comme preuve de votre réservation.<br>
            En cas de besoin, contactez directement votre opérateur.
          </p>
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f1f5f9;padding:16px 32px;">
          <p style="margin:0;font-size:11px;color:#94a3b8;text-align:center;">Propulsé par <strong>Tobi Drive</strong> — ${APP_DOMAIN}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function bookingCancelledHtml(d: BookingEmailData): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Réservation annulée</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Inter,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08);">
        <tr><td style="background:#dc2626;padding:28px 32px;">
          <p style="margin:0;color:#ffffff;font-size:20px;font-weight:700;">❌ Réservation annulée</p>
          <p style="margin:6px 0 0;color:#fecaca;font-size:13px;">Votre réservation a été annulée</p>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="margin:0 0 6px;font-size:15px;color:#1e293b;">Bonjour <strong>${d.client_prenom}</strong>,</p>
          <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
            Votre réservation <strong>${d.booking_id}</strong> auprès de <strong>${d.operateur_nom}</strong> a été annulée.
          </p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:20px;margin-bottom:24px;">
            <tr><td style="padding:5px 0;font-size:13px;color:#991b1b;width:40%;">Trajet annulé</td>
                <td style="padding:5px 0;font-size:13px;color:#1e293b;">${d.depart} → ${d.arrivee}</td></tr>
            <tr><td style="padding:5px 0;font-size:13px;color:#991b1b;">Date</td>
                <td style="padding:5px 0;font-size:13px;color:#1e293b;">${d.date_aller}</td></tr>
          </table>
          <p style="margin:0;font-size:13px;color:#64748b;">
            Pour toute question, contactez votre opérateur :
            <strong style="color:#1e293b;">${d.operateur_nom}</strong>
            ${d.operateur_telephone ? ` — <a href="tel:${d.operateur_telephone}" style="color:#2563eb;">${d.operateur_telephone}</a>` : ""}
          </p>
        </td></tr>
        <tr><td style="background:#f1f5f9;padding:16px 32px;">
          <p style="margin:0;font-size:11px;color:#94a3b8;text-align:center;">Propulsé par <strong>Tobi Drive</strong> — ${APP_DOMAIN}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ─── Public API ────────────────────────────────────────────────────────────────

export async function sendBookingConfirmation(to: string, data: BookingEmailData) {
  const { error } = await getResend().emails.send({
    from: FROM, to,
    subject: `Confirmation de réservation — ${data.operateur_nom}`,
    html: bookingConfirmationHtml(data),
  });
  if (error) console.error("[email] sendBookingConfirmation failed:", error);
}

export async function sendBookingConfirmedByOperator(to: string, data: BookingEmailData) {
  const { error } = await getResend().emails.send({
    from: FROM, to,
    subject: `✅ Réservation confirmée — ${data.operateur_nom}`,
    html: bookingConfirmedByOperatorHtml(data),
  });
  if (error) console.error("[email] sendBookingConfirmedByOperator failed:", error);
}

export async function sendBookingCancelled(to: string, data: BookingEmailData) {
  const { error } = await getResend().emails.send({
    from: FROM, to,
    subject: `❌ Réservation annulée — ${data.operateur_nom}`,
    html: bookingCancelledHtml(data),
  });
  if (error) console.error("[email] sendBookingCancelled failed:", error);
}

export async function sendOperatorNotification(to: string, data: BookingEmailData) {
  const { error } = await getResend().emails.send({
    from: FROM, to,
    subject: `🔔 Nouvelle réservation — ${data.client_prenom} ${data.client_nom}`,
    html: operatorNotificationHtml(data),
  });
  if (error) console.error("[email] sendOperatorNotification failed:", error);
}
