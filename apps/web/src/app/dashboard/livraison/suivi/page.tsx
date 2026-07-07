"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Navigation, Phone, Radio } from "lucide-react";
import { cn } from "@/lib/utils";

interface DriverLocation {
  driver_id: string;
  tenant_id: string;
  lat: number;
  lng: number;
  statut: string;
  updated_at: string;
}

interface Livreur {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function timeSince(iso: string, t: (key: TKey, params?: Record<string, string | number>) => string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return t("liv_suivi_time_ago_s", { n: diff });
  if (diff < 3600) return t("liv_suivi_time_ago_min", { n: Math.floor(diff / 60) });
  return t("liv_suivi_time_ago_h", { n: Math.floor(diff / 3600) });
}

export default function SuiviGPSPage() {
  const { t } = useLang();
  const [locations, setLocations] = useState<DriverLocation[]>([]);
  const [drivers, setDrivers] = useState<Map<string, Livreur>>(new Map());
  const [connected, setConnected] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    fetch("/api/drivers?type=LIVREUR")
      .then(r => r.ok ? r.json() : [])
      .then((list: Livreur[]) => {
        const map = new Map<string, Livreur>();
        list.forEach(d => map.set(d.id, d));
        setDrivers(map);
      });
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("driver-locations")
      .on(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        "postgres_changes" as any,
        { event: "*", schema: "public", table: "driver_locations" },
        (payload: { new: DriverLocation }) => {
          const loc = payload.new;
          setLocations(prev => {
            const idx = prev.findIndex(l => l.driver_id === loc.driver_id);
            if (idx >= 0) {
              const updated = [...prev];
              updated[idx] = loc;
              return updated;
            }
            return [...prev, loc];
          });
        }
      )
      .subscribe((status: string) => {
        setConnected(status === "SUBSCRIBED");
      });

    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, []);

  const activeLocations = locations.filter(l => {
    const age = Date.now() - new Date(l.updated_at).getTime();
    return age < 30 * 60 * 1000;
  });

  const selectedLoc = selected ? locations.find(l => l.driver_id === selected) : null;

  return (
    <>
      <DashboardHeader
        title={t("liv_suivi_title")}
        subtitle={t("liv_suivi_subtitle")}
      />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={cn(
              "w-2 h-2 rounded-full",
              connected ? "bg-emerald-500 animate-pulse" : "bg-amber-400"
            )} />
            <span className="text-sm text-muted-foreground">
              {connected ? t("liv_suivi_connected") : t("liv_suivi_connecting")}
            </span>
          </div>
          <Badge variant="outline" className="gap-1.5">
            <Radio size={11} />
            {activeLocations.length} {t("liv_suivi_active_count")}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Map area */}
          <div className="lg:col-span-2">
            <Card className="overflow-hidden">
              <div className="relative bg-slate-100 dark:bg-slate-800" style={{ height: 480 }}>
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage: `
                      linear-gradient(rgba(148,163,184,0.3) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(148,163,184,0.3) 1px, transparent 1px)
                    `,
                    backgroundSize: "40px 40px",
                  }}
                />

                {activeLocations.length === 0 ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <MapPin size={40} className="text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">{t("liv_suivi_empty_map")}</p>
                    <p className="text-xs text-muted-foreground/60">
                      {t("liv_suivi_empty_map_sub")}
                    </p>
                  </div>
                ) : (
                  activeLocations.map((loc, i) => {
                    const driver = drivers.get(loc.driver_id);
                    const initials = driver
                      ? `${driver.prenom[0]}${driver.nom[0]}`.toUpperCase()
                      : "?";
                    const isSelected = selected === loc.driver_id;
                    const left = 15 + (i * 18) % 70;
                    const top = 20 + (i * 23) % 60;

                    return (
                      <button
                        key={loc.driver_id}
                        onClick={() => setSelected(isSelected ? null : loc.driver_id)}
                        className="absolute transform -translate-x-1/2 -translate-y-1/2 z-10"
                        style={{ left: `${left}%`, top: `${top}%` }}
                      >
                        <div className={cn("relative group", isSelected && "scale-125")}>
                          <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-lg border-2 border-white transition-transform bg-emerald-500",
                            isSelected && "ring-2 ring-emerald-400 ring-offset-1"
                          )}>
                            {initials}
                          </div>
                          <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-30 animate-ping" />
                          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                            {driver ? `${driver.prenom} ${driver.nom}` : loc.driver_id.slice(0, 8)}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}

                <div className="absolute bottom-2 right-2">
                  <span className="text-[10px] text-muted-foreground bg-white/80 dark:bg-slate-900/80 px-2 py-1 rounded">
                    {t("liv_suivi_map_notice")}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Driver list */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
              {t("liv_suivi_active_drivers")}
            </p>

            {activeLocations.length === 0 ? (
              <Card>
                <CardContent className="p-4 text-center text-sm text-muted-foreground">
                  {t("liv_suivi_no_position")}
                </CardContent>
              </Card>
            ) : (
              activeLocations.map(loc => {
                const driver = drivers.get(loc.driver_id);
                const isSelected = selected === loc.driver_id;
                return (
                  <Card
                    key={loc.driver_id}
                    className={cn(
                      "cursor-pointer transition-all",
                      isSelected && "border-emerald-500 shadow-sm"
                    )}
                    onClick={() => setSelected(isSelected ? null : loc.driver_id)}
                  >
                    <CardContent className="p-3 flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                        {driver ? `${driver.prenom[0]}${driver.nom[0]}`.toUpperCase() : "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {driver ? `${driver.prenom} ${driver.nom}` : loc.driver_id.slice(0, 8)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {timeSince(loc.updated_at, t)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1" />
                        {driver?.telephone && (
                          <a
                            href={`tel:${driver.telephone}`}
                            onClick={e => e.stopPropagation()}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <Phone size={13} />
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}

            {selectedLoc && (
              <Card className="border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20">
                <CardContent className="p-3 space-y-2">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                    {t("liv_suivi_selected_position")}
                  </p>
                  <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                    <span>{t("liv_suivi_latitude")}</span>
                    <span className="font-mono">{selectedLoc.lat.toFixed(6)}</span>
                    <span>{t("liv_suivi_longitude")}</span>
                    <span className="font-mono">{selectedLoc.lng.toFixed(6)}</span>
                    <span>{t("liv_suivi_status")}</span>
                    <span>{selectedLoc.statut}</span>
                    <span>{t("liv_suivi_updated")}</span>
                    <span>{timeSince(selectedLoc.updated_at, t)}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-7 text-xs gap-1"
                    onClick={() => {
                      const url = `https://www.google.com/maps?q=${selectedLoc.lat},${selectedLoc.lng}`;
                      window.open(url, "_blank");
                    }}
                  >
                    <Navigation size={11} />
                    {t("liv_suivi_open_maps")}
                  </Button>
                </CardContent>
              </Card>
            )}

            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground px-1">
                {t("liv_suivi_footer_note")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
