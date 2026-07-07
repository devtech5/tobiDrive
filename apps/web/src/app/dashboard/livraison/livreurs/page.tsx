"use client";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Plus, Phone, Pencil, Trash2, Search, Loader2, MapPin, Star, Package } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type DriverStatus = "DISPONIBLE" | "EN_COURSE" | "INDISPONIBLE" | "SUSPENDU";

type Livreur = {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  email: string | null;
  type: "LIVREUR";
  statut: DriverStatus;
  note_moyenne: number | null;
  nb_courses: number;
  zone: string | null;
  vehicle_types: string[];
};

type FormData = {
  prenom: string;
  nom: string;
  telephone: string;
  email: string;
  vehicle_type: string;
  zone: string;
  statut: DriverStatus;
};

const EMPTY_FORM: FormData = {
  prenom: "", nom: "", telephone: "", email: "",
  vehicle_type: "MOTO", zone: "", statut: "DISPONIBLE",
};

// ─── Config ───────────────────────────────────────────────────────────────────

function getStatusConfig(t: (key: TKey) => string): Record<DriverStatus, { label: string; class: string }> {
  return {
    DISPONIBLE:   { label: t("liv_drv_status_available"),   class: "bg-emerald-50 text-emerald-700" },
    EN_COURSE:    { label: t("liv_drv_status_delivering"),  class: "bg-blue-50 text-blue-700" },
    INDISPONIBLE: { label: t("liv_drv_status_unavailable"), class: "bg-amber-50 text-amber-700" },
    SUSPENDU:     { label: t("liv_drv_status_suspended"),   class: "bg-red-50 text-red-600" },
  };
}

function getStatusFilters(t: (key: TKey) => string) {
  return [
    { value: "all",          label: t("flt_all") },
    { value: "DISPONIBLE",   label: t("liv_drv_filter_available") },
    { value: "EN_COURSE",    label: t("liv_drv_filter_delivering") },
    { value: "INDISPONIBLE", label: t("liv_drv_filter_unavailable") },
    { value: "SUSPENDU",     label: t("liv_drv_filter_suspended") },
  ];
}

