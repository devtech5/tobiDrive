import { prisma } from "./prisma";

// Devises Stripe "zero-decimal" — le montant s'exprime déjà dans l'unité entière, pas de x100
const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW",
  "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export function toStripeAmount(amount: number, devise: string): number {
  const rounded = Math.round(amount);
  return ZERO_DECIMAL_CURRENCIES.has(devise.toUpperCase()) ? rounded : rounded * 100;
}

// Retourne l'identifiant du compte Stripe Connect du tenant (compte indépendant, connecté via OAuth),
// ou null si non connecté. Les appels API se font ensuite avec le client Stripe de la plateforme
// (lib/stripe.ts) + { stripeAccount: accountId } — jamais avec une clé secrète propre au tenant.
export async function getTenantStripeAccountId(tenantId: string): Promise<string | null> {
  const settings = await prisma.settings.findUnique({ where: { tenant_id: tenantId } });
  return settings?.stripe_account_id ?? null;
}
