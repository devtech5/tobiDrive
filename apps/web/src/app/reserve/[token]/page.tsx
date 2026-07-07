import { headers } from "next/headers";
import type { Metadata } from "next";
import { APP_DOMAIN } from "@/lib/constants";

interface TenantConfig {
  nom?: string;
  logo_url?: string;
  titre?: string;
  theme?: { couleur_principale?: string; couleur_bouton?: string };
}

async function fetchConfig(apiUrl: string, token: string): Promise<TenantConfig> {
  try {
    const res = await fetch(`${apiUrl}/api/widget/${token}`, { cache: "no-store" });
    if (res.ok) return res.json();
  } catch {}
  return {};
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const h = await headers();
  const host = h.get("host") ?? APP_DOMAIN;
  const proto = process.env.NODE_ENV === "development" ? "http" : "https";
  const config = await fetchConfig(`${proto}://${host}`, token);
  const nom = config.nom ?? "Tobi Drive";
  return {
    title: `Réservation — ${nom}`,
    description: config.titre ?? `Réservez en ligne avec ${nom}`,
  };
}

export default async function ReservePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const h = await headers();
  const host = h.get("host") ?? APP_DOMAIN;
  const isDev = process.env.NODE_ENV === "development";
  const proto = isDev ? "http" : "https";
  const apiUrl = `${proto}://${host}`;

  const config = await fetchConfig(apiUrl, token);
  const orgName = config.nom ?? "Tobi Drive";

  const apiUrlEncoded = encodeURIComponent(apiUrl);
  const widgetSrc = isDev
    ? `http://localhost:5173/?token=${token}&api_url=${apiUrlEncoded}`
    : `/widget/index.html?token=${token}&api_url=${apiUrlEncoded}`;

  return (
    // Plein écran, plein large : aucun habillage, l'iframe occupe tout l'espace disponible
    // sur n'importe quelle taille d'écran (l'opérateur l'intègre déjà dans son propre site).
    <div style={{ height: "100dvh", width: "100%", overflow: "hidden", background: "#0F172A" }}>
      <iframe
        src={widgetSrc}
        style={{ width: "100%", height: "100%", border: "none", display: "block" }}
        allow="geolocation"
        title={`Réservation — ${orgName}`}
      />
    </div>
  );
}
