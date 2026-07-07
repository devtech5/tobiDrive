"use client";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useLang, type Lang, type TKey } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Package, Loader2, CalendarDays, MapPin, Phone, User,
  Truck, Clock, CheckCircle2, XCircle, AlertCircle,
  ArrowRight, Weight, Box, Zap, RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type DeliveryStatus =
  | "PENDING" | "ASSIGNED" | "COLLECTING" | "COLLECTED"
  | "IN_TRANSIT" | "DELIVERED" | "FAILED" | "RETURNED";

type DeliveryType  = "STANDARD" | "EXPRESS";
type PackageSize   = "SMALL" | "MEDIUM" | "LARGE" | "OVERSIZED";
type DeliveryStopStatus = "PENDING" | "IN_TRANSIT" | "DELIVERED" | "FAILED";

type DeliveryStop = {
  id: string;
  ordre: number;
  dest_prenom: string;
  dest_nom: string;
  dest_telephone: string;
  dest_adresse: string;
  dest_instructions: string | null;
  statut: DeliveryStopStatus;
};

function getStopStatutLabels(t: (key: TKey) => string): Record<DeliveryStopStatus, string> {
  return {
    PENDING: t("liv_status_pending"),
    IN_TRANSIT: t("liv_status_in_transit"),
    DELIVERED: t("liv_status_delivered"),
    FAILED: t("liv_status_failed"),
  };
}

type DeliveryOrder = {
  id: string;
  vehicle_id: string;
  driver_id: string | null;
  // Commanditaire
  cmd_prenom: string;
  cmd_nom: string;
  cmd_telephone: string;
  cmd_email: string;
  // Expéditeur
  exp_prenom: string;
  exp_nom: string;
  exp_telephone: string;
  exp_adresse: string;
  exp_instructions: string | null;
  // Destinataire
  dest_prenom: string;
  dest_nom: string;
  dest_telephone: string;
  dest_adresse: string;
  dest_instructions: string | null;
  // Colis
  description: string;
  poids_kg: number | null;
  taille: PackageSize | null;
  fragile: boolean;
  valeur_declaree: number | null;
  photos_colis: string[];
  // Livraison
  date_collecte: string;
  type_livraison: DeliveryType;
  // Tarif
  tarif_total: number;
  devise: string;
  // Statut
  statut: DeliveryStatus;
  nb_tentatives: number;
  created_at: string;
  // Relations
  vehicle: { id: string; nom: string; type: string } | null;
  driver:  { id: string; prenom: string; nom: string } | null;
};

type Livreur = {
  id: string;
  prenom: string;
  nom: string;
  statut: string;
  vehicle_types: string[];
};

// ─── Config ───────────────────────────────────────────────────────────────────

function getStatusConfig(t: (key: TKey) => string): Record<DeliveryStatus, { label: string; class: string; dot: string }> {
  return {
    PENDING:    { label: t("liv_status_pending"),    class: "border-amber-300 text-amber-700 bg-amber-50",          dot: "bg-amber-400" },
    ASSIGNED:   { label: t("liv_status_assigned"),   class: "border-blue-300 text-blue-700 bg-blue-50",             dot: "bg-blue-400" },
    COLLECTING: { label: t("liv_status_collecting"), class: "border-violet-300 text-violet-700 bg-violet-50",       dot: "bg-violet-400" },
    COLLECTED:  { label: t("liv_status_collected"),  class: "border-orange-300 text-orange-700 bg-orange-50",       dot: "bg-orange-400" },
    IN_TRANSIT: { label: t("liv_status_in_transit"), class: "border-indigo-300 text-indigo-700 bg-indigo-50",       dot: "bg-indigo-400" },
    DELIVERED:  { label: t("liv_status_delivered"),  class: "border-emerald-300 text-emerald-700 bg-emerald-50",    dot: "bg-emerald-400" },
    FAILED:     { label: t("liv_status_failed"),     class: "border-red-300 text-red-700 bg-red-50",                dot: "bg-red-400" },
    RETURNED:   { label: t("liv_status_returned"),   class: "border-gray-300 text-gray-600 bg-gray-50",             dot: "bg-gray-400" },
  };
}

const STATUS_ORDER: DeliveryStatus[] = [
  "PENDING", "ASSIGNED", "COLLECTING", "COLLECTED", "IN_TRANSIT", "DELIVERED", "FAILED", "RETURNED",
];

type StatusTransition = { label: string; next: DeliveryStatus; class: string };