function getVehicleLabels(t: (key: TKey) => string): Record<string, string> {
  return {
    MOTO:        t("liv_drv_vehicle_moto"),
    TRICYCLE:    t("liv_drv_vehicle_tricycle"),
    CAMIONNETTE: t("liv_drv_vehicle_van"),
    BERLINE:     t("liv_drv_vehicle_car"),
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LivreursPage() {
  const { t } = useLang();
  const STATUS_CONFIG = getStatusConfig(t);
  const STATUS_FILTERS = getStatusFilters(t);
  const VEHICLE_LABELS = getVehicleLabels(t);
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [filterStatut, setFilterStatut] = useState("all");
  const [open, setOpen]         = useState(false);
  const [saving, setSaving]     = useState(false);
  const [editing, setEditing]   = useState<Livreur | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Livreur | null>(null);
  const [form, setForm]         = useState<FormData>(EMPTY_FORM);
  const [error, setError]       = useState("");

  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/drivers?type=LIVREUR");
      if (r.ok) setLivreurs(await r.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let list = livreurs;
    if (filterStatut !== "all") list = list.filter(d => d.statut === filterStatut);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        `${d.prenom} ${d.nom}`.toLowerCase().includes(q) ||
        d.telephone.includes(q) ||
        (d.email ?? "").toLowerCase().includes(q) ||
        (d.zone ?? "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [livreurs, search, filterStatut]);

  function openAdd() {
    setEditing(null); setForm(EMPTY_FORM); setError(""); setOpen(true);
  }

  function openEdit(d: Livreur) {
    setEditing(d);
    setForm({
      prenom: d.prenom, nom: d.nom, telephone: d.telephone,
      email: d.email ?? "",
      vehicle_type: d.vehicle_types[0] ?? "MOTO",
      zone: d.zone ?? "",
      statut: d.statut,
    });
    setError(""); setOpen(true);
  }

  function set(field: keyof FormData, value: string | null) {
    setForm(prev => ({ ...prev, [field]: value ?? "" }));
  }

  async function submit() {
    if (!form.prenom.trim() || !form.nom.trim() || !form.telephone.trim()) {
      setError(t("liv_drv_err_required")); return;
    }
    setSaving(true); setError("");
    const payload = {
      prenom: form.prenom.trim(), nom: form.nom.trim(),
      telephone: form.telephone.trim(),
      email: form.email.trim() || null,
      type: "LIVREUR",
      vehicle_types: [form.vehicle_type],
      zone: form.zone.trim() || null,
      statut: form.statut,
    };
    try {
      const url    = editing ? `/api/drivers/${editing.id}` : "/api/drivers";
      const method = editing ? "PATCH" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) { setError(t("loc_err_save")); return; }
      toast.success(editing ? t("liv_drv_toast_updated") : t("liv_drv_toast_added"));
      setOpen(false);
      load();
    } catch {
      setError(t("loc_err_network"));
    } finally {
      setSaving(false);
    }
  }

  async function quickStatusChange(livreur: Livreur, statut: DriverStatus) {
    const r = await fetch(`/api/drivers/${livreur.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statut }),
    });
    if (r.ok) {
      toast.success(t("toast_status_updated"));
      setLivreurs(prev => prev.map(d => d.id === livreur.id ? { ...d, statut } : d));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const r = await fetch(`/api/drivers/${deleteTarget.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success(t("liv_drv_toast_deleted"));
      setLivreurs(prev => prev.filter(d => d.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  }

  return (
    <>
      <DashboardHeader title={t("liv_drv_title")} subtitle={t("liv_drv_subtitle")} />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* Toolbar */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("liv_drv_search")}
              className="pl-9 h-9 text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="overflow-x-auto">
            <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-1 py-1 min-w-max">
              {STATUS_FILTERS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setFilterStatut(value)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                    filterStatut === value
                      ? "bg-blue-600 text-white"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                  <span className="ml-1 opacity-70">
                    {value === "all"
                      ? livreurs.length
                      : livreurs.filter(d => d.statut === value).length}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 flex-shrink-0" onClick={openAdd}>
            <Plus size={14} />
            <span className="hidden sm:inline">{t("liv_drv_add_full")}</span>
            <span className="sm:hidden">{t("btn_add")}</span>
          </Button>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> {t("rec_loading")}
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {filtered.length} {t("liv_drv_count")}
            </p>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.length === 0 && (
                <Card className="border-0 shadow-sm col-span-full">
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    {search || filterStatut !== "all"
                      ? t("liv_drv_empty_filtered")
                      : t("liv_drv_empty_none")}
                  </CardContent>
                </Card>
              )}
              {filtered.map(d => {
                const cfg = STATUS_CONFIG[d.statut];
                const vehicleLabel = d.vehicle_types[0] ? VEHICLE_LABELS[d.vehicle_types[0]] ?? d.vehicle_types[0] : null;
                return (
                  <Card key={d.id} className="border-0 shadow-sm">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                            {d.prenom[0]}{d.nom[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm">{d.prenom} {d.nom}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Phone size={10} /> {d.telephone}
                            </p>
                            {d.zone && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                                <MapPin size={9} /> {d.zone}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <Button
                            variant="ghost" size="icon" className="w-7 h-7"
                            onClick={() => openEdit(d)}
                          >
                            <Pencil size={12} />
                          </Button>
                          <Button
                            variant="ghost" size="icon" className="w-7 h-7 hover:text-red-500"
                            onClick={() => setDeleteTarget(d)}
                          >
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      </div>

                      {/* Stats row */}
                      <div className="flex items-center gap-3 mb-3 text-xs text-muted-foreground">
                        {d.note_moyenne !== null && (
                          <span className="flex items-center gap-1">
                            <Star size={10} className="text-amber-400 fill-amber-400" />
                            {d.note_moyenne.toFixed(1)}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Package size={10} />
                          {d.nb_courses} {t("liv_drv_deliveries_suffix")}
                        </span>
                        {vehicleLabel && (
                          <span className="bg-muted px-2 py-0.5 rounded-full">{vehicleLabel}</span>
                        )}
                      </div>

                      {/* Status selector */}
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", cfg.class)}>
                          {cfg.label}
                        </span>
                        <Select
                          value={d.statut}
                          onValueChange={v => quickStatusChange(d, v as DriverStatus)}
                        >
                          <SelectTrigger className="h-7 text-xs w-auto px-2 border-dashed">
                            <span className="text-xs text-muted-foreground">{t("liv_drv_change")}</span>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DISPONIBLE">{t("liv_drv_status_available")}</SelectItem>
                            <SelectItem value="EN_COURSE">{t("liv_drv_status_delivering")}</SelectItem>
                            <SelectItem value="INDISPONIBLE">{t("liv_drv_status_unavailable")}</SelectItem>
                            <SelectItem value="SUSPENDU">{t("liv_drv_status_suspended")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ─── Dialog Ajout / Édition ──────────────────────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? t("liv_drv_dialog_edit") : t("liv_drv_dialog_add")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("lbl_firstname")} *</Label>
                <Input placeholder="Kouamé" value={form.prenom} onChange={e => set("prenom", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("lbl_lastname")} *</Label>
                <Input placeholder="Bamba" value={form.nom} onChange={e => set("nom", e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t("lbl_phone")} *</Label>
              <Input placeholder="+225 07 00 00 00" value={form.telephone} onChange={e => set("telephone", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("liv_drv_label_email_optional")}</Label>
              <Input type="email" placeholder="livreur@email.com" value={form.email} onChange={e => set("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("liv_drv_label_vehicle_type")}</Label>
              <Select value={form.vehicle_type ?? undefined} onValueChange={v => { if (v != null) set("vehicle_type", v); }}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">
                    {VEHICLE_LABELS[form.vehicle_type] ?? form.vehicle_type}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MOTO">{t("liv_drv_vehicle_moto")}</SelectItem>
                  <SelectItem value="TRICYCLE">{t("liv_drv_vehicle_tricycle")}</SelectItem>
                  <SelectItem value="CAMIONNETTE">{t("liv_drv_vehicle_van")}</SelectItem>
                  <SelectItem value="BERLINE">{t("liv_drv_vehicle_car")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("liv_drv_label_zone_optional")}</Label>
              <div className="relative">
                <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder={t("liv_drv_zone_placeholder")}
                  value={form.zone}
                  onChange={e => set("zone", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t("lbl_status")}</Label>
              <Select value={form.statut} onValueChange={v => set("statut", v as DriverStatus)}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">
                    {STATUS_CONFIG[form.statut].label}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISPONIBLE">{t("liv_drv_status_available")}</SelectItem>
                  <SelectItem value="INDISPONIBLE">{t("liv_drv_status_unavailable")}</SelectItem>
                  <SelectItem value="SUSPENDU">{t("liv_drv_status_suspended")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {error && <p className="text-xs text-red-500 bg-red-50 rounded-lg p-2">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              {t("btn_cancel")}
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={submit} disabled={saving}>
              {saving && <Loader2 size={13} className="animate-spin" />}
              {editing ? t("btn_save") : t("btn_add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── AlertDialog Suppression ─────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("liv_drv_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.prenom} {deleteTarget?.nom} {t("liv_drv_delete_confirm_suffix")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("btn_cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={confirmDelete}>
              {t("btn_delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
