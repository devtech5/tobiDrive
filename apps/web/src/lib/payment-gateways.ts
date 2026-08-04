export type GatewayType = "STRIPE" | "PAYSTACK";

export interface GatewayFieldDef {
  key: string;
  label: string;
  type: "text" | "password";
  placeholder?: string;
  prefixes?: string[]; // préfixes attendus (ex. "sk_" pour une clé secrète Stripe) — évite les confusions entre passerelles
}

export interface GatewayMeta {
  type: GatewayType;
  label: string;
  initials: string;
  color: string;
  description: string;
  defaultTitre: string;
  fields: GatewayFieldDef[];
}

// Chaque passerelle a ses propres identifiants — pas de format clé publique/secrète uniforme.
export const GATEWAY_META: GatewayMeta[] = [
  {
    type: "STRIPE",
    label: "Stripe",
    initials: "ST",
    color: "bg-indigo-600",
    description: "Paiement par carte bancaire — connectez votre propre compte Stripe, indépendant de la plateforme.",
    defaultTitre: "Stripe",
    fields: [
      { key: "public_key", label: "Clé publique",  type: "text",     placeholder: "pk_live_...", prefixes: ["pk_"] },
      { key: "secret_key", label: "Clé secrète",    type: "password", placeholder: "sk_live_...", prefixes: ["sk_"] },
    ],
  },
  {
    type: "PAYSTACK",
    label: "Paystack",
    initials: "PS",
    color: "bg-sky-500",
    description: "Passerelle de paiement africaine — cartes Visa/Mastercard, Mobile Money.",
    defaultTitre: "Paystack",
    fields: [
      { key: "public_key", label: "Clé publique", type: "text",     placeholder: "pk_live_...", prefixes: ["pk_"] },
      { key: "secret_key", label: "Clé secrète",   type: "password", placeholder: "sk_live_...", prefixes: ["sk_"] },
    ],
  },
];

export function getGatewayMeta(type: GatewayType): GatewayMeta {
  const meta = GATEWAY_META.find(g => g.type === type);
  if (!meta) throw new Error(`Passerelle inconnue : ${type}`);
  return meta;
}

export function isGatewayType(t: string): t is GatewayType {
  return GATEWAY_META.some(g => g.type === t);
}
