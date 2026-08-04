import { encrypt, decrypt } from "./crypto";

const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

// Le state OAuth encode le tenant + un horodatage, chiffré avec la même clé que les identifiants
// de paiement — sert de jeton anti-CSRF vérifiable sans stockage serveur supplémentaire.
export function buildConnectState(tenantId: string): string {
  return encrypt(JSON.stringify({ tenant_id: tenantId, ts: Date.now() }));
}

export function readConnectState(state: string): { tenant_id: string } | null {
  try {
    const { tenant_id, ts } = JSON.parse(decrypt(state)) as { tenant_id: string; ts: number };
    if (!tenant_id || Date.now() - ts > OAUTH_STATE_TTL_MS) return null;
    return { tenant_id };
  } catch {
    return null;
  }
}

export function getConnectRedirectUri(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${appUrl}/api/stripe/connect/callback`;
}

export function getConnectAuthorizeUrl(state: string): string {
  const clientId = process.env.STRIPE_CONNECT_CLIENT_ID;
  if (!clientId) throw new Error("STRIPE_CONNECT_CLIENT_ID manquant");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: "read_write",
    redirect_uri: getConnectRedirectUri(),
    state,
  });
  return `https://connect.stripe.com/oauth/authorize?${params.toString()}`;
}
