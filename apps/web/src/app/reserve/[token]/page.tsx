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

  const avatarColor = config.theme?.couleur_bouton ?? config.theme?.couleur_principale ?? "#2563EB";
  const logoUrl     = config.logo_url;
  const orgName     = config.nom ?? "Tobi Drive";
  const initial     = orgName.charAt(0).toUpperCase();

  const apiUrlEncoded = encodeURIComponent(apiUrl);
  const widgetSrc = isDev
    ? `http://localhost:5173/?token=${token}&api_url=${apiUrlEncoded}`
    : `/widget/index.html?token=${token}&api_url=${apiUrlEncoded}`;

  return (
    /*
     * Outer shell: exactly 100dvh, no page scroll.
     * Column flex: header (shrink-0) + iframe (flex-1).
     */
    <div
      style={{
        height: "100dvh",
        overflow: "hidden",
        background: "#0F172A",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      {/* ── Logo + Nom centré ── */}
      <div
        style={{
          flexShrink: 0,
          width: "100%",
          maxWidth: 1020,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          padding: "20px 16px 14px",
        }}
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={orgName}
            style={{ height: 44, width: "auto", objectFit: "contain" }}
          />
        ) : (
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              background: avatarColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontWeight: 700,
              fontSize: 17,
              flexShrink: 0,
            }}
          >
            {initial}
          </div>
        )}
        <span
          style={{
            color: "#fff",
            fontWeight: 700,
            fontSize: "clamp(16px, 2vw, 20px)",
            letterSpacing: "-0.02em",
          }}
        >
          {orgName}
        </span>
      </div>

      {/* ── Formulaire : flex-1 → remplit tout l'espace restant ── */}
      <div
        style={{
          flex: 1,
          minHeight: 0,           /* requis pour que flex-1 fonctionne dans un parent height fixe */
          width: "100%",
          maxWidth: 1020,
          padding: "0 clamp(0px, 2vw, 16px) clamp(8px, 2vw, 16px)",
          boxSizing: "border-box",
          display: "flex",
        }}
      >
        <iframe
          src={widgetSrc}
          style={{
            flex: 1,
            border: "none",
            borderRadius: "clamp(0px, 2vw, 16px)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
            width: "100%",
            display: "block",
          }}
          allow="geolocation"
          title={`Réservation — ${orgName}`}
        />
      </div>
    </div>
  );
}
