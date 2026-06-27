"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StoreProvider, useStore } from "@/contexts/StoreContext";
import { MobileNavProvider } from "@/contexts/MobileNavContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { DashboardSidebar } from "./DashboardSidebar";
import { Loader2 } from "lucide-react";

function Shell({ children }: { children: React.ReactNode }) {
  const { loading } = useStore();
  const router = useRouter();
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

  return (
    <div className="flex min-h-screen">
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
