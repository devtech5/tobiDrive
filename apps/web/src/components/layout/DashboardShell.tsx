"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { StoreProvider, useStore } from "@/contexts/StoreContext";
import { MobileNavProvider } from "@/contexts/MobileNavContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { DashboardSidebar } from "./DashboardSidebar";
import { Loader2, ShieldAlert } from "lucide-react";

function Shell({ children }: { children: React.ReactNode }) {
  const { loading } = useStore();
  const router = useRouter();
  const { user, isLoaded: clerkLoaded } = useUser();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch("/api/me")
      .then(r => {
        if (r.status === 404) router.replace("/onboarding");
        else setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [router]);

  if (checking) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-blue-600" />
          <p className="text-sm text-muted-foreground">Chargement…</p>
        </div>
      </div>
    );
  }

  const twoFactorMissing = clerkLoaded && user?.twoFactorEnabled === false;

  return (
    <div className="flex h-full min-h-screen">
      <DashboardSidebar />
      <main className="flex-1 flex flex-col overflow-auto bg-muted/30 min-w-0 relative">
        {loading && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3">
              <Loader2 size={28} className="animate-spin text-blue-600" />
              <p className="text-sm text-muted-foreground">Chargement des données…</p>
            </div>
          </div>
        )}

        {twoFactorMissing && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/85 backdrop-blur-sm">
            <div className="mx-4 max-w-md w-full bg-white rounded-2xl shadow-2xl border border-orange-100 p-8 text-center">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-orange-50 mx-auto mb-5">
                <ShieldAlert size={32} className="text-orange-500" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                Sécurisez votre compte
              </h2>
              <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                La double authentification (2FA) est obligatoire pour accéder au dashboard.
                Elle protège votre compte et vos données contre tout accès non autorisé.
              </p>
              <Link
                href="/dashboard/kyc"
                className="inline-flex items-center justify-center w-full px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition-colors"
              >
                Activer la 2FA maintenant
              </Link>
            </div>
          </div>
        )}

        {children}
      </main>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <StoreProvider>
        <MobileNavProvider>
          <Shell>{children}</Shell>
        </MobileNavProvider>
      </StoreProvider>
    </LanguageProvider>
  );
}
