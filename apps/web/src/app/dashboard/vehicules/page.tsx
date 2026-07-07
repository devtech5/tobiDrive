"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Users, Briefcase, Pencil, Power, Trash2, Search, Loader2, Upload, X } from "lucide-react";

type VehicleType = "BERLINE" | "VAN" | "LIMOUSINE" | "MOTO" | "TRICYCLE" | "CAMIONNETTE";

const VEHICLE_EMOJIS: Record<VehicleType, string> = {
  BERLINE: "🚗", VAN: "🚐", LIMOUSINE: "🚙", MOTO: "🏍️", TRICYCLE: "🛺", CAMIONNETTE: "🚚",
};
const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  BERLINE: "Berline", VAN: "Van / Minibus", LIMOUSINE: "SUV / Limousine",
  MOTO: "Moto 2 roues", TRICYCLE: "Tricycle", CAMIONNETTE: "Camionnette",
};

type Vehicle = {
  id: string;
  nom: string;
  type: VehicleType;
  passagers: number | null;
  bagages: number | null;
  tarif_base: number;
  tarif_km: number | null;
  tarif_minimum: number | null;
  actif: boolean;
  module: string;
  photos: string[];
};

type FormData = {
  nom: string;
  type: VehicleType;
  passagers: string;
  bagages: string;
  tarif_base: string;
  tarif_km: string;
  tarif_minimum: string;
  actif: boolean;
  photo: string;
};

const EMPTY_FORM: FormData = {
  nom: "", type: "BERLINE", passagers: "4", bagages: "3",
  tarif_base: "", tarif_km: "", tarif_minimum: "", actif: true, photo: "",
};

function toForm(v: Vehicle): FormData {
  return {
    nom: v.nom, type: v.type,
    passagers: String(v.passagers ?? ""),
    bagages: String(v.bagages ?? ""),
    tarif_base: String(v.tarif_base),
    tarif_km: String(v.tarif_km ?? ""),
    tarif_minimum: String(v.tarif_minimum ?? ""),
    actif: v.actif,
    photo: v.photos?.[0] ?? "",
  };
}

function calcPreview(f: FormData): number {
  const base = parseFloat(f.tarif_base) || 0;
  const km = parseFloat(f.tarif_km) || 0;
  const min = parseFloat(f.tarif_minimum) || 0;
  return Math.max(base + 10 * km, min);
}