function getStatusTransitions(t: (key: TKey) => string): Record<DeliveryStatus, StatusTransition[]> {
  return {
    PENDING:    [{ label: t("liv_action_start_collect"), next: "COLLECTING", class: "bg-violet-600 hover:bg-violet-700 text-white" }],
    ASSIGNED:   [{ label: t("liv_action_start_collect"), next: "COLLECTING", class: "bg-violet-600 hover:bg-violet-700 text-white" }],
    COLLECTING: [{ label: t("liv_action_collected"),     next: "COLLECTED",  class: "bg-orange-500 hover:bg-orange-600 text-white" }],
    COLLECTED:  [{ label: t("liv_action_in_transit"),    next: "IN_TRANSIT", class: "bg-indigo-600 hover:bg-indigo-700 text-white" }],
    IN_TRANSIT: [
      { label: t("liv_action_delivered"),     next: "DELIVERED", class: "bg-emerald-600 hover:bg-emerald-700 text-white" },
      { label: t("liv_action_report_failed"), next: "FAILED",    class: "bg-red-500 hover:bg-red-600 text-white" },
    ],
    FAILED:   [
      { label: t("liv_action_retry"),  next: "ASSIGNED",  class: "bg-blue-600 hover:bg-blue-700 text-white" },
      { label: t("liv_action_return"), next: "RETURNED",  class: "bg-gray-500 hover:bg-gray-600 text-white" },
    ],
    DELIVERED: [],
    RETURNED:  [],
  };
}

function getPackageSizeLabels(t: (key: TKey) => string): Record<PackageSize, string> {
  return {
    SMALL:     t("liv_size_small"),
    MEDIUM:    t("liv_size_medium"),
    LARGE:     t("liv_size_large"),
    OVERSIZED: t("liv_size_oversized"),
  };
}

