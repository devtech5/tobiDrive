"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Repeat, Trash2, RefreshCw, Car } from "lucide-react";
import type { RecurrenceFrequency } from "@/lib/recurring";
import { cn } from "@/lib/utils";

interface RecurringRule {
  id: string;
  vehicle: { id: string; nom: string };
  client_prenom: string;
  client_nom: string;
  client_email: string;
  depart_adresse: string;
  arrivee_adresse: string;
  tarif_total: number;
  devise: string;
  heure: string;
  frequence: RecurrenceFrequency;
  jours_semaine: number[];
  jour_du_mois: number | null;
  date_debut: string;
  date_fin: string | null;
  actif: boolean;
  bookings: { id: string; date_aller: string; statut: string }[];
}

const EMPTY_FORM = {
  vehicle_id: "", client_prenom: "", client_nom: "", client_email: "", client_telephone: "",
  depart_adresse: "", arrivee_adresse: "", distance_km: "0", tarif_total: "0",
  heure: "08:00", frequence: "WEEKLY" as RecurrenceFrequency,
  jours_semaine: [1] as number[], jour_du_mois: "1",
  date_debut: new Date().toISOString().slice(0, 10), date_fin: "",
};

export default function RecurrentesPage() {
  const { data } = useStore();
  const { t } = useLang();
  const FREQUENCE_LABELS: Record<RecurrenceFrequency, string> = {
    DAILY: t("rec_freq_daily"), WEEKLY: t("rec_freq_weekly"), MONTHLY: t("rec_freq_monthly"),
  };
  const JOURS_SEMAINE_LABELS = [
    t("rec_dow_sun"), t("rec_dow_mon"), t("rec_dow_tue"), t("rec_dow_wed"),
    t("rec_dow_thu"), t("rec_dow_fri"), t("rec_dow_sat"),
  ];
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<RecurringRule | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/recurring-bookings");
      if (!res.ok) throw new Error();
      setRules(await res.json());
    } catch {
      toast.error(t("rec_load_error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function setField<K extends keyof typeof EMPTY_FORM>(field: K, value: typeof EMPTY_FORM[K]) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function toggleJour(day: number) {
    setForm(prev => ({
      ...prev,
      jours_semaine: prev.jours_semaine.includes(day)
        ? prev.jours_semaine.filter(d => d !== day)
        : [...prev.jours_semaine, day].sort(),
    }));
  }

  async function submit() {
    if (!form.vehicle_id || !form.client_prenom.trim() || !form.client_nom.trim() || !form.client_email.trim()) {
      setFormError(t("rec_err_required")); return;
    }
    if (!form.depart_adresse.trim() || !form.arrivee_adresse.trim()) {
      setFormError(t("rec_err_addresses")); return;
    }
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch("/api/recurring-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          distance_km: Number(form.distance_km) || 0,
          tarif_total: Number(form.tarif_total) || 0,
          jour_du_mois: form.frequence === "MONTHLY" ? Number(form.jour_du_mois) || 1 : null,
        }),
      });
      if (!res.ok) throw new Error();
      const { generated } = await res.json();
      toast.success(t("rec_created_toast", { n: generated }));
      setOpen(false);
      setForm(EMPTY_FORM);
      load();
    } catch {
      setFormError(t("rec_err_generic"));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActif(rule: RecurringRule) {
    try {
      const res = await fetch(`/api/recurring-bookings/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actif: !rule.actif }),
      });
      if (!res.ok) throw new Error();
      toast.success(rule.actif ? t("rec_toggle_off") : t("rec_toggle_on"));
      load();
    } catch {
      toast.error(t("rec_toggle_error"));
    }
  }

  async function regenerate(rule: RecurringRule) {
    try {
      const res = await fetch(`/api/recurring-bookings/${rule.id}/generate`, { method: "POST" });
      if (!res.ok) throw new Error();
      const { generated } = await res.json();
      toast.success(t("rec_regenerate_toast", { n: generated }));
      load();
    } catch {
      toast.error(t("rec_regenerate_error"));
    }
  }

  async function deleteRule() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/recurring-bookings/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success(t("rec_delete_toast"));
      setRules(prev => prev.filter(r => r.id !== deleteTarget.id));
    } catch {
      toast.error(t("rec_delete_error"));
    } finally {
      setDeleteTarget(null);
    }
  }

  function frequenceDetail(rule: RecurringRule) {
    if (rule.frequence === "WEEKLY") {
      return rule.jours_semaine.map(d => JOURS_SEMAINE_LABELS[d]).join(", ");
    }
    if (rule.frequence === "MONTHLY") return `${t("rec_monthly_day_prefix")} ${rule.jour_du_mois}`;
    return "";
  }

  const activeVehicles = data.vehicles.filter(v => v.actif);

  return (
    <>
      <DashboardHeader
        title={t("rec_title")}
        subtitle={t("rec_subtitle")}
      />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        <div className="flex items-center justify-end">
          <Button size="sm" className="gap-1.5 bg-blue-600 hover:bg-blue-700" onClick={() => setOpen(true)}>
            <Plus size={14} /> {t("rec_new")}
          </Button>
        </div>

        {loading && (
          <Card className="border-0 shadow-sm"><CardContent className="p-8 text-center text-sm text-muted-foreground">{t("rec_loading")}</CardContent></Card>
        )}

        {!loading && rules.length === 0 && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-10 flex flex-col items-center gap-3 text-center">
              <Repeat size={32} className="text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                {t("rec_empty")}
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-3">
          {rules.map(rule => {
            const upcoming = rule.bookings.filter(b => new Date(b.date_aller) >= new Date() && b.statut !== "CANCELLED").length;
            return (
              <Card key={rule.id} className={cn("border-0 shadow-sm transition-opacity", !rule.actif && "opacity-60")}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm">{rule.client_prenom} {rule.client_nom}</h3>
                        <Badge variant="outline" className="text-xs gap-1">
                          <Repeat size={10} /> {FREQUENCE_LABELS[rule.frequence]} {frequenceDetail(rule)} à {rule.heure}
                        </Badge>
                        <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", rule.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500")}>
                          {rule.actif ? t("rec_status_active") : t("rec_status_paused")}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{rule.depart_adresse} → {rule.arrivee_adresse}</p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Car size={11} /> {rule.vehicle.nom}</span>
                        <span className="font-semibold text-foreground">{rule.tarif_total.toLocaleString()} {rule.devise}</span>
                        <span>{upcoming} {t("rec_upcoming")}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-blue-600" title={t("rec_generate_tooltip")} onClick={() => regenerate(rule)}>
                        <RefreshCw size={13} />
                      </Button>
                      <Switch checked={rule.actif} onCheckedChange={() => toggleActif(rule)} />
                      <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-red-500" title={t("rec_delete_tooltip")} onClick={() => setDeleteTarget(rule)}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
          <strong>{t("rec_how_title")}</strong>
          <p className="text-xs mt-1 text-blue-600">
            {t("rec_how_desc_pre")}{" "}
            <RefreshCw size={11} className="inline" /> {t("rec_how_desc_post")}
          </p>
        </div>
      </div>

      {/* Dialog création */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("rec_dialog_title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>{t("rec_label_vehicle")}</Label>
              <Select value={form.vehicle_id} onValueChange={v => { if (v) setField("vehicle_id", v); }}>
                <SelectTrigger><SelectValue placeholder={t("rec_vehicle_placeholder")} /></SelectTrigger>
                <SelectContent>
                  {activeVehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.nom}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("rec_label_first_name")}</Label>
                <Input value={form.client_prenom} onChange={e => setField("client_prenom", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("rec_label_last_name")}</Label>
                <Input value={form.client_nom} onChange={e => setField("client_nom", e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("rec_label_email")}</Label>
                <Input type="email" value={form.client_email} onChange={e => setField("client_email", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("rec_label_phone")}</Label>
                <Input value={form.client_telephone} onChange={e => setField("client_telephone", e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("rec_label_depart")}</Label>
              <Input value={form.depart_adresse} onChange={e => setField("depart_adresse", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("rec_label_arrivee")}</Label>
              <Input value={form.arrivee_adresse} onChange={e => setField("arrivee_adresse", e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("rec_label_distance")}</Label>
                <Input type="number" min={0} value={form.distance_km} onChange={e => setField("distance_km", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("rec_label_tarif", { devise: data.settings.devise })}</Label>
                <Input type="number" min={0} value={form.tarif_total} onChange={e => setField("tarif_total", e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("rec_label_frequence")}</Label>
                <Select value={form.frequence} onValueChange={v => { if (v) setField("frequence", v as RecurrenceFrequency); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DAILY">{t("rec_freq_daily")}</SelectItem>
                    <SelectItem value="WEEKLY">{t("rec_freq_weekly")}</SelectItem>
                    <SelectItem value="MONTHLY">{t("rec_freq_monthly")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("rec_label_heure")}</Label>
                <Input type="time" value={form.heure} onChange={e => setField("heure", e.target.value)} />
              </div>
            </div>

            {form.frequence === "WEEKLY" && (
              <div className="space-y-1.5">
                <Label>{t("rec_label_days")}</Label>
                <div className="flex gap-1.5 flex-wrap">
                  {JOURS_SEMAINE_LABELS.map((label, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleJour(i)}
                      className={cn(
                        "px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors",
                        form.jours_semaine.includes(i) ? "bg-blue-600 text-white border-blue-600" : "bg-white text-muted-foreground border-border"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {form.frequence === "MONTHLY" && (
              <div className="space-y-1.5">
                <Label>{t("rec_label_day_of_month")}</Label>
                <Input type="number" min={1} max={31} value={form.jour_du_mois} onChange={e => setField("jour_du_mois", e.target.value)} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("rec_label_date_debut")}</Label>
                <Input type="date" value={form.date_debut} onChange={e => setField("date_debut", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("rec_label_date_fin")} <span className="text-muted-foreground text-xs">{t("rec_optional")}</span></Label>
                <Input type="date" value={form.date_fin} onChange={e => setField("date_fin", e.target.value)} />
              </div>
            </div>

            {formError && <p className="text-xs text-red-500">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>{t("btn_cancel")}</Button>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={submit} disabled={saving}>
              {saving ? t("rec_creating") : t("rec_create")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suppression */}
      <AlertDialog open={!!deleteTarget} onOpenChange={o => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("rec_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("rec_delete_confirm_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("btn_cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={deleteRule}>{t("btn_delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