export default function VehiculesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: storeData } = useStore();
  const { t } = useLang();
  const devise = storeData.settings.devise || "XOF";
  const [search, setSearch] = useState("");
  const [filterActif, setFilterActif] = useState<"all" | "actif" | "inactif">("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [error, setError] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      const r = await fetch("/api/vehicles");
      if (r.ok) setVehicles(await r.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let list = vehicles;
    if (filterActif === "actif") list = list.filter(v => v.actif);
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

  function openAdd() {
    setEditing(null); setForm(EMPTY_FORM); setError(""); setOpen(true);
  }
  function openEdit(v: Vehicle) {
    setEditing(v); setForm(toForm(v)); setError(""); setOpen(true);
  }
  function set(field: keyof FormData, value: string | boolean) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handlePhotoUpload(file: File) {
    setPhotoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/vehicles/upload-photo", { method: "POST", body: fd });
      const json = await r.json();
      if (!r.ok) throw new Error(json.error ?? "Erreur upload");
      set("photo", json.url);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erreur upload photo");
    } finally {
      setPhotoUploading(false);
    }
  }

  async function submit() {
    if (!form.nom.trim() || !form.tarif_base) {
      setError("Nom et tarif de base sont obligatoires."); return;
    }
    setSaving(true);
    setError("");
    const payload = {
      nom: form.nom.trim(),
      type: form.type,
      module: "VTC",
      passagers: parseInt(form.passagers) || null,
      bagages: parseInt(form.bagages) || null,
      tarif_base: parseFloat(form.tarif_base) || 0,
      tarif_km: parseFloat(form.tarif_km) || null,
      tarif_minimum: parseFloat(form.tarif_minimum) || null,
      photos: form.photo ? [form.photo] : [],
      actif: form.actif,
    };
    try {
      const url = editing ? `/api/vehicles/${editing.id}` : "/api/vehicles";
      const method = editing ? "PATCH" : "POST";
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!r.ok) { setError("Erreur lors de l'enregistrement."); return; }
      toast.success(editing ? t("veh_updated") : t("veh_created"));
      setOpen(false);
      load();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActif(v: Vehicle) {
    const r = await fetch(`/api/vehicles/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actif: !v.actif }),
    });
    if (r.ok) {
      toast.success(v.actif ? t("veh_deactivated") : t("veh_activated"));
      setVehicles(prev => prev.map(x => x.id === v.id ? { ...x, actif: !v.actif } : x));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const r = await fetch(`/api/vehicles/${deleteTarget.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success(t("veh_deleted"));
      setVehicles(prev => prev.filter(x => x.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  }

  return (
    <>
      <DashboardHeader title={t("title_vehicules")} subtitle={t("sub_vehicules")} />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t("veh_search_placeholder")} className="pl-9 h-9 text-sm" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-1 py-1">
            {(["all", "actif", "inactif"] as const).map(v => (
              <button key={v} onClick={() => setFilterActif(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${filterActif === v ? "bg-blue-600 text-white" : "text-muted-foreground hover:text-foreground"}`}>
                {v === "all" ? "Tous" : v === "actif" ? "Actifs" : "Inactifs"}
                <span className="ml-1 opacity-70">
                  {v === "all" ? vehicles.length : vehicles.filter(x => v === "actif" ? x.actif : !x.actif).length}
                </span>
              </button>
            ))}
          </div>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 flex-shrink-0" onClick={openAdd}>
            <Plus size={14} /> <span className="hidden sm:inline">{t("veh_new")}</span><span className="sm:hidden">{t("btn_add")}</span>
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> Chargement…
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{filtered.length} véhicule{filtered.length > 1 ? "s" : ""}</p>
            <div className="grid gap-4">
              {filtered.length === 0 && (
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    {search || filterActif !== "all" ? t("veh_no_results") : t("empty_vehicles")}
                  </CardContent>
                </Card>
              )}
              {filtered.map(v => (
                <Card key={v.id} className={`border-0 shadow-sm transition-opacity ${!v.actif ? "opacity-60" : ""}`}>
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-muted flex items-center justify-center text-xl sm:text-2xl flex-shrink-0">
                          {VEHICLE_EMOJIS[v.type]}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <h3 className="font-semibold text-foreground text-sm sm:text-base">{v.nom}</h3>
                            <span className="text-xs text-muted-foreground hidden sm:inline">({VEHICLE_TYPE_LABELS[v.type]})</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${v.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                              {v.actif ? "Actif" : "Inactif"}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                            {v.passagers && <span className="flex items-center gap-1"><Users size={12} /> {v.passagers} pass.</span>}
                            {v.bagages !== null && <span className="flex items-center gap-1"><Briefcase size={12} /> {v.bagages} bag.</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button variant="outline" size="icon" className="w-8 h-8" onClick={() => openEdit(v)} title="Modifier">
                          <Pencil size={13} />
                        </Button>
                        <Button
                          variant="outline" size="icon" className={`w-8 h-8 ${v.actif ? "text-amber-500 border-amber-200 hover:bg-amber-50" : ""}`}
                          onClick={() => toggleActif(v)} title={v.actif ? "Désactiver" : "Activer"}
                        >
                          <Power size={13} />
                        </Button>
                        <Button variant="outline" size="icon" className="w-8 h-8 text-muted-foreground hover:text-red-500 hover:border-red-200" onClick={() => setDeleteTarget(v)} title="Supprimer">
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </div>
                    <div className="flex gap-3 sm:gap-6 pt-2 border-t border-border/50 overflow-x-auto">
                      <div className="flex-shrink-0">
                        <p className="text-xs text-muted-foreground">Base</p>
                        <p className="text-sm font-semibold whitespace-nowrap">{v.tarif_base.toLocaleString()} {devise}</p>
                      </div>
                      {v.tarif_km !== null && (
                        <div className="flex-shrink-0">
                          <p className="text-xs text-muted-foreground">/ km</p>
                          <p className="text-sm font-semibold whitespace-nowrap">{v.tarif_km.toLocaleString()} {devise}</p>
                        </div>
                      )}
                      {v.tarif_minimum !== null && (
                        <div className="flex-shrink-0">
                          <p className="text-xs text-muted-foreground">Min.</p>
                          <p className="text-sm font-semibold whitespace-nowrap">{v.tarif_minimum.toLocaleString()} {devise}</p>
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

      {/* Dialog Ajout / Édition */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier le véhicule" : "Ajouter un véhicule"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Photo du véhicule</Label>
              <div className="flex items-center gap-3">
                <div
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-border bg-muted/30 flex items-center justify-center overflow-hidden cursor-pointer hover:border-blue-400 transition-colors relative flex-shrink-0"
                  onClick={() => photoInputRef.current?.click()}
                >
                  {form.photo ? (
                    <img src={form.photo} alt="Véhicule" className="w-full h-full object-cover" />
                  ) : (
                    <Upload size={18} className="text-muted-foreground" />
                  )}
                  {photoUploading && (
                    <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                      <Loader2 size={16} className="animate-spin text-blue-500" />
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-7 px-2 w-fit"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={photoUploading}
                  >
                    <Upload size={11} className="mr-1" />
                    {form.photo ? "Changer" : "Ajouter une image"}
                  </Button>
                  {form.photo && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs h-7 px-2 w-fit text-red-500 hover:text-red-600"
                      onClick={() => set("photo", "")}
                    >
                      <X size={11} className="mr-1" /> Retirer
                    </Button>
                  )}
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) handlePhotoUpload(file);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Nom du véhicule *</Label>
              <Input placeholder="ex. Berline Executive" value={form.nom} onChange={e => set("nom", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Type *</Label>
              <Select value={form.type} onValueChange={v => set("type", v as VehicleType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map(t => (
                    <SelectItem key={t} value={t}>{VEHICLE_EMOJIS[t]} {VEHICLE_TYPE_LABELS[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Passagers max</Label>
                <Input type="number" min={1} value={form.passagers} onChange={e => set("passagers", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Bagages max</Label>
                <Input type="number" min={0} value={form.bagages} onChange={e => set("bagages", e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Tarif de base ({devise}) *</Label>
                <Input type="number" min={0} placeholder="2000" value={form.tarif_base} onChange={e => set("tarif_base", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Tarif / km ({devise})</Label>
                <Input type="number" min={0} placeholder="500" value={form.tarif_km} onChange={e => set("tarif_km", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Tarif minimum ({devise})</Label>
                <Input type="number" min={0} placeholder="3000" value={form.tarif_minimum} onChange={e => set("tarif_minimum", e.target.value)} />
              </div>
            </div>
            {(form.tarif_base || form.tarif_km) && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-700">
                <span className="font-medium">Exemple pour 10 km :</span>{" "}
                {calcPreview(form).toLocaleString()} {devise}
                {parseFloat(form.tarif_minimum) > 0 && parseFloat(form.tarif_base) + 10 * parseFloat(form.tarif_km) < parseFloat(form.tarif_minimum)
                  ? " (tarif minimum appliqué)" : ""}
              </div>
            )}
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="text-sm font-medium">Véhicule actif</p>
                <p className="text-xs text-muted-foreground">Visible dans le widget de réservation</p>
              </div>
              <Switch checked={form.actif} onCheckedChange={v => set("actif", v)} />
            </div>
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Annuler</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={submit} disabled={saving}>
              {saving && <Loader2 size={13} className="animate-spin" />}
              {editing ? "Enregistrer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Suppression */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("veh_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.nom} — {t("veh_delete_confirm_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("btn_cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={confirmDelete}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
