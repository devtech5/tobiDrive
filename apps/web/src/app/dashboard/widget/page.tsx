"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy, ExternalLink, Check, Car, MapPin, Package, Lock, Monitor, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

type ModuleId = "vtc" | "location" | "delivery";

const MODULES: {
  id: ModuleId;
  label: string;
  mode: string;
  icon: React.ElementType;
  color: string;
  activeColor: string;
  previewPath: string;
  description: string;
}[] = [
  {
    id: "vtc",
    label: "VTC",
    mode: "VTC",
    icon: Car,
    color: "text-blue-500",
    activeColor: "bg-blue-600 text-white border-blue-600",
    previewPath: "",
    description: "Réservation de véhicules avec chauffeur",
  },
  {
    id: "location",
    label: "Location",
    mode: "LOCATION",
    icon: MapPin,
    color: "text-violet-500",
    activeColor: "bg-violet-600 text-white border-violet-600",
    previewPath: "?module=location",
    description: "Location de véhicules sans chauffeur",
  },
  {
    id: "delivery",
    label: "Livraison",
    mode: "DELIVERY",
    icon: Package,
    color: "text-emerald-500",
    activeColor: "bg-emerald-600 text-white border-emerald-600",
    previewPath: "?module=delivery",
    description: "Commande de livraison / coursier",
  },
];

