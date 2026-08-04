export type GatewayType = "STRIPE" | "PAYSTACK" | "AFRIBAPAY" | "PAYTECH";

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
  {
    type: "AFRIBAPAY",
    label: "Afribapay",
    initials: "AP",
    color: "bg-red-500",
    description: "Agrégateur de paiement panafricain — Mobile Money multi-opérateurs (CI, SN, CM, etc.).",
    defaultTitre: "AfribaPAY (Mobile Money)",
    fields: [
      { key: "api_username", label: "API Username", type: "text",     placeholder: "pk_live_..." },
      { key: "api_password", label: "API Password",  type: "password" },
      { key: "merchant_key",  label: "Merchant Key",  type: "text",   placeholder: "mk_live_...", prefixes: ["mk_"] },
    ],
  },
  {
    type: "PAYTECH",
    label: "PayTech",
    initials: "PT",
    color: "bg-blue-900",
    description: "Solution de paiement sénégalaise — Mobile Money (Orange, Wave, Free).",
    defaultTitre: "PayTech",
    fields: [
      { key: "api_key",    label: "Clé API",    type: "text" },
      { key: "api_secret", label: "Secret API", type: "password" },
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
