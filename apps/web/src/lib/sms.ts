import twilio from "twilio";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

const FROM_SMS       = process.env.TWILIO_PHONE_NUMBER     ?? "";
const FROM_WHATSAPP  = process.env.TWILIO_WHATSAPP_NUMBER  ?? "";

async function send(to: string, body: string, channel: "sms" | "whatsapp") {
  try {
    const from = channel === "whatsapp" ? FROM_WHATSAPP : FROM_SMS;
    const toNum = channel === "whatsapp" ? `whatsapp:${to}` : to;
    await client.messages.create({ from, to: toNum, body });
  } catch (err) {
    console.error(`[sms] ${channel} to ${to} failed:`, err);
  }
}

export async function sendSmsBookingConfirmation(telephone: string, params: {
  client: string;
  vehicule: string;
  date: string;
  tarif: string;
  devise: string;
  operateur: string;
}) {
  const msg = `✅ Réservation confirmée chez ${params.operateur}\n🚗 ${params.vehicule}\n📅 ${params.date}\n💰 ${params.tarif} ${params.devise}\nMerci de votre confiance !`;
  await send(telephone, msg, "sms");
}

export async function sendSmsOperatorNotification(telephone: string, params: {
  client: string;
  vehicule: string;
  date: string;
  tarif: string;
  devise: string;
}) {
  const msg = `🔔 Nouvelle réservation !\nClient : ${params.client}\n🚗 ${params.vehicule}\n📅 ${params.date}\n💰 ${params.tarif} ${params.devise}\nConnectez-vous à votre dashboard pour affecter un chauffeur.`;
  await send(telephone, msg, "sms");
}

export async function sendWhatsAppBookingConfirmation(telephone: string, params: {
  client: string;
  vehicule: string;
  date: string;
  tarif: string;
  devise: string;
  operateur: string;
}) {
  const msg = `✅ *Réservation confirmée chez ${params.operateur}*\n🚗 ${params.vehicule}\n📅 ${params.date}\n💰 *${params.tarif} ${params.devise}*\nMerci de votre confiance !`;
  await send(telephone, msg, "whatsapp");
}

export async function sendWhatsAppOperatorNotification(telephone: string, params: {
  client: string;
  vehicule: string;
  date: string;
  tarif: string;
  devise: string;
}) {
  const msg = `🔔 *Nouvelle réservation !*\nClient : ${params.client}\n🚗 ${params.vehicule}\n📅 ${params.date}\n💰 *${params.tarif} ${params.devise}*\nConnectez-vous à votre dashboard.`;
  await send(telephone, msg, "whatsapp");
}
