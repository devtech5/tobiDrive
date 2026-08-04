import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/crypto";
import { isGatewayType, getGatewayMeta } from "@/lib/payment-gateways";
import { decryptCredentials, serializeGateway } from "@/lib/payment-gateways-server";

// PUT /api/payment-gateways/[type] — active/désactive une passerelle et enregistre ses identifiants (chiffrés)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const { type: rawType } = await params;
  const type = rawType.toUpperCase();
  if (!isGatewayType(type)) {
    return NextResponse.json({ error: "Passerelle inconnue" }, { status: 400 });
  }

  const meta = getGatewayMeta(type);
  const body = await req.json();
  const { actif, sandbox, titre, values } = body as {
    actif?: boolean; sandbox?: boolean; titre?: string; values?: Record<string, string>;
  };

  const existing = await prisma.paymentGateway.findUnique({
    where: { tenant_id_type: { tenant_id: tenant!.id, type } },
  });

  const data: Record<string, unknown> = {};
  if (actif !== undefined)   data.actif = Boolean(actif);
  if (sandbox !== undefined) data.sandbox = Boolean(sandbox);
  if (titre !== undefined)   data.titre = titre || null;

  if (values) {
    // Rejette une valeur dont le préfixe ne correspond pas au champ attendu — évite de coller par erreur
    // la clé d'une autre passerelle (ex. merchant_key AfribaPay "mk_..." dans le champ Stripe "secret_key")
    for (const f of meta.fields) {
      const v = values[f.key];
      if (!v || !f.prefixes) continue;
      if (!f.prefixes.some(p => v.startsWith(p))) {
        return NextResponse.json(
          { error: `${f.label} invalide : doit commencer par "${f.prefixes.join('" ou "')}"` },
          { status: 400 },
        );
      }
    }

    const creds = existing ? decryptCredentials(existing) : {};
    for (const f of meta.fields) {
      const v = values[f.key];
      if (v === undefined) continue;
      // Un champ "password" laissé vide = on garde la valeur déjà enregistrée
      if (f.type === "password") {
        if (v) creds[f.key] = v;
      } else {
        creds[f.key] = v;
      }
    }
    data.credentials_enc = encrypt(JSON.stringify(creds));
  }

  const gateway = await prisma.paymentGateway.upsert({
    where:  { tenant_id_type: { tenant_id: tenant!.id, type } },
    update: data,
    create: { tenant_id: tenant!.id, type, ...data },
  });

  return NextResponse.json(serializeGateway(gateway));
}