export default function WidgetPage() {
  const { data } = useStore();
  const [activeModule, setActiveModule] = useState<ModuleId>("vtc");
  const [viewMode, setViewMode] = useState<"desktop" | "mobile">("desktop");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const token = data.tenant?.widget_token || "";
  const modes: string[] = data.tenant?.mode ?? ["VTC"];

  const current = MODULES.find(m => m.id === activeModule)!;
  const isLocked = !modes.includes(current.mode);

  const baseUrl  = typeof window !== "undefined" ? window.location.origin : "https://tobidrive.com";
  const localUrl = "http://localhost:5173";

  const widgetUrl    = `${baseUrl}/widget/${token}${current.previewPath}`;
  const localPreview = `${localUrl}${current.previewPath ? current.previewPath + "&" : "?"}token=${token}&api_url=${baseUrl}`;

  const iframeCode = `<iframe
  src="${widgetUrl}"
  width="500"
  height="820"
  frameborder="0"
  allow="geolocation"
  style="border-radius:16px; box-shadow:0 4px 24px rgba(0,0,0,0.1);"
></iframe>`;

  const scriptCode = `<div id="tobi-widget"></div>
<script
  src="${baseUrl}/embed.js"
  data-token="${token}"
  data-module="${activeModule}"
></script>`;

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Code copié dans le presse-papier");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("Impossible de copier — sélectionnez manuellement");
    }
  }

  return (
    <>
      <DashboardHeader title="Mon widget" subtitle="Intégrez le formulaire de réservation sur votre site" />
      <div className="flex-1 p-4 sm:p-6 space-y-6">

        {/* ── Sélecteur de module ── */}
        <div className="flex flex-col sm:flex-row gap-3">
          {MODULES.map(mod => {
            const locked  = !modes.includes(mod.mode);
            const active  = activeModule === mod.id;
            const Icon    = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => !locked && setActiveModule(mod.id)}
                className={cn(
                  "flex-1 flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 text-left transition-all",
                  active && !locked
                    ? mod.activeColor
                    : locked
                      ? "border-border bg-muted/30 opacity-50 cursor-not-allowed"
                      : "border-border hover:border-muted-foreground/30 bg-card"
                )}
              >
                <div className={cn(
                  "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                  active && !locked ? "bg-white/20" : "bg-muted"
                )}>
                  {locked
                    ? <Lock size={16} className="text-muted-foreground" />
                    : <Icon size={16} className={active ? "text-white" : mod.color} />
                  }
                </div>
                <div className="min-w-0">
                  <p className={cn("text-sm font-semibold", active && !locked ? "text-white" : "text-foreground")}>
                    {mod.label}
                  </p>
                  <p className={cn("text-xs truncate", active && !locked ? "text-white/70" : "text-muted-foreground")}>
                    {locked ? "Module non activé" : mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* ── Module verrouillé ── */}
        {isLocked && (
          <div className="flex flex-col items-center justify-center py-12 gap-3 rounded-xl border-2 border-dashed border-border bg-muted/20 text-center">
            <Lock size={28} className="text-muted-foreground/50" />
            <p className="text-sm font-medium text-muted-foreground">Module <strong>{current.label}</strong> non activé</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Activez ce module dans vos paramètres de compte pour accéder au widget correspondant.
            </p>
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/dashboard/parametres"}>
              Activer le module
            </Button>
          </div>
        )}

        {/* ── Aperçu ── */}
        {!isLocked && (
          <Card className="border-0 shadow-sm overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <CardTitle className="text-base font-semibold">
                    Aperçu — Widget {current.label}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">{current.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Toggle Desktop / Mobile */}
                  <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
                    <button
                      onClick={() => setViewMode("desktop")}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                        viewMode === "desktop"
                          ? "bg-white shadow-sm text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Monitor size={13} /> Desktop
                    </button>
                    <button
                      onClick={() => setViewMode("mobile")}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                        viewMode === "mobile"
                          ? "bg-white shadow-sm text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Smartphone size={13} /> Mobile
                    </button>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => window.open(localPreview, "_blank")}
                  >
                    <ExternalLink size={13} /> Plein écran
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 bg-gray-100 dark:bg-zinc-900">
              {viewMode === "desktop" ? (
                /* ── Vue Desktop ── */
                <div className="flex items-center justify-center py-8 px-6 overflow-x-auto">
                  <iframe
                    key={`desktop-${activeModule}`}
                    src={localPreview}
                    width="500"
                    height="820"
                    className="rounded-2xl shadow-xl border-0 flex-shrink-0"
                    title={`Aperçu widget ${current.label}`}
                  />
                </div>
              ) : (
                /* ── Vue Mobile — mockup téléphone ── */
                <div className="flex items-center justify-center py-10 px-6">
                  <div className="relative flex-shrink-0" style={{ width: 375 }}>
                    {/* Coque téléphone */}
                    <div className="absolute inset-0 rounded-[44px] border-[10px] border-slate-800 shadow-2xl pointer-events-none z-10" />
                    {/* Notch */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-slate-800 rounded-b-2xl z-20" />
                    {/* Boutons latéraux */}
                    <div className="absolute -left-3.5 top-20 w-1.5 h-8 bg-slate-700 rounded-l-sm" />
                    <div className="absolute -left-3.5 top-32 w-1.5 h-12 bg-slate-700 rounded-l-sm" />
                    <div className="absolute -right-3.5 top-28 w-1.5 h-14 bg-slate-700 rounded-r-sm" />
                    {/* Écran iframe */}
                    <div className="overflow-hidden rounded-[34px] bg-white" style={{ height: 760 }}>
                      <iframe
                        key={`mobile-${activeModule}`}
                        src={localPreview}
                        width="375"
                        height="760"
                        className="border-0"
                        title={`Aperçu mobile widget ${current.label}`}
                        style={{ display: "block" }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Codes d'intégration ── */}
        {!isLocked && (
          <>
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Intégration via iFrame</CardTitle>
                <p className="text-sm text-muted-foreground">Collez ce code dans le HTML de votre site web</p>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  <pre className="bg-[#0F172A] text-emerald-400 text-xs rounded-xl p-4 overflow-x-auto leading-relaxed font-mono">
                    {iframeCode}
                  </pre>
                  <Button
                    variant="outline"
                    size="sm"
                    className="absolute top-3 right-3 gap-1.5 bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs"
                    onClick={() => copy(iframeCode, "iframe")}
                  >
                    {copiedKey === "iframe" ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKey === "iframe" ? "Copié !" : "Copier"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Intégration via script JS</CardTitle>
                <p className="text-sm text-muted-foreground">Alternative légère sans iFrame</p>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  <pre className="bg-[#0F172A] text-emerald-400 text-xs rounded-xl p-4 overflow-x-auto leading-relaxed font-mono">
                    {scriptCode}
                  </pre>
                  <Button
                    variant="outline"
                    size="sm"
                    className="absolute top-3 right-3 gap-1.5 bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs"
                    onClick={() => copy(scriptCode, "script")}
                  >
                    {copiedKey === "script" ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKey === "script" ? "Copié !" : "Copier"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Token */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700 dark:bg-blue-950/30 dark:border-blue-900 dark:text-blue-300">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <strong>Token opérateur :</strong>{" "}
                  <code className="font-mono bg-blue-100 dark:bg-blue-900/40 px-2 py-0.5 rounded text-xs">{token}</code>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-blue-300 text-blue-700 hover:bg-blue-100 gap-1.5 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900/30"
                  onClick={() => copy(token, "token")}
                >
                  {copiedKey === "token" ? <Check size={11} /> : <Copy size={11} />}
                  {copiedKey === "token" ? "Copié !" : "Copier le token"}
                </Button>
              </div>
              <p className="text-xs mt-2 text-blue-600 dark:text-blue-400">
                Ce token est unique à votre compte. Ne le partagez pas. Il identifie votre widget et charge votre configuration.
              </p>
            </div>
          </>
        )}

      </div>
    </>
  );
}
