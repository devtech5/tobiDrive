"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useLang, type Lang } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ChevronLeft, ChevronRight, Plus, Loader2, Car, Lock, CalendarRange,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface LocationVehicle {
  id: string;
  nom: string;
  type: string;
  actif: boolean;
  module: string;
}

interface RentalOrder {
  id: string;
  vehicle_id: string;
  vehicle?: { id: string; nom: string };
  conducteur_prenom: string;
  conducteur_nom: string;
  pickup_datetime: string;
  return_datetime: string;
  statut: "PENDING" | "CONFIRMED" | "ACTIVE" | "COMPLETED" | "CANCELLED";
}

interface BlockedSlot {
  id: string;
  vehicle_id: string;
  date_debut: string;
  date_fin: string;
  motif: string;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function startOfWeek(d: Date): Date {
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  const result = new Date(d);
  result.setDate(d.getDate() + diff);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(d: Date, n: number): Date {
  const result = new Date(d);
  result.setDate(d.getDate() + n);
  return result;
}

function dateRange(from: Date, to: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(from);
  while (cur <= to) {
    days.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

function overlaps(rentalStart: string, rentalEnd: string, day: Date): boolean {
  const s = new Date(rentalStart);
  const e = new Date(rentalEnd);
  const d = new Date(day);
  s.setHours(0, 0, 0, 0);
  e.setHours(23, 59, 59, 999);
  d.setHours(12, 0, 0, 0);
  return d >= s && d <= e;
}

const DAY_NAMES_BY_LANG: Record<Lang, string[]> = {
  fr: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  es: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
};

const MONTH_NAMES_BY_LANG: Record<Lang, string[]> = {
  fr: ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"],
  en: ["January","February","March","April","May","June","July","August","September","October","November","December"],
  es: ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"],
};

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

// ─── BlockedSlots (in-memory — no dedicated DB table yet) ─────────────────────

const LOCAL_BLOCKS_KEY = "tobidrive_blocked_slots";

function loadBlocks(): BlockedSlot[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(LOCAL_BLOCKS_KEY) ?? "[]"); } catch { return []; }
}

function saveBlocks(blocks: BlockedSlot[]) {
  localStorage.setItem(LOCAL_BLOCKS_KEY, JSON.stringify(blocks));
}

function genId(): string {
  return Math.random().toString(36).slice(2, 10);
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function LocationCalendrierPage() {
  const { t, lang } = useLang();
  const DAY_NAMES = DAY_NAMES_BY_LANG[lang];
  const MONTH_NAMES = MONTH_NAMES_BY_LANG[lang];
  const locale = LOCALE_BY_LANG[lang];
  const MOTIF_LABELS: Record<string, string> = {
    maintenance: t("loc_cal_reason_maintenance"), nettoyage: t("loc_cal_reason_cleaning"),
    reparation: t("loc_cal_reason_repair"), conges: t("loc_cal_reason_leave"), autre: t("loc_cal_reason_other"),
  };
  const [vehicles, setVehicles] = useState<LocationVehicle[]>([]);
  const [rentals,  setRentals]  = useState<RentalOrder[]>([]);
  const [blocks,   setBlocks]   = useState<BlockedSlot[]>([]);
  const [loading,  setLoading]  = useState(true);

  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));

  // Block dialog
  const [blockOpen, setBlockOpen] = useState(false);
  const [blockForm, setBlockForm] = useState({
    vehicle_id: "", date_debut: "", date_fin: "", motif: "maintenance",
  });
  const [blockError, setBlockError] = useState("");
  const [blockSaving, setBlockSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [vRes, rRes] = await Promise.all([
        fetch("/api/vehicles"),
        fetch("/api/locations"),
      ]);
      if (vRes.ok) {
        const all = await vRes.json();
        setVehicles(all.filter((v: LocationVehicle) => v.module === "LOCATION" && v.actif));
      }
      if (rRes.ok) setRentals(await rRes.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    setBlocks(loadBlocks());
  }, []);

  // ── Week grid: 7 days starting from weekStart ──
  const days = useMemo<Date[]>(() => {
    return dateRange(weekStart, addDays(weekStart, 6));
  }, [weekStart]);

  // ── Active rentals (CONFIRMED or ACTIVE) ──
  const activeRentals = useMemo(
    () => rentals.filter(r => r.statut === "CONFIRMED" || r.statut === "ACTIVE"),
    [rentals]
  );

  // ── Navigation ──
  function prevWeek() { setWeekStart(prev => addDays(prev, -7)); }
  function nextWeek() { setWeekStart(prev => addDays(prev, 7)); }
  function goToday()  { setWeekStart(startOfWeek(new Date())); }

  // ── Cell state ──
  function getCellState(vehicleId: string, day: Date): "free" | "rented" | "blocked" {
    const isRented = activeRentals.some(
      r => r.vehicle_id === vehicleId && overlaps(r.pickup_datetime, r.return_datetime, day)
    );
    if (isRented) return "rented";

    const isBlocked = blocks.some(b => {
      if (b.vehicle_id !== vehicleId) return false;
      return overlaps(b.date_debut, b.date_fin, day);
    });
    if (isBlocked) return "blocked";

    return "free";
  }

  function getRentalForCell(vehicleId: string, day: Date): RentalOrder | null {
    return activeRentals.find(
      r => r.vehicle_id === vehicleId && overlaps(r.pickup_datetime, r.return_datetime, day)
    ) ?? null;
  }

  function getBlockForCell(vehicleId: string, day: Date): BlockedSlot | null {
    return blocks.find(b => {
      if (b.vehicle_id !== vehicleId) return false;
      return overlaps(b.date_debut, b.date_fin, day);
    }) ?? null;
  }

  // ── Block form ──
  function openBlockDialog() {
    setBlockForm({
      vehicle_id: vehicles[0]?.id ?? "",
      date_debut: isoDate(new Date()),
      date_fin:   isoDate(new Date()),
      motif:      "maintenance",
    });
    setBlockError("");
    setBlockOpen(true);
  }

  function setBF(field: keyof typeof blockForm, value: string) {
    setBlockForm(prev => ({ ...prev, [field]: value }));
  }

  async function submitBlock() {
    if (!blockForm.vehicle_id) { setBlockError(t("loc_cal_err_vehicle")); return; }
    if (!blockForm.date_debut || !blockForm.date_fin) { setBlockError(t("loc_cal_err_dates")); return; }
    if (new Date(blockForm.date_fin) < new Date(blockForm.date_debut)) {
      setBlockError(t("loc_cal_err_date_order")); return;
    }
    setBlockSaving(true);
    await new Promise(r => setTimeout(r, 200)); // simulate async
    const newBlock: BlockedSlot = {
      id: genId(),
      vehicle_id: blockForm.vehicle_id,
      date_debut: new Date(blockForm.date_debut + "T00:00:00").toISOString(),
      date_fin:   new Date(blockForm.date_fin   + "T23:59:59").toISOString(),
      motif: blockForm.motif,
    };
    const updated = [...blocks, newBlock];
    setBlocks(updated);
    saveBlocks(updated);
    setBlockSaving(false);
    setBlockOpen(false);
    toast.success(t("loc_cal_toast_blocked"));
  }

  function removeBlock(blockId: string) {
    const updated = blocks.filter(b => b.id !== blockId);
    setBlocks(updated);
    saveBlocks(updated);
    toast.success(t("loc_cal_toast_removed"));
  }

  // ── Week label ──
  const weekEndDate = addDays(weekStart, 6);
  const weekLabel =
    weekStart.getMonth() === weekEndDate.getMonth()
      ? `${weekStart.getDate()} – ${weekEndDate.getDate()} ${MONTH_NAMES[weekStart.getMonth()]} ${weekStart.getFullYear()}`
      : `${weekStart.getDate()} ${MONTH_NAMES[weekStart.getMonth()]} – ${weekEndDate.getDate()} ${MONTH_NAMES[weekEndDate.getMonth()]} ${weekEndDate.getFullYear()}`;

  const today = isoDate(new Date());

  return (
    <>
      <DashboardHeader title={t("loc_cal_title")} subtitle={t("loc_cal_subtitle")} />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* ── Toolbar ── */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="w-8 h-8" onClick={prevWeek} title={t("loc_cal_prev_week")}>
              <ChevronLeft size={15} />
            </Button>
            <Button variant="outline" size="sm" className="text-xs px-3" onClick={goToday}>
              {t("plan_today")}
            </Button>
            <Button variant="outline" size="icon" className="w-8 h-8" onClick={nextWeek} title={t("loc_cal_next_week")}>
              <ChevronRight size={15} />
            </Button>
          </div>
          <span className="text-sm font-medium text-foreground">{weekLabel}</span>
          <div className="ml-auto flex items-center gap-2">
            {/* Légende */}
            <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-500 opacity-80" /> {t("loc_cal_legend_rented")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-gray-300" /> {t("loc_cal_legend_blocked")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-200" /> {t("loc_cal_legend_free")}
              </span>
            </div>
            <Button size="sm" className="gap-1.5 bg-blue-600 hover:bg-blue-700" onClick={openBlockDialog}>
              <Plus size={14} />
              <span className="hidden sm:inline">{t("loc_cal_block_slot_full")}</span>
              <span className="sm:hidden">{t("loc_cal_block_short")}</span>
            </Button>
          </div>
        </div>

        {/* ── Calendar grid ── */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> {t("rec_loading")}
          </div>
        ) : vehicles.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-10 text-center">
              <Car size={32} className="mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">
                {t("loc_cal_empty_vehicles")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-0 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                {/* Header: vehicle col + 7 days */}
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3 w-40 sticky left-0 bg-muted/30 z-10">
                      {t("loc_cal_th_vehicle")}
                    </th>
                    {days.map(day => {
                      const iso = isoDate(day);
                      const isToday = iso === today;
                      return (
                        <th
                          key={iso}
                          className={`text-center text-xs font-medium px-1 py-3 min-w-[80px] ${isToday ? "text-blue-700" : "text-muted-foreground"}`}
                        >
                          <p className={`font-semibold ${isToday ? "text-blue-700" : ""}`}>
                            {DAY_NAMES[day.getDay() === 0 ? 6 : day.getDay() - 1]}
                          </p>
                          <p className={`text-base font-bold mt-0.5 ${isToday ? "w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center mx-auto" : ""}`}>
                            {day.getDate()}
                          </p>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody className="divide-y divide-border/50">
                  {vehicles.map(vehicle => (
                    <tr key={vehicle.id} className="hover:bg-muted/10 transition-colors">
                      {/* Vehicle name */}
                      <td className="px-4 py-2 sticky left-0 bg-background z-10 border-r border-border/30">
                        <div className="flex items-center gap-2">
                          <span className="text-base">🚗</span>
                          <div>
                            <p className="text-xs font-semibold truncate max-w-[100px]">{vehicle.nom}</p>
                            <p className="text-[10px] text-muted-foreground">{vehicle.type}</p>
                          </div>
                        </div>
                      </td>

                      {/* Day cells */}
                      {days.map(day => {
                        const state = getCellState(vehicle.id, day);
                        const rental  = state === "rented"  ? getRentalForCell(vehicle.id, day)  : null;
                        const blocked = state === "blocked" ? getBlockForCell(vehicle.id, day)   : null;

                        return (
                          <td key={isoDate(day)} className="px-1 py-2 text-center">
                            {state === "rented" && rental ? (
                              <div
                                className="mx-auto rounded-md bg-blue-500 text-white px-1 py-1 text-[9px] font-medium leading-tight max-w-[76px] cursor-default"
                                title={`${rental.conducteur_prenom} ${rental.conducteur_nom}`}
                              >
                                <p className="truncate">{rental.conducteur_prenom}</p>
                                <p className="truncate opacity-80">{rental.conducteur_nom}</p>
                              </div>
                            ) : state === "blocked" && blocked ? (
                              <div
                                className="mx-auto rounded-md bg-gray-200 text-gray-600 px-1 py-1 text-[9px] font-medium leading-tight max-w-[76px] flex items-center justify-center gap-0.5 cursor-pointer group relative"
                                title={`${t("loc_cal_blocked_prefix")} ${MOTIF_LABELS[blocked.motif] ?? blocked.motif}`}
                              >
                                <Lock size={8} />
                                <span className="truncate">{MOTIF_LABELS[blocked.motif] ?? blocked.motif}</span>
                                <button
                                  className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 text-white rounded-full text-[8px] hidden group-hover:flex items-center justify-center"
                                  onClick={() => removeBlock(blocked.id)}
                                  title={t("loc_cal_remove_block_title")}
                                >
                                  ×
                                </button>
                              </div>
                            ) : (
                              <div className="mx-auto w-full h-7 max-w-[76px] rounded-md bg-emerald-50 border border-emerald-100" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* ── Blocages actifs ── */}
        {blocks.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              {t("loc_cal_active_blocks")}
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {blocks.map(block => {
                const veh = vehicles.find(v => v.id === block.vehicle_id);
                return (
                  <Card key={block.id} className="border-0 shadow-sm">
                    <CardContent className="p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Lock size={13} className="text-gray-500 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{veh?.nom ?? block.vehicle_id}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {new Date(block.date_debut).toLocaleDateString(locale)} →{" "}
                            {new Date(block.date_fin).toLocaleDateString(locale)}
                          </p>
                          <p className="text-[10px] text-gray-500 capitalize">{MOTIF_LABELS[block.motif] ?? block.motif}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost" size="icon"
                        className="w-6 h-6 text-muted-foreground hover:text-red-500 flex-shrink-0"
                        onClick={() => removeBlock(block.id)}
                        title={t("btn_delete")}
                      >
                        ×
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ─── Dialog Bloquer un créneau ─────────────────────────────────────────── */}
      <Dialog open={blockOpen} onOpenChange={open => { if (!open) setBlockOpen(false); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("loc_cal_dialog_title")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label>{t("loc_cal_label_vehicle")}</Label>
              <Select
                value={blockForm.vehicle_id ?? undefined}
                onValueChange={v => { if (v) setBF("vehicle_id", v); }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("loc_cal_choose_vehicle")} />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.nom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("loc_cal_label_start")}</Label>
                <Input
                  type="date"
                  value={blockForm.date_debut}
                  onChange={e => setBF("date_debut", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("loc_cal_label_end")}</Label>
                <Input
                  type="date"
                  value={blockForm.date_fin}
                  onChange={e => setBF("date_fin", e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("loc_cal_label_reason")}</Label>
              <Select value={blockForm.motif ?? undefined} onValueChange={v => { if (v) setBF("motif", v); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="maintenance">{t("loc_cal_reason_maintenance")}</SelectItem>
                  <SelectItem value="nettoyage">{t("loc_cal_reason_cleaning")}</SelectItem>
                  <SelectItem value="reparation">{t("loc_cal_reason_repair")}</SelectItem>
                  <SelectItem value="conges">{t("loc_cal_reason_leave")}</SelectItem>
                  <SelectItem value="autre">{t("loc_cal_reason_other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {blockError && <p className="text-xs text-red-500 bg-red-50 rounded-lg p-2">{blockError}</p>}

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-700">
              <CalendarRange size={13} className="flex-shrink-0 mt-0.5" />
              <span>
                {t("loc_cal_warning")}
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setBlockOpen(false)} disabled={blockSaving}>
              {t("btn_cancel")}
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={submitBlock} disabled={blockSaving}>
              {blockSaving && <Loader2 size={13} className="animate-spin" />}
              {t("loc_cal_block_short")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
