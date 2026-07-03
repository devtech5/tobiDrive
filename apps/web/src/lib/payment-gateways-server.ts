import type { PaymentGateway } from "@prisma/client";
import { decrypt } from "./crypto";
import { getGatewayMeta, type GatewayType } from "./payment-gateways";

// Server-only — ne jamais importer ce module depuis un composant client (dépend de node:crypto)

export function decryptCredentials(g: { credentials_enc: string | null }): Record<string, string> {
  if (!g.credentials_enc) return {};
  try {
    return JSON.parse(decrypt(g.credentials_enc));
  } catch {
    return {};
  }
}

// Représentation sûre à renvoyer au client : les champs "password" deviennent un booléen (has value), jamais la valeur
export function serializeGateway(g: PaymentGateway) {
  const meta = getGatewayMeta(g.type as GatewayType);
  const creds = decryptCredentials(g);

  const values: Record<string, string | boolean> = {};
  for (const f of meta.fields) {
    values[f.key] = f.type === "password" ? !!creds[f.key] : (creds[f.key] ?? "");
  }

  return {
    type: g.type,
    actif: g.actif,
    sandbox: g.sandbox,
    titre: g.titre ?? meta.defaultTitre,
    values,
  };
}
