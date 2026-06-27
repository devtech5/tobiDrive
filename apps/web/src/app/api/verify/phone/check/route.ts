import { NextRequest, NextResponse } from "next/server";
import { getTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const tenant = await getTenant();
  if (!tenant) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { code } = await req.json();
  if (!code) return NextResponse.json({ error: "Code manquant" }, { status: 400 });

  const record = await prisma.tenant.findUnique({
    where: { id: tenant.id },
    select: { phone_otp: true, phone_otp_expires: true },
  });

  if (!record?.phone_otp || !record.phone_otp_expires) {
    return NextResponse.json({ error: "Aucun code en attente" }, { status: 400 });
  }

  if (new Date() > record.phone_otp_expires) {
    return NextResponse.json({ error: "Code expiré" }, { status: 400 });
  }

  if (record.phone_otp !== code.trim()) {
    return NextResponse.json({ error: "Code incorrect" }, { status: 400 });
  }

  // Mark phone as verified, clear OTP
  await prisma.tenant.update({
    where: { id: tenant.id },
    data: { phone_verified: true, phone_otp: null, phone_otp_expires: null },
  });

  return NextResponse.json({ ok: true });
}
