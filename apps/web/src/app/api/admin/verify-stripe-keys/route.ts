import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { decryptCredentials } from "@/lib/payment-gateways-server";

async function requireSuperAdmin() {
  const { userId } = await auth();
  if (!userId) return null;
  const tenant = await prisma.tenant.findFirst({ where: { clerk_user_id: userId } });
  if (!tenant || tenant.email !== process.env.SUPER_ADMIN_EMAIL) return null;
  return tenant;
}

interface GatewayCheck {
  tenant_id: string;
  tenant_nom: string;
  tenant_email: string;
  actif: boolean;
  sandbox_declare: boolean; // valeur du toggle "sandbox" enregistrée par le tenant
  cle_presente: boolean;
  cle_valide: boolean | null; // null = pas vérifiable (aucune clé)
  mode_reel: "live" | "test" | null; // déduit de la réponse Stripe, indépendamment de ce que le tenant a déclaré
  erreur: string | null;
}

// GET /api/admin/verify-stripe-keys — vérifie auprès de Stripe que chaque clé secrète enregistrée par un tenant est valide
export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const gateways = await prisma.paymentGateway.findMany({
    where: { type: "STRIPE" },
    include: { tenant: { select: { id: true, nom: true, email: true } } },
  });

  const results: GatewayCheck[] = await Promise.all(
    gateways.map(async (g): Promise<GatewayCheck> => {
      const base = {
        tenant_id: g.tenant.id,
        tenant_nom: g.tenant.nom,
        tenant_email: g.tenant.email,
        actif: g.actif,
        sandbox_declare: g.sandbox,
      };

      const creds = decryptCredentials(g);
      const secretKey = creds.secret_key;
      if (!secretKey) {
        return { ...base, cle_presente: false, cle_valide: null, mode_reel: null, erreur: "Aucune clé secrète enregistrée" };
      }

      try {
        const stripe = new Stripe(secretKey, { apiVersion: "2026-06-24.dahlia" });
        const balance = await stripe.balance.retrieve();
        return {
          ...base,
          cle_presente: true,
          cle_valide: true,
          mode_reel: balance.livemode ? "live" : "test",
          erreur: null,
        };
      } catch (e) {
        const message = e instanceof Stripe.errors.StripeError ? e.message : "Erreur inconnue lors de la vérification";
        return { ...base, cle_presente: true, cle_valide: false, mode_reel: null, erreur: message };
      }
    }),
  );

  const summary = {
    total: results.length,
    valides: results.filter(r => r.cle_valide === true).length,
    invalides: results.filter(r => r.cle_valide === false).length,
    sans_cle: results.filter(r => r.cle_valide === null).length,
    incoherence_sandbox: results.filter(r => r.cle_valide && r.mode_reel !== null && (r.mode_reel === "live") === r.sandbox_declare).length,
  };

  return NextResponse.json({ summary, results });
}