function getStatusFilterOptions(t: (key: TKey) => string) {
  return [
    { value: "all",        label: t("flt_all") },
    { value: "PENDING",    label: t("liv_status_pending") },
    { value: "ASSIGNED",   label: t("liv_cmd_filter_assigned") },
    { value: "COLLECTING", label: t("liv_cmd_filter_collecting") },
    { value: "COLLECTED",  label: t("liv_cmd_filter_collected") },
    { value: "IN_TRANSIT", label: t("liv_cmd_filter_in_transit") },
    { value: "DELIVERED",  label: t("liv_cmd_filter_delivered") },
    { value: "FAILED",     label: t("liv_status_failed") },
    { value: "RETURNED",   label: t("liv_cmd_filter_returned") },
  ] as const;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

function truncateAddress(addr: string, max = 30): string {
  if (addr.length <= max) return addr;
  return addr.slice(0, max) + "…";
}

function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function isThisMonth(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CommandesLivraisonPage() {
  const { t, lang } = useLang();
  const locale = LOCALE_BY_LANG[lang];
  const STATUS_CONFIG = getStatusConfig(t);
  const STATUS_TRANSITIONS = getStatusTransitions(t);
  const PACKAGE_SIZE_LABELS = getPackageSizeLabels(t);
  const STATUS_FILTER_OPTIONS = getStatusFilterOptions(t);
  const STOP_STATUT_LABELS = getStopStatutLabels(t);
  const [commandes, setCommandes]     = useState<DeliveryOrder[]>([]);
  const [livreurs, setLivreurs]       = useState<Livreur[]>([]);
  const [loading, setLoading]         = useState(true);
  const [filterStatut, setFilterStatut] = useState<string>("all");
  const [filterDriverId, setFilterDriverId] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo]     = useState("");
  const [detailId, setDetailId]       = useState<string | null>(null);
  const [assignId, setAssignId]       = useState<string | null>(null);
  const [assignDriverId, setAssignDriverId] = useState<string>("");
  const [saving, setSaving]           = useState(false);

  // ── Arrêts additionnels (multi-stops) ──
  const [stops, setStops] = useState<DeliveryStop[]>([]);
  const [showAddStop, setShowAddStop] = useState(false);
  const [newStop, setNewStop] = useState({ dest_prenom: "", dest_nom: "", dest_telephone: "", dest_adresse: "", dest_instructions: "" });
  const [savingStop, setSavingStop] = useState(false);

  async function loadStops(orderId: string) {
    try {
      const res = await fetch(`/api/livraisons/${orderId}/stops`);
      if (res.ok) setStops(await res.json());
    } catch { /* non-bloquant */ }
  }

  async function addStop(orderId: string) {
    if (!newStop.dest_prenom.trim() || !newStop.dest_nom.trim() || !newStop.dest_telephone.trim() || !newStop.dest_adresse.trim()) {
      toast.error(t("liv_cmd_err_stop_required")); return;
    }
    setSavingStop(true);
    try {
      const res = await fetch(`/api/livraisons/${orderId}/stops`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStop),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setStops(prev => [...prev, created]);
      setNewStop({ dest_prenom: "", dest_nom: "", dest_telephone: "", dest_adresse: "", dest_instructions: "" });
      setShowAddStop(false);
      toast.success(t("liv_cmd_toast_stop_added"));
    } catch {
      toast.error(t("liv_cmd_err_stop_add"));
    } finally {
      setSavingStop(false);
    }
  }

  async function updateStopStatut(orderId: string, stopId: string, statut: DeliveryStopStatus) {
    try {
      const res = await fetch(`/api/livraisons/${orderId}/stops/${stopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setStops(prev => prev.map(s => s.id === stopId ? updated : s));
    } catch {
      toast.error(t("liv_cmd_err_stop_update"));
    }
  }

  async function removeStop(orderId: string, stopId: string) {
    try {
      const res = await fetch(`/api/livraisons/${orderId}/stops/${stopId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setStops(prev => prev.filter(s => s.id !== stopId));
      toast.success(t("liv_cmd_toast_stop_removed"));
    } catch {
      toast.error(t("liv_cmd_err_stop_remove"));
    }
  }

  async function load() {
    setLoading(true);
    try {
      const [rCmd, rLiv] = await Promise.all([
        fetch("/api/livraisons"),
        fetch("/api/drivers?type=LIVREUR"),
      ]);
      if (rCmd.ok)  setCommandes(await rCmd.json());
      if (rLiv.ok)  setLivreurs(await rLiv.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // ── Stats ──

  const stats = useMemo(() => {
    const total_mois   = commandes.filter(c => isThisMonth(c.created_at)).length;
    const en_cours     = commandes.filter(c => c.statut === "COLLECTING" || c.statut === "IN_TRANSIT").length;
    const livrees      = commandes.filter(c => c.statut === "DELIVERED").length;
    const echecs       = commandes.filter(c => c.statut === "FAILED" || c.statut === "RETURNED").length;
    const taux_succes  = (livrees + echecs) > 0
      ? Math.round((livrees / (livrees + echecs)) * 100)
      : null;
    return { total_mois, en_cours, livrees, taux_succes };
  }, [commandes]);

  // ── Filtered list ──

  const filtered = useMemo(() => {
    let list = commandes;
    if (filterStatut !== "all") list = list.filter(c => c.statut === filterStatut);
    if (filterDriverId !== "all") {
      list = filterDriverId === "none"
        ? list.filter(c => !c.driver_id)
        : list.filter(c => c.driver_id === filterDriverId);
    }
    if (filterDateFrom) {
      const from = new Date(filterDateFrom);
      list = list.filter(c => new Date(c.date_collecte) >= from);
    }
    if (filterDateTo) {
      const to = new Date(filterDateTo + "T23:59:59");
      list = list.filter(c => new Date(c.date_collecte) <= to);
    }
    return list;
  }, [commandes, filterStatut, filterDriverId, filterDateFrom, filterDateTo]);

  const activeCommande = detailId ? commandes.find(c => c.id === detailId) ?? null : null;
  const assignTarget   = assignId  ? commandes.find(c => c.id === assignId)  ?? null : null;

  useEffect(() => {
    if (detailId) {
      loadStops(detailId);
      setShowAddStop(false);
    } else {
      setStops([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailId]);

  const disponibles = livreurs.filter(l => l.statut === "DISPONIBLE");

  // ── Actions ──

  async function handleStatusChange(id: string, statut: DeliveryStatus) {
    setSaving(true);
    try {
      const r = await fetch(`/api/livraisons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut }),
      });
      if (!r.ok) { toast.error(t("liv_cmd_err_update")); return; }
      const updated: DeliveryOrder = await r.json();
      setCommandes(prev => prev.map(c => c.id === id ? updated : c));
      toast.success(t("liv_cmd_toast_status_updated", { status: STATUS_CONFIG[statut].label }));
      if (detailId === id) {
        // keep detail open but with updated data
      }
    } catch {
      toast.error(t("liv_cmd_err_network"));
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign() {
    if (!assignId || !assignDriverId) return;
    setSaving(true);
    try {
      const r = await fetch(`/api/livraisons/${assignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driver_id: assignDriverId, statut: "ASSIGNED" }),
      });
      if (!r.ok) { toast.error(t("liv_cmd_err_assign")); return; }
      const updated: DeliveryOrder = await r.json();
      setCommandes(prev => prev.map(c => c.id === assignId ? updated : c));
      toast.success(t("liv_cmd_toast_driver_assigned"));
      setAssignId(null);
      setAssignDriverId("");
    } catch {
      toast.error(t("liv_cmd_err_network"));
    } finally {
      setSaving(false);
    }
  }

  const hasFilters = filterStatut !== "all" || filterDriverId !== "all" || !!filterDateFrom || !!filterDateTo;

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <DashboardHeader
        title={t("liv_cmd_title")}
        subtitle={t("liv_cmd_subtitle")}
      />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground">{t("liv_cmd_stat_month")}</p>
                <Package size={14} className="text-blue-500" />
              </div>
              <p className="text-2xl font-bold">{stats.total_mois}</p>
              <p className="text-xs text-muted-foreground">{t("liv_cmd_count_order")}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground">{t("liv_cmd_stat_ongoing")}</p>
                <Truck size={14} className="text-indigo-500" />
              </div>
              <p className="text-2xl font-bold">{stats.en_cours}</p>
              <p className="text-xs text-muted-foreground">{t("liv_cmd_ongoing_sub")}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground">{t("liv_cmd_stat_delivered")}</p>
                <CheckCircle2 size={14} className="text-emerald-500" />
              </div>
              <p className="text-2xl font-bold">{stats.livrees}</p>
              <p className="text-xs text-muted-foreground">{t("liv_cmd_delivered_sub")}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground">{t("liv_cmd_stat_success_rate")}</p>
                <AlertCircle size={14} className="text-amber-500" />
              </div>
              <p className="text-2xl font-bold">
                {stats.taux_succes !== null ? `${stats.taux_succes}%` : "—"}
              </p>
              <p className="text-xs text-muted-foreground">{t("liv_cmd_success_rate_sub")}</p>
            </CardContent>
          </Card>
        </div>

        {/* ── Status filter tabs ── */}
        <div className="overflow-x-auto -mx-1 px-1">
          <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-1 py-1 min-w-max">
            {STATUS_FILTER_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setFilterStatut(value)}
                className={cn(
                  "px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                  filterStatut === value
                    ? "bg-blue-600 text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
                <span className="ml-1 opacity-70">
                  {value === "all"
                    ? commandes.length
                    : commandes.filter(c => c.statut === value).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Secondary filters ── */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Livreur filter */}
          <Select value={filterDriverId} onValueChange={(v) => setFilterDriverId(v ?? "all")}>
            <SelectTrigger className="h-8 text-xs w-48">
              <span className="text-xs">
                {filterDriverId === "all"
                  ? t("liv_cmd_all_drivers")
                  : filterDriverId === "none"
                    ? t("liv_cmd_unassigned")
                    : (() => { const l = livreurs.find(x => x.id === filterDriverId); return l ? `${l.prenom} ${l.nom}` : t("liv_cmd_default_driver_label"); })()}
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("liv_cmd_all_drivers")}</SelectItem>
              <SelectItem value="none">{t("liv_cmd_unassigned")}</SelectItem>
              {livreurs.map(l => (
                <SelectItem key={l.id} value={l.id}>{l.prenom} {l.nom}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Date filters */}
          <div className="flex items-center gap-1.5">
            <CalendarDays size={13} className="text-muted-foreground" />
            <Input
              type="date" className="h-8 w-36 text-xs"
              value={filterDateFrom}
              onChange={e => setFilterDateFrom(e.target.value)}
            />
            <span className="text-xs text-muted-foreground">→</span>
            <Input
              type="date" className="h-8 w-36 text-xs"
              value={filterDateTo}
              onChange={e => setFilterDateTo(e.target.value)}
            />
          </div>

          {hasFilters && (
            <Button
              variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground"
              onClick={() => { setFilterStatut("all"); setFilterDriverId("all"); setFilterDateFrom(""); setFilterDateTo(""); }}
            >
              {t("liv_cmd_clear_filters")}
            </Button>
          )}
          {hasFilters && (
            <span className="text-xs text-blue-600 font-medium">
              {filtered.length} {t("liv_cmd_results_count")}
            </span>
          )}
        </div>

        {/* ── Table ── */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> {t("rec_loading")}
          </div>
        ) : (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      {[t("liv_cmd_th_ref"), t("liv_cmd_th_route"), t("liv_cmd_th_driver"), t("liv_cmd_th_type"), t("liv_cmd_th_status"), t("liv_cmd_th_fare"), t("liv_cmd_th_pickup"), ""].map(h => (
                        <th
                          key={h}
                          className="text-left text-xs font-medium text-muted-foreground px-4 py-3 first:pl-6 last:pr-4 whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center">
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Package size={24} className="opacity-30" />
                            <p className="text-sm">{t("liv_cmd_empty")}</p>
                          </div>
                        </td>
                      </tr>
                    )}
                    {filtered.map(c => {
                      const cfg = STATUS_CONFIG[c.statut];
                      return (
                        <tr
                          key={c.id}
                          className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => setDetailId(c.id)}
                        >
                          {/* Réf */}
                          <td className="pl-6 pr-4 py-3.5">
                            <p className="text-xs font-mono text-muted-foreground whitespace-nowrap">
                              {c.id.slice(0, 8)}…
                            </p>
                          </td>

                          {/* Trajet */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5 text-xs max-w-[200px]">
                              <span className="truncate text-muted-foreground">{truncateAddress(c.exp_adresse, 22)}</span>
                              <ArrowRight size={10} className="flex-shrink-0 text-muted-foreground/50" />
                              <span className="truncate font-medium">{truncateAddress(c.dest_adresse, 22)}</span>
                            </div>
                          </td>

                          {/* Livreur */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {c.driver ? (
                              <span className="text-sm">{c.driver.prenom} {c.driver.nom}</span>
                            ) : (
                              <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                                {t("liv_cmd_unassigned_badge")}
                              </span>
                            )}
                          </td>

                          {/* Type */}
                          <td className="px-4 py-3.5">
                            <Badge
                              className={cn(
                                "text-xs border whitespace-nowrap",
                                c.type_livraison === "EXPRESS"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-gray-50 text-gray-600 border-gray-200"
                              )}
                            >
                              {c.type_livraison === "EXPRESS" && <Zap size={9} className="mr-1" />}
                              {c.type_livraison === "EXPRESS" ? t("liv_cmd_type_express") : t("liv_cmd_type_standard")}
                            </Badge>
                          </td>

                          {/* Statut */}
                          <td className="px-4 py-3.5">
                            <Badge className={cn("text-xs border whitespace-nowrap", cfg.class)}>
                              <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5 inline-block", cfg.dot)} />
                              {cfg.label}
                            </Badge>
                          </td>

                          {/* Tarif */}
                          <td className="px-4 py-3.5 text-sm font-semibold whitespace-nowrap">
                            {c.tarif_total.toLocaleString()} {c.devise}
                          </td>

                          {/* Date collecte */}
                          <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                            <Clock size={10} className="inline mr-1" />
                            {formatDate(c.date_collecte, locale)}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3.5 pr-6" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-1.5">
                              <Button
                                variant="outline" size="sm" className="h-7 text-xs px-2"
                                onClick={() => setDetailId(c.id)}
                              >
                                {t("liv_cmd_btn_detail")}
                              </Button>
                              {!c.driver_id && (
                                <Button
                                  variant="outline" size="sm"
                                  className="h-7 text-xs px-2 border-blue-200 text-blue-700 hover:bg-blue-50"
                                  onClick={() => { setAssignId(c.id); setAssignDriverId(""); }}
                                >
                                  {t("liv_cmd_btn_assign")}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ─── Dialog Détail ─────────────────────────────────────────────────────── */}
      <Dialog open={!!detailId} onOpenChange={open => { if (!open) setDetailId(null); }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          {activeCommande && (() => {
            const cfg         = STATUS_CONFIG[activeCommande.statut];
            const transitions = STATUS_TRANSITIONS[activeCommande.statut];
            const currentIdx  = STATUS_ORDER.indexOf(activeCommande.statut);
            return (
              <>
                <DialogHeader>
                  <div className="flex items-start justify-between gap-3 pr-6">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground mb-1">
                        {activeCommande.id.slice(0, 12)}…
                      </p>
                      <DialogTitle className="text-base">
                        {activeCommande.exp_prenom} → {activeCommande.dest_prenom} {activeCommande.dest_nom}
                      </DialogTitle>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <Badge className={cn("text-xs border", cfg.class)}>
                        <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5 inline-block", cfg.dot)} />
                        {cfg.label}
                      </Badge>
                      <Badge
                        className={cn(
                          "text-xs border",
                          activeCommande.type_livraison === "EXPRESS"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-gray-50 text-gray-600 border-gray-200"
                        )}
                      >
                        {activeCommande.type_livraison === "EXPRESS" && <Zap size={9} className="mr-1" />}
                        {activeCommande.type_livraison === "EXPRESS" ? t("liv_cmd_type_express") : t("liv_cmd_type_standard")}
                      </Badge>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-4">

                  {/* Timeline */}
                  <div className="flex items-center gap-0 overflow-x-auto pb-1">
                    {(["PENDING", "ASSIGNED", "COLLECTING", "COLLECTED", "IN_TRANSIT", "DELIVERED"] as DeliveryStatus[]).map((s, i, arr) => {
                      const sCfg    = STATUS_CONFIG[s];
                      const isPast  = STATUS_ORDER.indexOf(s) < currentIdx &&
                        activeCommande.statut !== "FAILED" && activeCommande.statut !== "RETURNED";
                      const isCurrent = activeCommande.statut === s;
                      return (
                        <div key={s} className="flex items-center gap-0">
                          <div className="flex flex-col items-center">
                            <div
                              className={cn(
                                "w-3 h-3 rounded-full border-2 flex-shrink-0 transition-colors",
                                isCurrent
                                  ? `${sCfg.dot} border-transparent`
                                  : isPast
                                    ? "bg-emerald-400 border-transparent"
                                    : "bg-muted border-border"
                              )}
                            />
                            <p className={cn(
                              "text-[9px] mt-1 whitespace-nowrap",
                              isCurrent ? "font-semibold text-foreground" : "text-muted-foreground"
                            )}>
                              {sCfg.label}
                            </p>
                          </div>
                          {i < arr.length - 1 && (
                            <div className={cn(
                              "h-px w-8 mb-3 flex-shrink-0",
                              isPast ? "bg-emerald-400" : "bg-border"
                            )} />
                          )}
                        </div>
                      );
                    })}
                    {(activeCommande.statut === "FAILED" || activeCommande.statut === "RETURNED") && (
                      <div className="ml-2 flex items-center gap-1">
                        <XCircle size={12} className="text-red-500" />
                        <p className="text-[9px] font-semibold text-red-600">{cfg.label}</p>
                      </div>
                    )}
                  </div>

                  {/* Trajet */}
                  <div className="bg-muted/40 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{t("liv_cmd_section_route")}</p>
                    <div className="flex items-start gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">{t("liv_cmd_pickup_label")}</p>
                        <p className="text-sm font-medium">{activeCommande.exp_adresse}</p>
                        {activeCommande.exp_instructions && (
                          <p className="text-xs text-muted-foreground mt-0.5">→ {activeCommande.exp_instructions}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">{t("liv_cmd_delivery_label")}</p>
                        <p className="text-sm font-medium">{activeCommande.dest_adresse}</p>
                        {activeCommande.dest_instructions && (
                          <p className="text-xs text-muted-foreground mt-0.5">→ {activeCommande.dest_instructions}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Arrêts additionnels (multi-stops) */}
                  <div className="bg-muted/40 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {t("liv_cmd_stops_section")} {stops.length > 0 && `(${stops.length})`}
                      </p>
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setShowAddStop(v => !v)}>
                        {t("liv_cmd_add_stop_btn")}
                      </Button>
                    </div>

                    {stops.map((s, i) => (
                      <div key={s.id} className="flex items-start gap-2 bg-background rounded-lg p-2.5">
                        <div className="w-5 h-5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                          {i + 2}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{s.dest_adresse}</p>
                          <p className="text-xs text-muted-foreground">{s.dest_prenom} {s.dest_nom} · {s.dest_telephone}</p>
                          {s.dest_instructions && <p className="text-xs text-muted-foreground mt-0.5">→ {s.dest_instructions}</p>}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Select value={s.statut} onValueChange={v => { if (v && activeCommande) updateStopStatut(activeCommande.id, s.id, v as DeliveryStopStatus); }}>
                            <SelectTrigger className="h-7 text-xs w-28">
                              <span>{STOP_STATUT_LABELS[s.statut]}</span>
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.keys(STOP_STATUT_LABELS) as DeliveryStopStatus[]).map(st => (
                                <SelectItem key={st} value={st}>{STOP_STATUT_LABELS[st]}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="icon" variant="ghost" className="w-7 h-7 text-muted-foreground hover:text-red-500"
                            onClick={() => activeCommande && removeStop(activeCommande.id, s.id)}
                          >
                            <XCircle size={13} />
                          </Button>
                        </div>
                      </div>
                    ))}

                    {showAddStop && (
                      <div className="bg-background rounded-lg p-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <Input placeholder={t("liv_cmd_stop_placeholder_firstname")} className="h-8 text-xs" value={newStop.dest_prenom} onChange={e => setNewStop(p => ({ ...p, dest_prenom: e.target.value }))} />
                          <Input placeholder={t("liv_cmd_stop_placeholder_lastname")} className="h-8 text-xs" value={newStop.dest_nom} onChange={e => setNewStop(p => ({ ...p, dest_nom: e.target.value }))} />
                        </div>
                        <Input placeholder={t("liv_cmd_stop_placeholder_phone")} className="h-8 text-xs" value={newStop.dest_telephone} onChange={e => setNewStop(p => ({ ...p, dest_telephone: e.target.value }))} />
                        <Input placeholder={t("liv_cmd_stop_placeholder_address")} className="h-8 text-xs" value={newStop.dest_adresse} onChange={e => setNewStop(p => ({ ...p, dest_adresse: e.target.value }))} />
                        <Input placeholder={t("liv_cmd_stop_placeholder_instructions")} className="h-8 text-xs" value={newStop.dest_instructions} onChange={e => setNewStop(p => ({ ...p, dest_instructions: e.target.value }))} />
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowAddStop(false)}>{t("btn_cancel")}</Button>
                          <Button size="sm" className="h-7 text-xs bg-blue-600 hover:bg-blue-700" disabled={savingStop} onClick={() => activeCommande && addStop(activeCommande.id)}>
                            {savingStop ? t("liv_cmd_adding") : t("liv_cmd_add_stop_confirm")}
                          </Button>
                        </div>
                      </div>
                    )}

                    {stops.length === 0 && !showAddStop && (
                      <p className="text-xs text-muted-foreground">{t("liv_cmd_no_stops")}</p>
                    )}
                  </div>

                  {/* 3 colonnes : commanditaire, expéditeur, destinataire */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("liv_cmd_sender_label")}</p>
                      <p className="text-sm font-semibold">{activeCommande.cmd_prenom} {activeCommande.cmd_nom}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Phone size={9} /> {activeCommande.cmd_telephone}
                      </p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("liv_cmd_expeditor_label")}</p>
                      <p className="text-sm font-semibold">{activeCommande.exp_prenom} {activeCommande.exp_nom}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Phone size={9} /> {activeCommande.exp_telephone}
                      </p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("liv_cmd_recipient_label")}</p>
                      <p className="text-sm font-semibold">{activeCommande.dest_prenom} {activeCommande.dest_nom}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Phone size={9} /> {activeCommande.dest_telephone}
                      </p>
                    </div>
                  </div>

                  {/* Colis */}
                  <div className="bg-muted/40 rounded-xl p-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("liv_cmd_package_label")}</p>
                    <p className="text-sm font-medium">{activeCommande.description}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {activeCommande.poids_kg !== null && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1 bg-background rounded-lg px-2 py-1">
                          <Weight size={10} /> {activeCommande.poids_kg} kg
                        </span>
                      )}
                      {activeCommande.taille && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1 bg-background rounded-lg px-2 py-1">
                          <Box size={10} /> {PACKAGE_SIZE_LABELS[activeCommande.taille]}
                        </span>
                      )}
                      {activeCommande.fragile && (
                        <span className="text-xs text-amber-700 bg-amber-50 rounded-lg px-2 py-1 font-medium">
                          {t("liv_cmd_fragile")}
                        </span>
                      )}
                      {activeCommande.valeur_declaree !== null && (
                        <span className="text-xs text-muted-foreground bg-background rounded-lg px-2 py-1">
                          {t("liv_cmd_value_prefix")} {activeCommande.valeur_declaree.toLocaleString()} {activeCommande.devise}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tarif + date */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground mb-1">{t("liv_cmd_fare_label")}</p>
                      <p className="text-base font-bold text-blue-700">
                        {activeCommande.tarif_total.toLocaleString()} {activeCommande.devise}
                      </p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground mb-1">{t("liv_cmd_pickup_date_label")}</p>
                      <p className="text-sm font-medium">{formatDate(activeCommande.date_collecte, locale)}</p>
                    </div>
                  </div>

                  {/* Livreur assigné / assigner */}
                  {activeCommande.statut !== "DELIVERED" && activeCommande.statut !== "RETURNED" && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                        {t("liv_cmd_assigned_driver_label")}
                      </p>
                      {activeCommande.driver ? (
                        <div className="flex items-center gap-3 bg-muted/40 rounded-xl p-3">
                          <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {activeCommande.driver.prenom[0]}{activeCommande.driver.nom[0]}
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{activeCommande.driver.prenom} {activeCommande.driver.nom}</p>
                            <p className="text-xs text-muted-foreground">{t("liv_cmd_assigned_driver_label")}</p>
                          </div>
                          <Button
                            variant="ghost" size="sm" className="ml-auto text-xs text-muted-foreground h-7"
                            onClick={() => { setAssignId(activeCommande.id); setAssignDriverId(""); setDetailId(null); }}
                          >
                            {t("liv_cmd_change_btn")}
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <Select value={assignDriverId} onValueChange={(v) => setAssignDriverId(v ?? "")}>
                            <SelectTrigger className="text-sm">
                              <span className="flex-1 text-left text-sm">
                                {assignDriverId
                                  ? (() => { const l = livreurs.find(x => x.id === assignDriverId); return l ? `${l.prenom} ${l.nom}` : "—"; })()
                                  : <span className="text-muted-foreground">{t("liv_cmd_choose_available_driver")}</span>}
                              </span>
                            </SelectTrigger>
                            <SelectContent>
                              {disponibles.length === 0 && (
                                <SelectItem value="none" disabled>{t("liv_cmd_no_driver_available")}</SelectItem>
                              )}
                              {disponibles.map(l => (
                                <SelectItem key={l.id} value={l.id}>{l.prenom} {l.nom}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {assignDriverId && (
                            <Button
                              size="sm" className="w-full bg-blue-600 hover:bg-blue-700 gap-2"
                              disabled={saving}
                              onClick={async () => {
                                setAssignId(activeCommande.id);
                                await handleAssign();
                                // refresh detail with updated data
                              }}
                            >
                              {saving && <Loader2 size={13} className="animate-spin" />}
                              {t("liv_cmd_assign_this_driver")}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Transitions de statut */}
                  {transitions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {t("liv_cmd_change_status")}
                      </p>
                      <div className="flex gap-2 flex-wrap">
                        {transitions.map(tr => (
                          <Button
                            key={tr.next}
                            size="sm"
                            className={cn("flex-1", tr.class)}
                            disabled={saving}
                            onClick={async () => {
                              await handleStatusChange(activeCommande.id, tr.next);
                            }}
                          >
                            {saving && <Loader2 size={12} className="animate-spin mr-1" />}
                            {tr.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <DialogFooter className="border-t border-border pt-4 mt-2">
                  <p className="text-xs text-muted-foreground mr-auto flex items-center gap-1">
                    <CalendarDays size={11} />
                    {t("liv_cmd_created_on")} {formatDate(activeCommande.created_at, locale)}
                    {activeCommande.nb_tentatives > 0 && ` · ${activeCommande.nb_tentatives} ${t("liv_cmd_attempts_suffix")}`}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setDetailId(null)}>
                    {t("liv_cmd_close")}
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ─── Dialog Assigner un livreur ─────────────────────────────────────── */}
      <Dialog open={!!assignId && !detailId} onOpenChange={open => { if (!open) { setAssignId(null); setAssignDriverId(""); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("liv_cmd_assign_dialog_title")}</DialogTitle>
          </DialogHeader>
          {assignTarget && (
            <div className="space-y-4 py-1">
              <div className="bg-muted/40 rounded-xl p-3 text-sm">
                <p className="text-xs text-muted-foreground mb-1">{t("liv_cmd_order_label")}</p>
                <p className="font-mono text-xs">{assignTarget.id.slice(0, 12)}…</p>
                <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                  <MapPin size={10} /> {truncateAddress(assignTarget.exp_adresse, 28)}
                  <ArrowRight size={10} />
                  {truncateAddress(assignTarget.dest_adresse, 28)}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("liv_cmd_available_driver_label")}</Label>
                <Select value={assignDriverId} onValueChange={(v) => setAssignDriverId(v ?? "")}>
                  <SelectTrigger>
                    <span className="flex-1 text-left text-sm">
                      {assignDriverId
                        ? (() => { const l = livreurs.find(x => x.id === assignDriverId); return l ? `${l.prenom} ${l.nom}` : "—"; })()
                        : <span className="text-muted-foreground">{t("liv_cmd_choose_driver")}</span>}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {disponibles.length === 0 && (
                      <SelectItem value="none" disabled>{t("liv_cmd_no_driver_available")}</SelectItem>
                    )}
                    {disponibles.map(l => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.prenom} {l.nom}
                        {l.vehicle_types[0] && (
                          <span className="ml-1 text-xs text-muted-foreground">
                            — {l.vehicle_types[0]}
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAssignId(null); setAssignDriverId(""); }}>
              {t("btn_cancel")}
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 gap-2"
              disabled={!assignDriverId || saving}
              onClick={handleAssign}
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              {t("liv_cmd_confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
