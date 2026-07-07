"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import {
  Globe2, Users, CheckCircle, Clock, Layers,
  ExternalLink, ChevronRight, AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useLang, type TKey } from "@/contexts/LanguageContext";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Operator {
  id: string;
  nom: string;
  email: string;
  plan: "STARTER" | "PRO" | "ENTERPRISE";
  statut: "ACTIVE" | "PENDING" | "SUSPENDED";
  mode: string[];
  slug: string;
  lat: number | null;
  lng: number | null;
  bookings_count: number;
}

interface MapData {
  operators: Operator[];
  heatmap: { lat: number; lng: number }[];
}

type ViewMode = "operators" | "heatmap";

// ─── Config ───────────────────────────────────────────────────────────────────

const PLAN_COLOR: Record<string, string> = {
  STARTER:    "#64748b",
  PRO:        "#2563eb",
  ENTERPRISE: "#7c3aed",
};

const PLAN_LABEL: Record<string, string> = {
  STARTER: "Starter", PRO: "Pro", ENTERPRISE: "Enterprise",
};

function getStatutConfig(t: (key: TKey) => string): Record<string, { label: string; className: string }> {
  return {
    ACTIVE:      { label: t("lbl_active"),          className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    PENDING:     { label: t("status_pending"),       className: "bg-amber-100 text-amber-700 border-amber-200" },
    SUSPENDED:   { label: t("adt_status_suspended"), className: "bg-red-100 text-red-700 border-red-200" },
  };
}

const MODE_LABEL: Record<string, string> = {
  VTC: "VTC", LOCATION: "Loc.", DELIVERY: "Livr.",
};

// ─── Map styles (dark clean) ──────────────────────────────────────────────────

const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#1e293b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1e293b" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f172a" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#334155" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1e293b" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.country", elementType: "geometry.stroke", stylers: [{ color: "#475569" }, { weight: 1 }] },
  { featureType: "administrative.province", stylers: [{ visibility: "off" }] },
];

// ─── Operator List Item ───────────────────────────────────────────────────────

