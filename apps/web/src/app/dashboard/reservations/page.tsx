"use client";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { Booking, BookingStatus, BOOKING_STATUS_CONFIG, Vehicle, parseBookingDate } from "@/lib/store";
import { useVehicles } from "@/hooks/useVehicles";
import { useGoogleMaps } from "@/hooks/useGoogleMaps";
import { PlacesInput } from "@/components/ui/PlacesInput";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle, XCircle, AlertCircle, Clock, Download, Play,
  User, MapPin, Car, Phone, Plus, Pencil, Trash2, Printer,
  CalendarDays, Navigation, Share2, Loader2, FileText,
} from "lucide-react";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function htmlDateToDisplay(html: string): string {
  if (!html) return "";
  const [yyyy, mm, dd] = html.split("-");
  return `${dd}/${mm}/${yyyy}`;
}

function displayDateToHtml(display: string): string {
  if (!display) return "";
  const parts = display.split("/");
  if (parts.length < 3) return "";
  const [dd, mm, yyyy] = parts;
  return `${yyyy}-${mm}-${dd}`;
}

function mockDistance(from: string, to: string): number {
  if (!from.trim() || !to.trim()) return 0;
  const str = (from + "|" + to).toLowerCase();
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return Math.max(3, Math.abs(h % 38) + 5);
}

function calcPrice(
  vehicle: Vehicle, distanceKm: number,
  rehausseurQty: number, rehausseurPrix: number,
  siegeAutoQty: number, siegeAutoPrix: number,
): number {
  return distanceKm * vehicle.tarif_km + rehausseurQty * rehausseurPrix + siegeAutoQty * siegeAutoPrix;
}

