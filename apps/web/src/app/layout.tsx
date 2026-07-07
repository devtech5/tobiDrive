import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { frFR } from "@clerk/localizations";
import { Toaster } from "@/components/ui/sonner";
import { PwaRegister } from "@/components/PwaRegister";
import { LanguageProvider } from "@/contexts/LanguageContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tobi Drive — Gérez votre flotte",
  description: "Gérez votre flotte, publiez vos services, partout dans le monde.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tobi Drive",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      localization={frFR}
      appearance={{
        elements: {
          // Masquer l'entrée "Clés API" dans le profil utilisateur Clerk
          navbarButton__apiKeys: { display: "none" },
          profilePage__apiKeys: { display: "none" },
        },
      }}
    >
      <html lang="fr">
        <head>
          <link rel="manifest" href="/manifest.webmanifest" />
          <link rel="apple-touch-icon" href="/icon-192.png" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        </head>
        <body className="bg-background text-foreground antialiased" suppressHydrationWarning>
          <LanguageProvider>
            {children}
          </LanguageProvider>
          <Toaster position="top-right" richColors />
          <PwaRegister />
        </body>
      </html>
    </ClerkProvider>
  );
}
