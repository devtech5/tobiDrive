import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control",     value: "on" },
  { key: "X-Content-Type-Options",     value: "nosniff" },
  { key: "X-Frame-Options",            value: "SAMEORIGIN" },
  { key: "Referrer-Policy",            value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy",         value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

// Mêmes headers de sécurité, mais sans X-Frame-Options : cette page est justement
// conçue pour être embarquée en iframe sur le site externe de l'opérateur.
// Content-Security-Policy frame-ancestors * remplace explicitement la restriction.
const embeddableHeaders = [
  ...securityHeaders.filter((h) => h.key !== "X-Frame-Options"),
  { key: "Content-Security-Policy", value: "frame-ancestors *;" },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["twilio"],
  typescript: { ignoreBuildErrors: true },
  async headers() {
    return [
      {
        source: "/((?!reserve).*)",
        headers: securityHeaders,
      },
      {
        source: "/reserve/:path*",
        headers: embeddableHeaders,
      },
    ];
  },
};

export default nextConfig;