function OperatorItem({
  op,
  selected,
  onSelect,
  t,
  statutConfig,
}: {
  op: Operator;
  selected: boolean;
  onSelect: (op: Operator) => void;
  t: (key: TKey) => string;
  statutConfig: Record<string, { label: string; className: string }>;
}) {
  const statut = statutConfig[op.statut];
  return (
    <button
      onClick={() => onSelect(op)}
      className={cn(
        "w-full text-left px-4 py-3 border-b border-white/5 hover:bg-white/5 transition-colors",
        selected && "bg-white/8"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-white truncate">{op.nom}</span>
            {op.lat === null && (
              <span className="text-[10px] text-white/30 italic">{t("adc_no_position")}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span
              className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold text-white"
              style={{ backgroundColor: PLAN_COLOR[op.plan] + "33", border: `1px solid ${PLAN_COLOR[op.plan]}66`, color: PLAN_COLOR[op.plan] }}
            >
              {PLAN_LABEL[op.plan]}
            </span>
            <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium", statut.className)}>
              {statut.label}
            </span>
            {op.mode.map((m) => (
              <span key={m} className="text-[10px] text-white/40">{MODE_LABEL[m] ?? m}</span>
            ))}
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-sm font-bold text-white">{op.bookings_count}</p>
          <p className="text-[10px] text-white/40">{t("adc_courses_suffix")}</p>
        </div>
      </div>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CarteMondialePage() {
  const { t } = useLang();
  const STATUT_CONFIG = getStatutConfig(t);
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const circlesRef = useRef<google.maps.Circle[]>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  const [data, setData] = useState<MapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("operators");
  const [selectedOp, setSelectedOp] = useState<Operator | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Load data
  useEffect(() => {
    fetch("/api/admin/map")
      .then((r) => {
        if (r.status === 403) throw new Error(t("adc_err_forbidden"));
        if (!r.ok) throw new Error(t("adc_err_load"));
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Init Google Maps
  useEffect(() => {
    if (!mapRef.current) return;
    const loader = new Loader({
      apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY!,
    });
    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current!, {
        center: { lat: 10, lng: 2 }, // Africa center
        zoom: 3,
        styles: MAP_STYLES,
        disableDefaultUI: true,
        zoomControl: true,
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
        fullscreenControl: false,
        streetViewControl: false,
        mapTypeControl: false,
      });
      googleMapRef.current = map;
      infoWindowRef.current = new google.maps.InfoWindow();
      setMapReady(true);
    });
  }, []);

  // Update markers when data or view mode changes
  const updateMap = useCallback(() => {
    const map = googleMapRef.current;
    if (!map || !data) return;

    // Clear existing markers and circles
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    circlesRef.current.forEach((c) => c.setMap(null));
    circlesRef.current = [];

    if (viewMode === "operators") {
      data.operators
        .filter((op) => op.lat !== null && op.lng !== null)
        .forEach((op) => {
          const marker = new google.maps.Marker({
            position: { lat: op.lat!, lng: op.lng! },
            map,
            title: op.nom,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: PLAN_COLOR[op.plan],
              fillOpacity: 0.9,
              strokeColor: "#ffffff",
              strokeWeight: 2,
              scale: Math.max(6, Math.min(14, 6 + op.bookings_count * 0.5)),
            },
          });

          marker.addListener("click", () => {
            const statut = STATUT_CONFIG[op.statut];
            infoWindowRef.current?.setContent(`
              <div style="font-family:Inter,sans-serif;min-width:200px;padding:4px 0">
                <div style="font-weight:700;font-size:14px;color:#0f172a;margin-bottom:4px">${op.nom}</div>
                <div style="font-size:12px;color:#64748b;margin-bottom:8px">${op.email}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
                  <span style="background:${PLAN_COLOR[op.plan]}22;color:${PLAN_COLOR[op.plan]};border:1px solid ${PLAN_COLOR[op.plan]}44;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600">${PLAN_LABEL[op.plan]}</span>
                  ${op.mode.map((m) => `<span style="background:#f1f5f9;color:#475569;padding:2px 6px;border-radius:4px;font-size:11px">${MODE_LABEL[m] ?? m}</span>`).join("")}
                </div>
                <div style="font-size:12px;color:#0f172a"><b>${op.bookings_count}</b> ${t("adc_total_courses_suffix")}</div>
                <a href="/admin/tenants?q=${encodeURIComponent(op.email)}" target="_blank"
                   style="display:inline-flex;align-items:center;gap:4px;margin-top:8px;font-size:11px;color:#2563eb;text-decoration:none;font-weight:500">
                  ${t("adc_view_profile")}
                </a>
              </div>
            `);
            infoWindowRef.current?.open(map, marker);
            setSelectedOp(op);
          });

          markersRef.current.push(marker);
        });
    } else {
      // Density mode — one semi-transparent circle per booking departure point
      data.heatmap
        .filter((p) => isFinite(p.lat) && isFinite(p.lng))
        .forEach((p) => {
          const circle = new google.maps.Circle({
            center: { lat: p.lat, lng: p.lng },
            radius: 8000,
            fillColor: "#ef4444",
            fillOpacity: 0.12,
            strokeColor: "#ef4444",
            strokeOpacity: 0.35,
            strokeWeight: 1,
            map,
          });
          circlesRef.current.push(circle);
        });
    }
  }, [data, viewMode, t]);

  useEffect(() => {
    if (mapReady) updateMap();
  }, [mapReady, updateMap]);

  // Center map on selected operator
  const handleSelectOp = useCallback((op: Operator) => {
    setSelectedOp(op);
    if (op.lat !== null && op.lng !== null && googleMapRef.current) {
      googleMapRef.current.panTo({ lat: op.lat, lng: op.lng });
      googleMapRef.current.setZoom(8);
      // Trigger corresponding marker click
    }
  }, []);

  // ── Stats ───────────────────────────────────────────────────────────────────
  const stats = data
    ? {
        total: data.operators.length,
        active: data.operators.filter((o) => o.statut === "ACTIVE").length,
        pending: data.operators.filter((o) => o.statut === "PENDING").length,
        onMap: data.operators.filter((o) => o.lat !== null).length,
        totalCourses: data.operators.reduce((s, o) => s + o.bookings_count, 0),
      }
    : null;

  return (
    <div className="flex h-screen overflow-hidden bg-[#0f172a]">

      {/* ── Left Panel ──────────────────────────────────────────────────────── */}
      <div className="w-72 flex-shrink-0 flex flex-col border-r border-white/8 overflow-hidden">

        {/* Header */}
        <div className="px-5 py-4 border-b border-white/8 flex-shrink-0">
          <div className="flex items-center gap-2 mb-3">
            <Globe2 size={16} className="text-red-400" />
            <h2 className="text-sm font-bold text-white">{t("adc_title")}</h2>
          </div>

          {/* View toggle */}
          <div className="flex rounded-lg overflow-hidden border border-white/10 bg-white/5">
            {(["operators", "heatmap"] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={cn(
                  "flex-1 text-[11px] font-medium py-1.5 transition-colors",
                  viewMode === mode
                    ? "bg-red-600 text-white"
                    : "text-white/50 hover:text-white hover:bg-white/8"
                )}
              >
                {mode === "operators" ? t("adc_operators_toggle") : "Heatmap"}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="px-4 py-3 border-b border-white/8 grid grid-cols-2 gap-2 flex-shrink-0">
            {[
              { label: t("adt_title"), value: stats.total, icon: Users, color: "text-blue-400" },
              { label: t("flt_active"), value: stats.active, icon: CheckCircle, color: "text-emerald-400" },
              { label: t("status_pending"), value: stats.pending, icon: Clock, color: "text-amber-400" },
              { label: t("adc_stat_courses"), value: stats.totalCourses, icon: Layers, color: "text-violet-400" },
            ].map((s) => (
              <div key={s.label} className="bg-white/5 rounded-lg p-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <s.icon size={11} className={s.color} />
                  <span className="text-[10px] text-white/40">{s.label}</span>
                </div>
                <p className="text-lg font-bold text-white leading-none">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Legend */}
        <div className="px-4 py-2 border-b border-white/8 flex items-center gap-3 flex-shrink-0">
          {Object.entries(PLAN_COLOR).map(([plan, color]) => (
            <div key={plan} className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
              <span className="text-[10px] text-white/50">{PLAN_LABEL[plan]}</span>
            </div>
          ))}
        </div>

        {/* Operator list */}
        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-10">
              <div className="w-5 h-5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {error && (
            <div className="flex flex-col items-center gap-2 py-10 px-4 text-center">
              <AlertCircle size={24} className="text-red-400" />
              <p className="text-xs text-white/50">{error}</p>
            </div>
          )}
          {data?.operators.map((op) => (
            <OperatorItem
              key={op.id}
              op={op}
              selected={selectedOp?.id === op.id}
              onSelect={handleSelectOp}
              t={t}
              statutConfig={STATUT_CONFIG}
            />
          ))}
        </div>

        {/* Info zone */}
        {data && (
          <div className="px-4 py-2 border-t border-white/8 flex-shrink-0">
            <p className="text-[10px] text-white/30 text-center">
              {stats!.onMap}/{stats!.total} {t("adc_positioned_suffix")}
            </p>
          </div>
        )}
      </div>

      {/* ── Map ─────────────────────────────────────────────────────────────── */}
      <div className="flex-1 relative">
        <div ref={mapRef} className="w-full h-full" />

        {/* Map loading overlay */}
        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a]">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-white/40">{t("adc_map_loading")}</p>
            </div>
          </div>
        )}

        {/* Density mode label */}
        {viewMode === "heatmap" && mapReady && (
          <div className="absolute top-4 left-4 bg-[#0f172a]/90 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/10">
            <p className="text-xs text-white/60">
              {t("adc_density_prefix")} <span className="text-white font-medium">{data?.heatmap.length ?? 0}</span> {t("adc_density_suffix")}
            </p>
          </div>
        )}

        {/* Selected operator card */}
        {selectedOp && viewMode === "operators" && (
          <div className="absolute bottom-6 left-4 right-4 max-w-xs bg-[#1e293b]/95 backdrop-blur-sm rounded-xl border border-white/10 shadow-2xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-white text-sm">{selectedOp.nom}</p>
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded font-semibold"
                    style={{ backgroundColor: PLAN_COLOR[selectedOp.plan] + "33", color: PLAN_COLOR[selectedOp.plan] }}
                  >
                    {PLAN_LABEL[selectedOp.plan]}
                  </span>
                </div>
                <p className="text-xs text-white/50 mt-0.5">{selectedOp.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium", STATUT_CONFIG[selectedOp.statut].className)}>
                    {STATUT_CONFIG[selectedOp.statut].label}
                  </span>
                  {selectedOp.mode.map((m) => (
                    <span key={m} className="text-[10px] text-white/40">{MODE_LABEL[m] ?? m}</span>
                  ))}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xl font-black text-white">{selectedOp.bookings_count}</p>
                <p className="text-[10px] text-white/40">{t("adc_courses_suffix")}</p>
              </div>
            </div>
            <a
              href={`/admin/tenants`}
              className="flex items-center gap-1.5 text-[11px] text-red-400 hover:text-red-300 mt-3 font-medium"
            >
              {t("adc_view_in_subscribers")} <ChevronRight size={12} />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
