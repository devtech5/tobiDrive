import Stripe from "stripe";
import { prisma } from "./prisma";
import { decryptCredentials } from "./payment-gateways-server";

// Devises Stripe "zero-decimal" — le montant s'exprime déjà dans l'unité entière, pas de x100
const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW",
  "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export function toStripeAmount(amount: number, devise: string): number {
  const rounded = Math.round(amount);
  return ZERO_DECIMAL_CURRENCIES.has(devise.toUpperCase()) ? rounded : rounded * 100;
}

// Retourne un client Stripe utilisant les identifiants propres du tenant (passerelle STRIPE active), ou null si non configurée/désactivée
export async function getTenantStripe(tenantId: string): Promise<Stripe | null> {
  const gateway = await prisma.paymentGateway.findUnique({
    where: { tenant_id_type: { tenant_id: tenantId, type: "STRIPE" } },
  });
  if (!gateway || !gateway.actif) return null;

  const creds = decryptCredentials(gateway);
  const secretKey = creds.secret_key;
  if (!secretKey) return null;

  return new Stripe(secretKey, { apiVersion: "2026-06-24.dahlia" });
}
