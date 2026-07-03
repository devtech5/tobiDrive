import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";
import { NOREPLY_EMAIL } from "@/lib/constants";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "placeholder");
}

const FROM = process.env.RESEND_FROM_EMAIL ?? NOREPLY_EMAIL;

// POST /api/bookings/[id]/subcontract — envoie la course à un sous-traitant
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { id } = await params;
  const booking = await prisma.booking.findFirst({
    where: { id, tenant_id: tenant!.id },
    include: { vehicle: { select: { nom: true } } },
  });
  if (!booking) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const body = await req.json();
  const { email, nom, telephone, message } = body as {
    email?: string;
    nom?: string;
    telephone?: string;
    message?: string;
  };

  if (!email && !telephone) {
    return NextResponse.json({ error: "Email ou téléphone du sous-traitant requis" }, { status: 400 });
  }

  const dateStr = new Date(booking.date_aller).toLocaleString("fr-FR", {
    dateStyle: "full", timeStyle: "short", timeZone: "Africa/Abidjan",
  });

  if (email) {
    const html = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><title>Sous-traitance de course</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px;">
    <tr><td align="center">
      <table width="580" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08);">
        <tr><td style="background:#1e293b;padding:24px 32px;">
          <p style="margin:0;color:#fff;font-size:18px;font-weight:700;">🚗 Tobi Drive — Sous-traitance</p>
          <p style="margin:6px 0 0;color:#94a3b8;font-size:12px;">Course partagée par ${tenant!.nom}</p>
        </td></tr>
        <tr><td style="padding:28px 32px;">
          <p style="margin:0 0 20px;font-size:15px;color:#1e293b;">Bonjour${nom ? ` ${nom}` : ""},</p>
          <p style="margin:0 0 20px;font-size:14px;color:#475569;">
            <strong>${tenant!.nom}</strong> vous confie la course suivante :
          </p>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;margin-bottom:24px;">
            <tr><td style="padding:20px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;width:140px;">Réf.</td><td style="padding:6px 0;font-size:13px;font-weight:600;color:#1e293b;font-family:monospace;">${booking.id}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Client</td><td style="padding:6px 0;font-size:13px;font-weight:600;color:#1e293b;">${booking.client_prenom} ${booking.client_nom}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Téléphone</td><td style="padding:6px 0;font-size:13px;color:#1e293b;">${booking.client_telephone}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Départ</td><td style="padding:6px 0;font-size:13px;color:#1e293b;">${booking.depart_adresse}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Arrivée</td><td style="padding:6px 0;font-size:13px;color:#1e293b;">${booking.arrivee_adresse}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Date</td><td style="padding:6px 0;font-size:13px;font-weight:600;color:#1e293b;">${dateStr}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Véhicule</td><td style="padding:6px 0;font-size:13px;color:#1e293b;">${booking.vehicle?.nom ?? "—"}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Passagers</td><td style="padding:6px 0;font-size:13px;color:#1e293b;">${booking.passagers}</td></tr>
                <tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Tarif convenu</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#1e293b;">${booking.tarif_total.toLocaleString("fr-FR")} ${booking.devise}</td></tr>
                ${booking.client_notes ? `<tr><td style="padding:6px 0;font-size:13px;color:#64748b;">Notes client</td><td style="padding:6px 0;font-size:13px;color:#1e293b;">${booking.client_notes}</td></tr>` : ""}
              </table>
            </td></tr>
          </table>
          ${message ? `<p style="font-size:13px;color:#475569;margin:0 0 20px;padding:12px 16px;background:#f1f5f9;border-radius:8px;border-left:3px solid #3b82f6;">${message}</p>` : ""}
          <p style="font-size:12px;color:#94a3b8;margin:24px 0 0;">
            Pour toute question, contactez ${tenant!.nom}${tenant!.telephone ? ` au ${tenant!.telephone}` : ""}.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

    await getResend().emails.send({
      from: FROM,
      to:   email,
      subject: `🚗 Course à sous-traiter — ${booking.id}`,
      html,
    });
  }

  return NextResponse.json({ ok: true });
}
