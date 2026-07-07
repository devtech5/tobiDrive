"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Plus, Pencil, Power, Trash2, Search, Loader2, Car, Users, Key, Calendar,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

type VehicleType = "BERLINE" | "VAN" | "LIMOUSINE";

interface LocationVehicle {
  id: string;
  nom: string;
  type: VehicleType;
  passagers: number | null;
  photos: string[];
  prix_jour: number | null;
  prix_semaine: number | null;
  caution: number | null;
  km_inclus: number | null;
  supplement_km: number | null;
  actif: boolean;
  module: string;
}

type FormData = {
  nom: string;
  type: VehicleType;
  passagers: string;
  prix_jour: string;
  prix_semaine: string;
  caution: string;
  km_inclus: string;
  supplement_km: string;
  actif: boolean;
};

const EMPTY_FORM: FormData = {
  nom: "", type: "BERLINE", passagers: "5",
  prix_jour: "", prix_semaine: "", caution: "",
  km_inclus: "", supplement_km: "", actif: true,
};

const VEHICLE_EMOJIS: Record<VehicleType, string> = {
  BERLINE: "🚗", VAN: "🚐", LIMOUSINE: "🚙",
};

function toForm(v: LocationVehicle): FormData {
  return {
    nom: v.nom,
    type: v.type,
    passagers: String(v.passagers ?? ""),
    prix_jour: String(v.prix_jour ?? ""),
    prix_semaine: String(v.prix_semaine ?? ""),
    caution: String(v.caution ?? ""),
    km_inclus: String(v.km_inclus ?? ""),
    supplement_km: String(v.supplement_km ?? ""),
    actif: v.actif,
  };
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function LocationVehiculesPage() {
  const { data: storeData } = useStore();
  const { t } = useLang();
  const devise = storeData.settings.devise || "XOF";
  const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
    BERLINE: t("loc_veh_type_berline"), VAN: t("loc_veh_type_van"), LIMOUSINE: t("loc_veh_type_limousine"),
  };

  const [vehicles, setVehicles] = useState<LocationVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterActif, setFilterActif] = useState<"all" | "actif" | "inactif">("all");

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<LocationVehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LocationVehicle | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/vehicles");
      if (r.ok) {
        const all = await r.json();
        setVehicles(all.filter((v: LocationVehicle) => v.module === "LOCATION"));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let list = vehicles;
    if (filterActif === "actif")   list = list.filter(v => v.actif);
    if (filterActif === "inactif") list = list.filter(v => !v.actif);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(v =>
        v.nom.toLowerCase().includes(q) ||
        VEHICLE_TYPE_LABELS[v.type].toLowerCase().includes(q)
      );
    }
    return list;
  }, [vehicles, search, filterActif]);

  function set(field: keyof FormData, value: string | boolean) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function openAdd() {
    setEditing(null); setForm(EMPTY_FORM); setError(""); setOpen(true);
  }

  function openEdit(v: LocationVehicle) {
    setEditing(v); setForm(toForm(v)); setError(""); setOpen(true);
  }

  async function submit() {
    if (!form.nom.trim()) { setError(t("loc_veh_err_name")); return; }
    if (!form.prix_jour)  { setError(t("loc_veh_err_price"));   return; }

    setSaving(true);
    setError("");
    const payload = {
      nom:          form.nom.trim(),
      type:         form.type,
      module:       "LOCATION",
      passagers:    parseInt(form.passagers)    || null,
      prix_jour:    parseFloat(form.prix_jour)  || null,
      prix_semaine: parseFloat(form.prix_semaine) || null,
      caution:      parseFloat(form.caution)    || null,
      km_inclus:    parseInt(form.km_inclus)    || null,
      supplement_km: parseFloat(form.supplement_km) || null,
      actif:        form.actif,
      tarif_base:   0,
    };

    try {
      const url    = editing ? `/api/vehicles/${editing.id}` : "/api/vehicles";
      const method = editing ? "PATCH" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) { setError(t("loc_err_save")); return; }
      toast.success(editing ? t("loc_veh_toast_updated") : t("loc_veh_toast_added"));
      setOpen(false);
      load();
    } catch {
      setError(t("loc_err_network"));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActif(v: LocationVehicle) {
    const r = await fetch(`/api/vehicles/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actif: !v.actif }),
    });
    if (r.ok) {
      toast.success(v.actif ? t("loc_veh_toast_disabled") : t("loc_veh_toast_enabled"));
      setVehicles(prev => prev.map(x => x.id === v.id ? { ...x, actif: !v.actif } : x));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const r = await fetch(`/api/vehicles/${deleteTarget.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success(t("loc_veh_toast_deleted"));
      setVehicles(prev => prev.filter(x => x.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  }

  return (
    <>
      <DashboardHeader title={t("loc_veh_title")} subtitle={t("loc_veh_subtitle")} />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("loc_veh_search")}
              className="pl-9 h-9 text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-1 py-1">
            {(["all", "actif", "inactif"] as const).map(v => (
              <button
                key={v}
                onClick={() => setFilterActif(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${filterActif === v ? "bg-blue-600 text-white" : "text-muted-foreground hover:text-foreground"}`}
              >
                {v === "all" ? t("flt_all") : v === "actif" ? t("flt_active") : t("flt_inactive")}
                <span className="ml-1 opacity-70">
                  {v === "all" ? vehicles.length : vehicles.filter(x => v === "actif" ? x.actif : !x.actif).length}
                </span>
              </button>
            ))}
          </div>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 flex-shrink-0" onClick={openAdd}>
            <Plus size={14} />
            <span className="hidden sm:inline">{t("loc_veh_add_full")}</span>
            <span className="sm:hidden">{t("btn_add")}</span>
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> {t("rec_loading")}
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {filtered.length} {t("loc_veh_count")}
            </p>

            <div className="grid gap-4">
              {filtered.length === 0 && (
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-10 text-center">
                    <Car size={32} className="mx-auto text-muted-foreground/40 mb-3" />
                    <p className="text-sm font-medium text-muted-foreground">
                      {search || filterActif !== "all"
                        ? t("loc_veh_empty_filtered")
                        : t("loc_veh_empty_none")}
                    </p>
                  </CardContent>
                </Card>
              )}

              {filtered.map(v => (
                <Card key={v.id} className={`border-0 shadow-sm transition-opacity ${!v.actif ? "opacity-60" : ""}`}>
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-3">
                        {/* Photo ou placeholder */}
                        <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center text-2xl flex-shrink-0 overflow-hidden">
                          {v.photos?.[0]
                            ? <img src={v.photos[0]} alt={v.nom} className="w-full h-full object-cover rounded-xl" />
                            : VEHICLE_EMOJIS[v.type]}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <h3 className="font-semibold text-sm sm:text-base">{v.nom}</h3>
                            <span className="text-xs text-muted-foreground hidden sm:inline">
                              ({VEHICLE_TYPE_LABELS[v.type]})
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${v.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                              {v.actif ? t("lbl_active") : t("lbl_inactive")}
                            </span>
                          </div>
                          {v.passagers && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Users size={11} /> {v.passagers} {t("loc_veh_seats_suffix")}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button variant="outline" size="icon" className="w-8 h-8" onClick={() => openEdit(v)} title={t("btn_edit")}>
                          <Pencil size={13} />
                        </Button>
                        <Button
                          variant="outline" size="icon"
                          className={`w-8 h-8 ${v.actif ? "text-amber-500 border-amber-200 hover:bg-amber-50" : ""}`}
                          onClick={() => toggleActif(v)}
                          title={v.actif ? t("btn_deactivate") : t("btn_activate")}
                        >
                          <Power size={13} />
                        </Button>
                        <Button
                          variant="outline" size="icon"
                          className="w-8 h-8 text-muted-foreground hover:text-red-500 hover:border-red-200"
                          onClick={() => setDeleteTarget(v)}
                          title={t("btn_delete")}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </div>

                    {/* Tarifs */}
                    <div className="flex flex-wrap gap-4 pt-3 border-t border-border/50">
                      {v.prix_jour !== null && (
                        <div>
                          <p className="text-xs text-muted-foreground">{t("loc_veh_per_day")}</p>
                          <p className="text-sm font-semibold whitespace-nowrap">
                            {v.prix_jour.toLocaleString()} {devise}
                          </p>
                        </div>
                      )}
                      {v.prix_semaine !== null && (
                        <div>
                          <p className="text-xs text-muted-foreground">{t("loc_veh_per_week")}</p>
                          <p className="text-sm font-semibold whitespace-nowrap">
                            {v.prix_semaine.toLocaleString()} {devise}
                          </p>
                        </div>
                      )}
                      {v.caution !== null && (
                        <div>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Key size={10} /> {t("loc_veh_deposit")}
                          </p>
                          <p className="text-sm font-semibold whitespace-nowrap">
                            {v.caution.toLocaleString()} {devise}
                          </p>
                        </div>
                      )}
                      {v.km_inclus !== null && (
                        <div>
                          <p className="text-xs text-muted-foreground">{t("loc_veh_km_included")}</p>
                          <p className="text-sm font-semibold">{v.km_inclus} km</p>
                        </div>
                      )}
                      {v.supplement_km !== null && (
                        <div>
                          <p className="text-xs text-muted-foreground">{t("loc_veh_extra_km")}</p>
                          <p className="text-sm font-semibold whitespace-nowrap">
                            +{v.supplement_km.toLocaleString()} {devise}/km
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ─── Dialog Ajout / Édition ─────────────────────────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("loc_veh_dialog_edit") : t("loc_veh_dialog_add")}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Nom */}
            <div className="space-y-1.5">
              <Label>{t("loc_veh_label_name")}</Label>
              <Input
                placeholder={t("loc_veh_name_placeholder")}
                value={form.nom}
                onChange={e => set("nom", e.target.value)}
              />
            </div>

            {/* Type */}
            <div className="space-y-1.5">
              <Label>{t("loc_veh_label_type")}</Label>
              <Select value={form.type} onValueChange={v => set("type", v as VehicleType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map(tk => (
                    <SelectItem key={tk} value={tk}>
                      {VEHICLE_EMOJIS[tk]} {VEHICLE_TYPE_LABELS[tk]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Places */}
            <div className="space-y-1.5">
              <Label>{t("loc_veh_label_seats")}</Label>
              <Input
                type="number" min={1}
                value={form.passagers}
                onChange={e => set("passagers", e.target.value)}
              />
            </div>

            {/* Tarifs */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                {t("loc_veh_pricing_title")}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t("loc_veh_label_price_day", { devise })}</Label>
                  <Input
                    type="number" min={0} placeholder="ex. 25000"
                    value={form.prix_jour}
                    onChange={e => set("prix_jour", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("loc_veh_label_price_week", { devise })}</Label>
                  <Input
                    type="number" min={0} placeholder="ex. 150000"
                    value={form.prix_semaine}
                    onChange={e => set("prix_semaine", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("loc_veh_label_deposit", { devise })}</Label>
                  <Input
                    type="number" min={0} placeholder="ex. 100000"
                    value={form.caution}
                    onChange={e => set("caution", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("loc_veh_label_km_included")}</Label>
                  <Input
                    type="number" min={0} placeholder="ex. 200"
                    value={form.km_inclus}
                    onChange={e => set("km_inclus", e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5 mt-3">
                <Label>{t("loc_veh_label_extra_km", { devise })}</Label>
                <Input
                  type="number" min={0} placeholder="ex. 150"
                  value={form.supplement_km}
                  onChange={e => set("supplement_km", e.target.value)}
                />
              </div>
            </div>

            {/* Exemple calcul */}
            {form.prix_jour && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-700">
                <span className="font-medium">{t("loc_veh_example_prefix")}</span>{" "}
                {(parseFloat(form.prix_jour) * 3).toLocaleString()} {devise}
                {form.caution && (
                  <span className="text-blue-500">
                    {" "}+ {parseFloat(form.caution).toLocaleString()} {devise} {t("loc_veh_example_deposit_suffix")}
                  </span>
                )}
              </div>
            )}

            {/* Actif */}
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="text-sm font-medium">{t("loc_veh_active_toggle_label")}</p>
                <p className="text-xs text-muted-foreground">{t("loc_veh_active_toggle_desc")}</p>
              </div>
              <Switch checked={form.actif} onCheckedChange={v => set("actif", v)} />
            </div>

            {error && <p className="text-xs text-red-500 bg-red-50 rounded-lg p-2">{error}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>{t("btn_cancel")}</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={submit} disabled={saving}>
              {saving && <Loader2 size={13} className="animate-spin" />}
              {editing ? t("btn_save") : t("btn_add")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── AlertDialog Suppression ──────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("loc_veh_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.nom}</strong> {t("loc_veh_delete_confirm_desc")}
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