function printBooking(b: Booking, t: (key: TKey) => string, statusLabel: string, locale: string) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${b.id}</title>
<style>
  body{font-family:'Cabin',Arial,sans-serif;padding:32px;color:#1e293b;max-width:600px;margin:0 auto}
  h1{font-size:20px;margin-bottom:4px}
  .badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;background:#dbeafe;color:#1d4ed8}
  .ref{font-family:monospace;font-size:12px;color:#64748b;margin-bottom:16px}
  .section{background:#f8fafc;border-radius:8px;padding:16px;margin-bottom:16px}
  .section h2{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#94a3b8;margin:0 0 12px}
  .row{display:flex;justify-content:space-between;margin-bottom:8px}
  .label{font-size:12px;color:#64748b}
  .value{font-size:13px;font-weight:600}
  .amount{font-size:18px;font-weight:700;color:#2563eb}
  hr{border:none;border-top:1px solid #e2e8f0;margin:16px 0}
  .footer{font-size:11px;color:#94a3b8;text-align:center;margin-top:24px}
</style></head><body>
<p class="ref">${b.id}</p>
<h1>${b.client_prenom} ${b.client_nom}</h1>
<span class="badge">${statusLabel}</span>
<hr/>
<div class="section">
  <h2>${t("res_print_client")}</h2>
  <div class="row"><span class="label">${t("res_print_name")}</span><span class="value">${b.client_prenom} ${b.client_nom}</span></div>
  <div class="row"><span class="label">${t("res_print_phone")}</span><span class="value">${b.client_telephone}</span></div>
</div>
<div class="section">
  <h2>${t("res_print_route")}</h2>
  <div class="row"><span class="label">${t("res_print_departure")}</span><span class="value">${b.depart}</span></div>
  <div class="row"><span class="label">${t("res_print_arrival")}</span><span class="value">${b.arrivee}</span></div>
  <div class="row"><span class="label">${t("res_print_distance")}</span><span class="value">${b.distance_km} km</span></div>
  <div class="row"><span class="label">${t("res_print_date")}</span><span class="value">${b.date}</span></div>
</div>
<div class="section">
  <h2>${t("res_print_details")}</h2>
  <div class="row"><span class="label">${t("res_print_vehicle")}</span><span class="value">${b.vehicule || "—"}</span></div>
  <div class="row"><span class="label">${t("res_print_driver")}</span><span class="value">${b.chauffeur || t("res_print_unassigned")}</span></div>
  <div class="row"><span class="label">${t("res_print_passengers")}</span><span class="value">${b.passagers}</span></div>
</div>
<div class="section">
  <h2>${t("res_print_payment")}</h2>
  <div class="row"><span class="label">${t("res_print_amount")}</span><span class="amount">${b.montant.toLocaleString()} ${b.devise}</span></div>
</div>
${b.notes ? `<div class="section"><h2>${t("res_print_notes")}</h2><p style="font-size:13px;margin:0">${b.notes}</p></div>` : ""}
<div class="footer">${t("res_print_generated_by")} · ${new Date().toLocaleDateString(locale)}</div>
<script>window.onload=function(){window.print();}</script>
</body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); }
}

function exportCSV(bookings: Booking[], t: (key: TKey) => string, statusLabels: Record<BookingStatus, string>) {
  const header = [
    t("res_csv_ref"), t("res_csv_client"), t("res_csv_phone"), t("res_csv_route"),
    t("res_csv_date"), t("res_csv_added"), t("res_csv_vehicle"), t("res_csv_driver"),
    t("res_csv_amount"), t("res_csv_currency"), t("res_csv_status"),
  ];
  const rows = bookings.map(b => [
    b.id, `${b.client_prenom} ${b.client_nom}`, b.client_telephone, b.trajet,
    b.date, b.created_at || "", b.vehicule, b.chauffeur,
    String(b.montant), b.devise, statusLabels[b.statut],
  ]);
  const csv = [header, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `reservations_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

// ─── Types ───────────────────────────────────────────────────────────────────

const STATUS_ICON: Record<BookingStatus, React.ElementType> = {
  pending: AlertCircle, confirmed: CheckCircle, in_progress: Play,
  completed: CheckCircle, cancelled: XCircle,
};

function getStatusTransitions(t: (key: TKey) => string): Record<BookingStatus, { label: string; next: BookingStatus; class: string }[]> {
  return {
    pending: [
      { label: t("loc_res_action_confirm"), next: "confirmed", class: "bg-brand hover:bg-brand/90 text-white" },
      { label: t("loc_res_action_cancel"), next: "cancelled", class: "bg-red-500 hover:bg-red-600 text-white" },
    ],
    confirmed: [
      { label: t("res_action_start"), next: "in_progress", class: "bg-violet-600 hover:bg-violet-700 text-white" },
      { label: t("loc_res_action_cancel"), next: "cancelled", class: "bg-red-500 hover:bg-red-600 text-white" },
    ],
    in_progress: [
      { label: t("loc_res_action_complete"), next: "completed", class: "bg-emerald-600 hover:bg-emerald-700 text-white" },
    ],
    completed: [], cancelled: [],
  };
}

const STATUS_LABEL_KEY: Record<BookingStatus, TKey> = {
  pending: "status_pending", confirmed: "status_confirmed", in_progress: "status_in_progress",
  completed: "status_completed", cancelled: "status_cancelled",
};

// ─── Form ─────────────────────────────────────────────────────────────────────

type FormData = {
  client_prenom: string; client_nom: string; client_telephone: string;
  depart: string; arrivee: string; date: string;
  depart_lat: number | null; depart_lng: number | null;
  arrivee_lat: number | null; arrivee_lng: number | null;
  vehicule_id: string; driver_id: string;
  passagers: string; bagages: string; rehausseur: string; siege_auto_qty: string;
  distance_km: string; montant: string; devise: string;
  statut: BookingStatus; notes: string;
};

const EMPTY_FORM: FormData = {
  client_prenom: "", client_nom: "", client_telephone: "",
  depart: "", arrivee: "", date: "",
  depart_lat: null, depart_lng: null, arrivee_lat: null, arrivee_lng: null,
  vehicule_id: "", driver_id: "",
  passagers: "1", bagages: "0", rehausseur: "0", siege_auto_qty: "0",
  distance_km: "", montant: "", devise: "",
  statut: "pending", notes: "",
};

function bookingToForm(b: Booking): FormData {
  return {
    client_prenom: b.client_prenom, client_nom: b.client_nom, client_telephone: b.client_telephone,
    depart: b.depart, arrivee: b.arrivee, date: b.date,
    depart_lat: b.depart_lat ?? null, depart_lng: b.depart_lng ?? null,
    arrivee_lat: b.arrivee_lat ?? null, arrivee_lng: b.arrivee_lng ?? null,
    vehicule_id: b.vehicule_id, driver_id: b.driver_id,
    passagers: String(b.passagers), bagages: String(b.bagages),
    rehausseur: String(b.rehausseur), siege_auto_qty: String(b.siege_auto_qty),
    distance_km: String(b.distance_km),
    montant: String(b.montant), devise: b.devise,
    statut: b.statut, notes: b.notes,
  };
}


// ─── Page ─────────────────────────────────────────────────────────────────────

const LOCALE_BY_LANG = { fr: "fr-FR", en: "en-US", es: "es-ES" } as const;

export default function ReservationsPage() {
  const { t, lang } = useLang();
  const locale = LOCALE_BY_LANG[lang];
  const STATUS_TRANSITIONS = getStatusTransitions(t);
  const statusLabels: Record<BookingStatus, string> = {
    pending: t(STATUS_LABEL_KEY.pending), confirmed: t(STATUS_LABEL_KEY.confirmed),
    in_progress: t(STATUS_LABEL_KEY.in_progress), completed: t(STATUS_LABEL_KEY.completed),
    cancelled: t(STATUS_LABEL_KEY.cancelled),
  };
  const { data, addBooking, updateBooking, deleteBooking, updateBookingStatus, assignDriver } = useStore();
  const { vehicles } = useVehicles();
  const { isLoaded } = useGoogleMaps();
  const devise = data.settings.devise || "XOF";

  const [filterStatut, setFilterStatut] = useState<BookingStatus | "all">("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [formSaving, setFormSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);

  // Sous-traitance
  const [subOpen, setSubOpen] = useState(false);
  const [subTarget, setSubTarget] = useState<Booking | null>(null);
  const [subForm, setSubForm] = useState({ nom: "", email: "", telephone: "", message: "" });
  const [subLoading, setSubLoading] = useState(false);

  async function handleSubcontract() {
    if (!subTarget) return;
    if (!subForm.email && !subForm.telephone) {
      toast.error(t("res_err_subcontract_contact"));
      return;
    }
    setSubLoading(true);
    try {
      const res = await fetch(`/api/bookings/${subTarget.id}/subcontract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subForm),
      });
      if (!res.ok) throw new Error();
      toast.success(t("res_toast_subcontract_sent"));
      setSubOpen(false);
      setSubTarget(null);
      setSubForm({ nom: "", email: "", telephone: "", message: "" });
    } catch {
      toast.error(t("res_err_subcontract_send"));
    } finally {
      setSubLoading(false);
    }
  }

  // Auto-compute distance + price when addresses, vehicle, or sièges enfant change
  useEffect(() => {
    if (!form.depart.trim() || !form.arrivee.trim()) return;
    const dist = mockDistance(form.depart, form.arrivee);
    const vehicle = vehicles.find(v => v.id === form.vehicule_id);
    const rehausseurQty = parseInt(form.rehausseur) || 0;
    const siegeAutoQty = parseInt(form.siege_auto_qty) || 0;
    setForm(prev => {
      const next = { ...prev, distance_km: String(dist) };
      if (vehicle) {
        next.montant = String(Math.round(calcPrice(
          vehicle as Vehicle, dist,
          rehausseurQty, data.settings.rehausseur_prix,
          siegeAutoQty, data.settings.siege_auto_prix,
        )));
      }
      return next;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.depart, form.arrivee, form.vehicule_id, form.rehausseur, form.siege_auto_qty]);

  // ── Filtering ──

  const filtered = data.bookings.filter(b => {
    if (filterStatut !== "all" && b.statut !== filterStatut) return false;
    if (filterDateFrom || filterDateTo) {
      const bd = parseBookingDate(b.date);
      if (filterDateFrom && bd) {
        const [y, m, d] = filterDateFrom.split("-");
        const from = new Date(+y, +m - 1, +d, 0, 0, 0);
        if (bd < from) return false;
      }
      if (filterDateTo && bd) {
        const [y, m, d] = filterDateTo.split("-");
        const to = new Date(+y, +m - 1, +d, 23, 59, 59);
        if (bd > to) return false;
      }
    }
    return true;
  });

  const activeBooking = detailId ? data.bookings.find(b => b.id === detailId) ?? null : null;

  // ── Helpers ──

  function set(field: keyof FormData, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function openAdd() {
    setEditingId(null); setForm(EMPTY_FORM); setFormError(""); setFormOpen(true);
  }

  function openEdit(b: Booking) {
    setDetailId(null); setEditingId(b.id); setForm(bookingToForm(b)); setFormError(""); setFormOpen(true);
  }

  async function submitForm() {
    if (!form.client_prenom.trim() || !form.client_nom.trim() || !form.client_telephone.trim()) {
      setFormError(t("res_err_client_required")); return;
    }
    if (!form.depart.trim() || !form.arrivee.trim()) {
      setFormError(t("res_err_addresses_required")); return;
    }
    if (!form.montant || isNaN(parseFloat(form.montant))) {
      setFormError(t("res_err_amount_required")); return;
    }
    const vehicle = vehicles.find(v => v.id === form.vehicule_id);
    const driver = data.drivers.find(d => d.id === form.driver_id);
    const payload: Omit<Booking, "id"> = {
      client_prenom: form.client_prenom.trim(),
      client_nom: form.client_nom.trim(),
      client_telephone: form.client_telephone.trim(),
      depart: form.depart.trim(),
      arrivee: form.arrivee.trim(),
      depart_lat: form.depart_lat ?? undefined,
      depart_lng: form.depart_lng ?? undefined,
      arrivee_lat: form.arrivee_lat ?? undefined,
      arrivee_lng: form.arrivee_lng ?? undefined,
      trajet: `${form.depart.trim()} → ${form.arrivee.trim()}`,
      date: form.date || new Date().toLocaleDateString("fr-FR") + " " + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      created_at: "",
      vehicule_id: form.vehicule_id,
      vehicule: vehicle?.nom ?? "—",
      driver_id: form.driver_id,
      chauffeur: driver ? `${driver.prenom} ${driver.nom[0]}.` : t("liv_cmd_unassigned_badge"),
      passagers: parseInt(form.passagers) || 1,
      bagages: parseInt(form.bagages) || 0,
      rehausseur: parseInt(form.rehausseur) || 0,
      siege_auto_qty: parseInt(form.siege_auto_qty) || 0,
      distance_km: parseFloat(form.distance_km) || 0,
      montant: parseFloat(form.montant),
      devise: form.devise,
      statut: form.statut,
      notes: form.notes.trim(),
    };

    setFormSaving(true);
    try {
      if (editingId) {
        await updateBooking(editingId, payload);
        toast.success(t("res_toast_updated"));
      } else {
        await addBooking(payload);
        toast.success(t("res_toast_created"));
      }
      setFormOpen(false);
    } catch {
      setFormError(t("loc_err_save"));
    } finally {
      setFormSaving(false);
    }
  }

  function handleStatusChange(id: string, statut: BookingStatus) {
    updateBookingStatus(id, statut);
    toast.success(t("res_toast_status_changed", { status: statusLabels[statut].toLowerCase() }));
  }

  function handleAssignDriver(bookingId: string, driverId: string) {
    if (driverId && driverId !== "none") { assignDriver(bookingId, driverId); toast.success(t("res_toast_driver_assigned")); }
  }

  const hasDateFilter = !!filterDateFrom || !!filterDateTo;

  // ── Render ──

  return (
    <>
      <DashboardHeader title={t("title_reservations")} subtitle={t("sub_reservations")} />
      <div className="flex-1 p-4 sm:p-6 space-y-3">

        {/* Status filter + actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="overflow-x-auto -mx-1 px-1">
            <div className="flex items-center gap-1 sm:gap-1.5 bg-background border border-border rounded-xl px-1 py-1 min-w-max">
              {([
                { value: "all", label: t("flt_all") },
                { value: "pending", label: t("res_filter_pending") },
                { value: "confirmed", label: t("res_filter_confirmed") },
                { value: "in_progress", label: t("status_in_progress") },
                { value: "completed", label: t("res_filter_completed") },
                { value: "cancelled", label: t("res_filter_cancelled") },
              ] as const).map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setFilterStatut(value)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${filterStatut === value ? "bg-brand text-white" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {label}
                  <span className="ml-1 text-xs opacity-70">
                    {value === "all" ? data.bookings.length : data.bookings.filter(b => b.statut === value).length}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { exportCSV(filtered, t, statusLabels); toast.success(t("res_csv_toast")); }}>
              <Download size={14} /><span className="hidden sm:inline">CSV</span>
            </Button>
            <Button size="sm" className="gap-1.5 bg-brand hover:bg-brand/90" onClick={openAdd}>
              <Plus size={14} /><span className="hidden sm:inline">{t("res_new_full")}</span>
            </Button>
          </div>
        </div>

        {/* Date filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <CalendarDays size={13} className="text-muted-foreground flex-shrink-0" />
            <span className="text-xs text-muted-foreground">{t("res_date_filter_label")}</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Input type="date" className="w-36 text-xs h-8" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} />
            <span className="text-xs text-muted-foreground">→</span>
            <Input type="date" className="w-36 text-xs h-8" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} />
            {hasDateFilter && (
              <Button variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
                onClick={() => { setFilterDateFrom(""); setFilterDateTo(""); }}>
                {t("loc_res_clear")}
              </Button>
            )}
          </div>
          {hasDateFilter && (
            <span className="text-xs text-brand font-medium">
              {filtered.length} {t("liv_cmd_results_count")}
              {filterDateFrom && ` · ${t("res_since_prefix")} ${htmlDateToDisplay(filterDateFrom)}`}
              {filterDateTo && ` · ${t("res_until_prefix")} ${htmlDateToDisplay(filterDateTo)}`}
            </span>
          )}
        </div>

        {/* Table */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {[t("res_th_ref"), t("res_th_client"), t("liv_cmd_th_route"), t("res_th_trip_date"), t("res_th_added"), t("lbl_vehicle"), t("lbl_amount"), t("liv_cmd_th_status"), ""].map(h => (
                      <th key={h} className="text-left text-xs font-medium text-muted-foreground px-4 py-3 first:pl-6 last:pr-4 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={9} className="px-6 py-10 text-center text-sm text-muted-foreground">{t("res_empty")}</td></tr>
                  )}
                  {filtered.map((b) => {
                    const cfg = BOOKING_STATUS_CONFIG[b.statut];
                    const label = statusLabels[b.statut];
                    const Icon = STATUS_ICON[b.statut];
                    return (
                      <tr key={b.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setDetailId(b.id)}>
                        <td className="pl-6 pr-4 py-3.5 text-xs font-mono text-muted-foreground whitespace-nowrap">{b.id}</td>
                        <td className="px-4 py-3.5">
                          <p className="text-sm font-medium whitespace-nowrap">{b.client_prenom} {b.client_nom}</p>
                          <p className="text-xs text-muted-foreground">{b.client_telephone}</p>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted-foreground max-w-[150px] truncate">{b.trajet}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                          <Clock size={11} className="inline mr-1" />{b.date}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                          {b.created_at ? <><CalendarDays size={11} className="inline mr-1" />{b.created_at}</> : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-sm whitespace-nowrap">{b.vehicule}</td>
                        <td className="px-4 py-3.5 text-sm font-semibold whitespace-nowrap">{b.montant.toLocaleString()} {b.devise}</td>
                        <td className="px-4 py-3.5">
                          <Badge className={`inline-flex items-center gap-1 text-xs border ${cfg.class} bg-transparent whitespace-nowrap`}>
                            <Icon size={10} />{label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 pr-4" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="w-7 h-7 text-muted-foreground hover:text-foreground" onClick={() => openEdit(b)} title={t("btn_edit")}>
                              <Pencil size={12} />
                            </Button>
                            <Button variant="ghost" size="icon" className="w-7 h-7 text-muted-foreground hover:text-red-500" onClick={() => setDeleteTarget(b)} title={t("btn_delete")}>
                              <Trash2 size={12} />
                            </Button>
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
      </div>

      {/* ─── Dialog Détail ─────────────────────────────────────────────────────── */}
      <Dialog open={!!detailId} onOpenChange={open => { if (!open) setDetailId(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {activeBooking && (() => {
            const cfg = BOOKING_STATUS_CONFIG[activeBooking.statut];
            const label = statusLabels[activeBooking.statut];
            const Icon = STATUS_ICON[activeBooking.statut];
            const transitions = STATUS_TRANSITIONS[activeBooking.statut];
            return (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between gap-4 pr-6">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground mb-1">{activeBooking.id}</p>
                      <DialogTitle className="text-base">{activeBooking.client_prenom} {activeBooking.client_nom}</DialogTitle>
                    </div>
                    <Badge className={`inline-flex items-center gap-1 text-xs border flex-shrink-0 ${cfg.class} bg-transparent`}>
                      <Icon size={10} />{label}
                    </Badge>
                  </div>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="bg-muted/40 rounded-xl p-3 space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("res_th_client")}</p>
                    <p className="text-sm font-semibold flex items-center gap-2"><User size={13} className="text-muted-foreground" />{activeBooking.client_prenom} {activeBooking.client_nom}</p>
                    <p className="text-sm text-muted-foreground flex items-center gap-2"><Phone size={13} />{activeBooking.client_telephone}</p>
                  </div>

                  <div className="bg-muted/40 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{t("liv_cmd_section_route")}</p>
                    <div className="flex items-start gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                      <div><p className="text-xs text-muted-foreground">{t("res_departure")}</p><p className="text-sm font-medium">{activeBooking.depart}</p></div>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                      <div><p className="text-xs text-muted-foreground">{t("res_arrival")}</p><p className="text-sm font-medium">{activeBooking.arrivee}</p></div>
                    </div>
                    <div className="flex gap-4 pt-1 text-xs text-muted-foreground border-t border-border/40">
                      <span className="flex items-center gap-1"><MapPin size={11} /> {activeBooking.distance_km} km</span>
                      <span className="flex items-center gap-1"><Clock size={11} /> {activeBooking.date}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1"><Car size={11} /> {t("lbl_vehicle")}</p>
                      <p className="text-sm font-semibold">{activeBooking.vehicule || "—"}</p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1"><User size={11} /> {t("res_passengers_abbr")}</p>
                      <p className="text-sm font-semibold">{activeBooking.passagers}</p>
                    </div>
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground mb-1">{t("lbl_amount")}</p>
                      <p className="text-sm font-bold text-blue-700">{activeBooking.montant.toLocaleString()} {activeBooking.devise}</p>
                    </div>
                  </div>

                  {(activeBooking.bagages > 0 || activeBooking.rehausseur > 0 || activeBooking.siege_auto_qty > 0) && (
                    <div className="grid grid-cols-3 gap-2">
                      {activeBooking.bagages > 0 && (
                        <div className="bg-muted/40 rounded-xl p-3">
                          <p className="text-xs text-muted-foreground mb-1">{t("res_luggage")}</p>
                          <p className="text-sm font-semibold">{activeBooking.bagages}</p>
                        </div>
                      )}
                      {activeBooking.rehausseur > 0 && (
                        <div className="bg-muted/40 rounded-xl p-3">
                          <p className="text-xs text-muted-foreground mb-1">{t("res_booster_seat")}</p>
                          <p className="text-sm font-semibold">{activeBooking.rehausseur}</p>
                        </div>
                      )}
                      {activeBooking.siege_auto_qty > 0 && (
                        <div className="bg-muted/40 rounded-xl p-3">
                          <p className="text-xs text-muted-foreground mb-1">{t("res_car_seat")}</p>
                          <p className="text-sm font-semibold">{activeBooking.siege_auto_qty}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeBooking.created_at && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <CalendarDays size={11} /> {t("res_th_added")} {activeBooking.created_at}
                    </p>
                  )}

                  {activeBooking.notes && (
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{t("res_notes_label")}</p>
                      <p className="text-sm text-muted-foreground">{activeBooking.notes}</p>
                    </div>
                  )}

                  {activeBooking.statut !== "completed" && activeBooking.statut !== "cancelled" && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("res_assigned_driver")}</p>
                      <Select value={activeBooking.driver_id || "none"} onValueChange={val => handleAssignDriver(activeBooking.id, val ?? "none")}>
                        <SelectTrigger>
                          <span className="flex flex-1 text-left text-sm">
                            {activeBooking.driver_id
                              ? (() => { const d = data.drivers.find(x => x.id === activeBooking.driver_id); return d ? `${d.prenom} ${d.nom}` : t("liv_cmd_unassigned_badge"); })()
                              : <span className="text-muted-foreground">{t("res_not_assigned_dash")}</span>}
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t("res_not_assigned_dash")}</SelectItem>
                          {data.drivers.map(d => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.prenom} {d.nom} ({d.statut === "DISPONIBLE" ? t("res_driver_status_available") : d.statut === "EN_COURSE" ? t("res_driver_status_busy") : t("res_driver_status_unavailable")})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {transitions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{t("liv_cmd_change_status")}</p>
                      <div className="flex gap-2 flex-wrap">
                        {transitions.map(tr => (
                          <Button key={tr.next} size="sm" className={`flex-1 ${tr.class}`} onClick={() => { handleStatusChange(activeBooking.id, tr.next); setDetailId(null); }}>
                            {tr.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <DialogFooter className="border-t border-border pt-4 gap-2 mt-2 flex-wrap">
                  <Button variant="outline" size="sm" className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50" onClick={() => { setDetailId(null); setDeleteTarget(activeBooking); }}>
                    <Trash2 size={13} /> {t("btn_delete")}
                  </Button>
                  <div className="flex gap-2 ml-auto flex-wrap">
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setSubTarget(activeBooking); setSubOpen(true); }}>
                      <Share2 size={13} /> {t("res_subcontract_btn")}
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => printBooking(activeBooking, t, label, locale)}>
                      <Printer size={13} /> {t("res_print_btn")}
                    </Button>
                    <a
                      href={`/dashboard/reservations/${activeBooking.id}/facture`}
                      target="_blank" rel="noopener noreferrer"
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
                    >
                      <FileText size={13} /> {t("res_view_invoice_btn")}
                    </a>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openEdit(activeBooking)}>
                      <Pencil size={13} /> {t("btn_edit")}
                    </Button>
                  </div>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ─── Dialog Formulaire ──────────────────────────────────────────────────── */}
      <Dialog open={formOpen} onOpenChange={open => { if (!open) setFormOpen(false); }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? t("res_dialog_edit") : t("res_dialog_new")}</DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-1">

            {/* ── Client ──────────────────────────────────────────────────────── */}
            <section className="space-y-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">{t("res_client_info_section")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("lbl_firstname")} *</Label>
                  <Input placeholder="Kouamé" value={form.client_prenom} onChange={e => set("client_prenom", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("lbl_lastname")} *</Label>
                  <Input placeholder="Bamba" value={form.client_nom} onChange={e => set("client_nom", e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("lbl_phone")} *</Label>
                <Input placeholder="+225 07 00 00 00" value={form.client_telephone} onChange={e => set("client_telephone", e.target.value)} />
              </div>
            </section>

            {/* ── Trajet ──────────────────────────────────────────────────────── */}
            <section className="space-y-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">{t("liv_cmd_section_route")}</p>
              <div className="space-y-1.5">
                <Label>{t("lbl_departure")} *</Label>
                <PlacesInput
                  value={form.depart}
                  onChange={(v, coords) => setForm(prev => ({ ...prev, depart: v, depart_lat: coords?.lat ?? prev.depart_lat, depart_lng: coords?.lng ?? prev.depart_lng }))}
                  placeholder="ex. Aéroport FHB, Abidjan" icon="navigation" isLoaded={isLoaded}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("lbl_arrival")} *</Label>
                <PlacesInput
                  value={form.arrivee}
                  onChange={(v, coords) => setForm(prev => ({ ...prev, arrivee: v, arrivee_lat: coords?.lat ?? prev.arrivee_lat, arrivee_lng: coords?.lng ?? prev.arrivee_lng }))}
                  placeholder="ex. Hotel Ivoire, Cocody" icon="pin" isLoaded={isLoaded}
                />
              </div>

              {form.depart.trim() && form.arrivee.trim() && (
                <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 bg-blue-50 rounded-lg border border-blue-100">
                  <Navigation size={13} className="text-blue-500 flex-shrink-0" />
                  <span className="text-xs text-blue-700 font-medium">{t("res_estimated_distance")} {form.distance_km} km</span>
                  {form.vehicule_id && form.montant && (
                    <>
                      <span className="text-xs text-blue-300">·</span>
                      <span className="text-xs text-blue-700 font-semibold">{parseFloat(form.montant).toLocaleString()} {form.devise}</span>
                    </>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("res_date_time_label")}</Label>
                  <Input placeholder="15/07/2026 14:30" value={form.date} onChange={e => set("date", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("lbl_distance")} (km)</Label>
                  <Input type="number" min={0} placeholder={t("res_distance_auto_placeholder")} value={form.distance_km} onChange={e => set("distance_km", e.target.value)} className="bg-muted/30" />
                </div>
              </div>
            </section>

            {/* ── Affectation ─────────────────────────────────────────────────── */}
            <section className="space-y-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">{t("res_assignment_section")}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("lbl_vehicle")}</Label>
                  <Select value={form.vehicule_id || "none"} onValueChange={v => set("vehicule_id", v == null || v === "none" ? "" : v)}>
                    <SelectTrigger>
                      <span className="flex flex-1 text-left text-sm">
                        {form.vehicule_id
                          ? vehicles.find(v => v.id === form.vehicule_id)?.nom ?? "—"
                          : <span className="text-muted-foreground">{t("res_choose_vehicle")}</span>}
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("res_none_option")}</SelectItem>
                      {vehicles.filter(v => v.actif).map(v => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.nom} — {(v.tarif_km ?? 0).toLocaleString()} {devise}/km
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("lbl_driver")}</Label>
                  <Select value={form.driver_id || "none"} onValueChange={v => set("driver_id", v == null || v === "none" ? "" : v)}>
                    <SelectTrigger>
                      <span className="flex flex-1 text-left text-sm">
                        {form.driver_id
                          ? (() => { const d = data.drivers.find(x => x.id === form.driver_id); return d ? `${d.prenom} ${d.nom}` : "—"; })()
                          : <span className="text-muted-foreground">{t("liv_cmd_unassigned_badge")}</span>}
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("res_not_assigned_dash")}</SelectItem>
                      {data.drivers.map(d => (
                        <SelectItem key={d.id} value={d.id}>{d.prenom} {d.nom}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            {/* ── Tarif & Passagers ───────────────────────────────────────────── */}
            <section className="space-y-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">{t("res_tariff_passengers_section")}</p>

              {/* Montant + Devise */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-start">
                <div className="space-y-1.5">
                  <Label>{t("res_total_amount_label")} *</Label>
                  <Input type="number" min={0} placeholder={t("res_amount_auto_placeholder")} value={form.montant} onChange={e => set("montant", e.target.value)} />
                  {form.vehicule_id && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {(() => { const v = vehicles.find(x => x.id === form.vehicule_id); return v ? `${(v.tarif_km ?? 0).toLocaleString()} ${devise}/km` : ""; })()}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5 sm:w-28">
                  <Label>{t("res_currency")}</Label>
                  <Select value={form.devise || devise} onValueChange={v => { if (v) set("devise", v); }}>
                    <SelectTrigger>
                      <span className="flex flex-1 text-left text-sm">{form.devise || devise}</span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="XOF">XOF</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="GHS">GHS</SelectItem>
                      <SelectItem value="NGN">NGN</SelectItem>
                      <SelectItem value="GBP">GBP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Passagers + Bagages */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("res_passengers_field")}</Label>
                  <Input type="number" min={1} max={20} value={form.passagers} onChange={e => set("passagers", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("res_luggage")}</Label>
                  <Input type="number" min={0} max={20} value={form.bagages} onChange={e => set("bagages", e.target.value)} />
                </div>
              </div>

              {/* Sièges enfant */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("res_booster_field")}</Label>
                  <Input type="number" min={0} max={data.settings.rehausseur_max} value={form.rehausseur} onChange={e => set("rehausseur", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("res_car_seat_field")}</Label>
                  <Input type="number" min={0} max={data.settings.siege_auto_max} value={form.siege_auto_qty} onChange={e => set("siege_auto_qty", e.target.value)} />
                </div>
              </div>
            </section>

            {/* ── Statut ──────────────────────────────────────────────────────── */}
            <section className="space-y-3">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">{t("liv_cmd_th_status")}</p>
              <Select value={form.statut} onValueChange={v => { if (v) set("statut", v as BookingStatus); }}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">{statusLabels[form.statut]}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">{t("status_pending")}</SelectItem>
                  <SelectItem value="confirmed">{t("status_confirmed")}</SelectItem>
                  <SelectItem value="in_progress">{t("status_in_progress")}</SelectItem>
                  <SelectItem value="completed">{t("status_completed")}</SelectItem>
                  <SelectItem value="cancelled">{t("status_cancelled")}</SelectItem>
                </SelectContent>
              </Select>
            </section>

            {/* ── Notes ───────────────────────────────────────────────────────── */}
            <section className="space-y-1.5">
              <Label>{t("res_internal_notes_label")} <span className="text-muted-foreground font-normal">{t("rec_optional")}</span></Label>
              <Textarea placeholder={t("res_notes_placeholder")} value={form.notes} onChange={e => set("notes", e.target.value)} rows={3} />
            </section>

            {formError && <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">{formError}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={formSaving}>{t("btn_cancel")}</Button>
            <Button className="bg-brand hover:bg-brand/90 gap-2" onClick={submitForm} disabled={formSaving}>
              {formSaving && <Loader2 size={13} className="animate-spin" />}
              {editingId ? t("res_save_changes_btn") : t("res_create_btn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Dialog Sous-traitance ───────────────────────────────────────────── */}
      <Dialog open={subOpen} onOpenChange={open => { if (!open) { setSubOpen(false); setSubTarget(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 size={16} className="text-brand" /> {t("res_subcontract_title")}
            </DialogTitle>
          </DialogHeader>
          {subTarget && (
            <div className="space-y-4">
              <div className="bg-muted/40 rounded-xl p-3 text-xs space-y-1">
                <p className="font-mono text-muted-foreground">{subTarget.id}</p>
                <p className="font-semibold text-sm">{subTarget.client_prenom} {subTarget.client_nom}</p>
                <p className="text-muted-foreground">{subTarget.trajet}</p>
                <p className="font-semibold text-blue-700">{subTarget.montant.toLocaleString()} {subTarget.devise}</p>
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>{t("res_subcontractor_name_label")}</Label>
                  <Input placeholder={t("res_subcontractor_name_placeholder")} value={subForm.nom} onChange={e => setSubForm(f => ({ ...f, nom: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("lbl_email")} <span className="text-muted-foreground font-normal">{t("res_email_required_note")}</span></Label>
                  <Input type="email" placeholder="contact@alpha-transports.com" value={subForm.email} onChange={e => setSubForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("res_phone_whatsapp_label")}</Label>
                  <Input placeholder="+225 07 00 00 00" value={subForm.telephone} onChange={e => setSubForm(f => ({ ...f, telephone: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("res_custom_message_label")} <span className="text-muted-foreground font-normal">{t("rec_optional")}</span></Label>
                  <Textarea placeholder={t("res_custom_message_placeholder")} value={subForm.message} onChange={e => setSubForm(f => ({ ...f, message: e.target.value }))} rows={2} className="resize-none" />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setSubOpen(false); setSubTarget(null); }}>{t("btn_cancel")}</Button>
            <Button className="bg-brand hover:bg-brand/90 gap-1.5" onClick={handleSubcontract} disabled={subLoading}>
              {subLoading ? <Loader2 size={13} className="animate-spin" /> : <Share2 size={13} />}
              {t("res_send_btn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── AlertDialog Suppression ──────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("res_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("res_delete_confirm_prefix")} <strong>{deleteTarget?.client_prenom} {deleteTarget?.client_nom}</strong> ({deleteTarget?.trajet}) {t("res_delete_confirm_suffix")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("btn_cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={async () => {
              if (!deleteTarget) return;
              try {
                await deleteBooking(deleteTarget.id);
                toast.success(t("res_toast_deleted"));
              } catch {
                toast.error(t("loc_err_save"));
              } finally {
                setDeleteTarget(null);
                setDetailId(null);
              }
            }}>
              {t("btn_delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
