import { NextRequest, NextResponse } from "next/server";
import { getTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCountry } from "@/lib/countries";
import twilio from "twilio";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID!,
  process.env.TWILIO_AUTH_TOKEN!,
);

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Convert local number to E.164 using the tenant's country dial code
function toE164(tel: string, dialCode: string): string {
  const raw = tel.replace(/[\s\-().]/g, "");
  if (raw.startsWith("+")) return raw;           // already E.164
  if (raw.startsWith("00")) return "+" + raw.slice(2); // 00225... → +225...
  if (raw.startsWith("0")) return dialCode + raw.slice(1); // 07... → +22507...
  return dialCode + raw;                         // no prefix at all
}

export async function POST(req: NextRequest) {
  const tenant = await getTenant();
  if (!tenant) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { telephone, channel = "sms" } = await req.json();
  if (!telephone || telephone.trim().length < 6) {
    return NextResponse.json({ error: "Numéro invalide" }, { status: 400 });
  }
  if (!["sms", "whatsapp"].includes(channel)) {
    return NextResponse.json({ error: "Canal invalide" }, { status: 400 });
  }

  // Load tenant settings to get the country and dial code
  const settings = await prisma.settings.findUnique({
    where: { tenant_id: tenant.id },
    select: { pays_restriction: true },
  });
  const countryCode = settings?.pays_restriction ?? "CI";
  const country = getCountry(countryCode);
  const e164 = toE164(telephone.trim(), country.dialCode);

  const otp     = generateOtp();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 min

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: { phone_otp: otp, phone_otp_expires: expires },
  });

  const body = `Votre code de vérification Tobi Drive : ${otp} (valide 10 minutes)`;

  try {
    if (channel === "whatsapp") {
      await client.messages.create({
        from: process.env.TWILIO_WHATSAPP_NUMBER!,
        to:   `whatsapp:${e164}`,
        body,
      });
    } else {
      await client.messages.create({
        from: process.env.TWILIO_PHONE_NUMBER!,
        to:   e164,
        body,
      });
    }
  } catch (err: unknown) {
    console.error("[phone-verify] Twilio error:", err);
    const msg = (err as { message?: string })?.message ?? "Erreur d'envoi";
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  return NextResponse.json({ ok: true, channel, e164 });
}
