"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { useGoogleMaps } from "@/hooks/useGoogleMaps";
import { PlacesInput } from "@/components/ui/PlacesInput";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ArrowLeft, Loader2, Upload, X, Trash2, Plus, Pencil, Power, ArrowRight, ArrowLeftRight } from "lucide-react";

type VehicleType = "BERLINE" | "VAN" | "LIMOUSINE" | "MOTO" | "TRICYCLE" | "CAMIONNETTE";
type ForfaitSens = "ONE_WAY" | "BOTH";

const VEHICLE_EMOJIS: Record<VehicleType, string> = {
  BERLINE: "🚗", VAN: "🚐", LIMOUSINE: "🚙", MOTO: "🏍️", TRICYCLE: "🛺", CAMIONNETTE: "🚚",
};

function getVehicleTypeLabels(t: (key: TKey) => string): Record<VehicleType, string> {
  return {
    BERLINE: t("loc_veh_type_berline"), VAN: t("loc_veh_type_van"), LIMOUSINE: t("loc_veh_type_limousine"),
    MOTO: t("mkd_vehicle_moto"), TRICYCLE: t("mkd_vehicle_tricycle"), CAMIONNETTE: t("mkd_vehicle_camion"),
  };
}

type Vehicle = {
  id: string;
  nom: string;
  type: VehicleType;
  passagers: number | null;
  bagages: number | null;
  tarif_km: number | null;
  actif: boolean;
  photos: string[];
};

type FormData = {
  nom: string;
  type: VehicleType;
  passagers: string;
  bagages: string;
  tarif_km: string;
  actif: boolean;
  photo: string;
};

const EMPTY_FORM: FormData = {
  nom: "", type: "BERLINE", passagers: "4", bagages: "3",
  tarif_km: "", actif: true, photo: "",
};

function toForm(v: Vehicle): FormData {
  return {
    nom: v.nom, type: v.type,
    passagers: String(v.passagers ?? ""),
    bagages: String(v.bagages ?? ""),
    tarif_km: String(v.tarif_km ?? ""),
    actif: v.actif,
    photo: v.photos?.[0] ?? "",
  };
}

// ─── Forfaits (trajets à prix fixe) ────────────────────────────────────────────

interface ForfaitRow {
  id: string;
  nom: string;
  depart: string;
  depart_lat: number;
  depart_lng: number;
  arrivee: string;
  arrivee_lat: number;
  arrivee_lng: number;
  prix: number;
  sens: ForfaitSens;
  actif: boolean;
  rayon_km: number;
  isStaged?: boolean;
}

type ForfaitFormData = {
  depart: string;
  depart_coords: { lat: number; lng: number } | null;
  arrivee: string;
  arrivee_coords: { lat: number; lng: number } | null;
  prix: string;
  sens: ForfaitSens;
  actif: boolean;
  rayon_km: string;
};

const EMPTY_FORFAIT_FORM: ForfaitFormData = {
  depart: "", depart_coords: null,
  arrivee: "", arrivee_coords: null,
  prix: "", sens: "ONE_WAY", actif: true,
  rayon_km: "1.5",
};

function forfaitToForm(f: ForfaitRow): ForfaitFormData {
  return {
    depart: f.depart, depart_coords: { lat: f.depart_lat, lng: f.depart_lng },
    arrivee: f.arrivee, arrivee_coords: { lat: f.arrivee_lat, lng: f.arrivee_lng },
    prix: String(f.prix), sens: f.sens, actif: f.actif,
    rayon_km: String(f.rayon_km),
  };
}

function ForfaitEditor({
  form, onChange, onSave, onCancel, isLoaded, t, error, saveLabel, devise,
}: {
  form: ForfaitFormData;
  onChange: (f: ForfaitFormData) => void;
  onSave: () => void;
  onCancel: () => void;
  isLoaded: boolean;
  t: (key: TKey, params?: Record<string, string | number>) => string;
  error: string;
  saveLabel: string;
  devise: string;
}) {
  function set<K extends keyof ForfaitFormData>(field: K, value: ForfaitFormData[K]) {
    onChange({ ...form, [field]: value });
  }

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
      <div className="space-y-1.5">
        <Label>{t("veh_forf_depart_label")}</Label>
        <PlacesInput
          value={form.depart}
          onChange={(adresse, coords) => onChange({ ...form, depart: adresse, depart_coords: coords ?? form.depart_coords })}
          placeholder="ex. Aéroport FHB, Abidjan"
          icon="navigation"
          isLoaded={isLoaded}
        />
      </div>
      <div className="space-y-1.5">
        <Label>{t("veh_forf_arrivee_label")}</Label>
        <PlacesInput
          value={form.arrivee}
          onChange={(adresse, coords) => onChange({ ...form, arrivee: adresse, arrivee_coords: coords ?? form.arrivee_coords })}
          placeholder="ex. Plateau, Abidjan"
          icon="pin"
          isLoaded={isLoaded}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>{t("veh_forf_amount_label", { devise })}</Label>
          <Input type="number" min={0} placeholder="8000" value={form.prix} onChange={e => set("prix", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("veh_forf_sens_label")}</Label>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => set("sens", "ONE_WAY")}
              className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg border text-xs transition-colors ${form.sens === "ONE_WAY" ? "border-blue-500 bg-blue-100 text-blue-700" : "border-border hover:bg-muted/40"}`}>
              <ArrowRight size={12} /> {t("mkv_demo_oneway")}
            </button>
            <button type="button" onClick={() => set("sens", "BOTH")}
              className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg border text-xs transition-colors ${form.sens === "BOTH" ? "border-blue-500 bg-blue-100 text-blue-700" : "border-border hover:bg-muted/40"}`}>
              <ArrowLeftRight size={12} /> {t("veh_forf_sens_both")}
            </button>
          </div>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t("veh_forf_rayon_label")}</Label>
        <Input type="number" min={0.1} step={0.1} placeholder="1.5" value={form.rayon_km} onChange={e => set("rayon_km", e.target.value)} />
        <p className="text-[11px] text-muted-foreground">{t("veh_forf_rayon_hint")}</p>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-border bg-white p-2.5">
        <p className="text-xs font-medium">{t("loc_veh_active_toggle_label")}</p>
        <Switch checked={form.actif} onCheckedChange={v => set("actif", v)} />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <div className="flex items-center justify-end gap-2 pt-1">
        <Button size="sm" variant="outline" onClick={onCancel}>{t("btn_cancel")}</Button>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={onSave}>{saveLabel}</Button>
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export function VehicleForm({ vehicleId }: { vehicleId?: string }) {
  const router = useRouter();
  const { t } = useLang();
  const { data: storeData } = useStore();
  const { isLoaded: mapsLoaded } = useGoogleMaps();
  const devise = storeData.settings.devise || "XOF";
  const VEHICLE_TYPE_LABELS = getVehicleTypeLabels(t);

  const [loading, setLoading] = useState(!!vehicleId);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [vehicleName, setVehicleName] = useState("");
  const [error, setError] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [forfaits, setForfaits] = useState<ForfaitRow[]>([]);
  const [forfaitEditor, setForfaitEditor] = useState<{ id: string | null; form: ForfaitFormData } | null>(null);
  const [forfaitError, setForfaitError] = useState("");
  const [deleteForfaitTarget, setDeleteForfaitTarget] = useState<ForfaitRow | null>(null);

  useEffect(() => {
    if (!vehicleId) return;
    fetch(`/api/vehicles/${vehicleId}`)
      .then(r => r.ok ? r.json() : null)
      .then((v: Vehicle | null) => {
        if (!v) { setNotFound(true); return; }
        setForm(toForm(v));
        setVehicleName(v.nom);
      })
      .finally(() => setLoading(false));

    fetch("/api/forfaits")
      .then(r => r.ok ? r.json() : [])
      .then((all: (ForfaitRow & { vehicle_id: string | null })[]) => setForfaits(all.filter(f => f.vehicle_id === vehicleId)))
      .catch(() => {});
  }, [vehicleId]);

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
      if (!r.ok) throw new Error(json.error ?? t("ob_upload_error"));
      set("photo", json.url);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : t("ob_upload_error"));
    } finally {
      setPhotoUploading(false);
    }
  }

  function calcPreview(f: FormData): number {
    return Math.round((parseFloat(f.tarif_km) || 0) * 10);
  }

  // ── Forfaits ──────────────────────────────────────────────────────────────

  function openAddForfait() {
    setForfaitError("");
    setForfaitEditor({ id: null, form: EMPTY_FORFAIT_FORM });
  }
  function openEditForfait(f: ForfaitRow) {
    setForfaitError("");
    setForfaitEditor({ id: f.id, form: forfaitToForm(f) });
  }

  async function saveForfait() {
    if (!forfaitEditor) return;
    const f = forfaitEditor.form;
    if (!f.depart.trim() || !f.arrivee.trim() || !f.depart_coords || !f.arrivee_coords || !f.prix) {
      setForfaitError(t("veh_forf_err_required")); return;
    }
    const nom = `${f.depart.trim()} → ${f.arrivee.trim()}`;
    // Un forfait est déjà persisté seulement s'il a un id réel (ni null, ni temporaire "tmp-...").
    const isPersisted = forfaitEditor.id !== null && !forfaitEditor.id.startsWith("tmp-");
    const row: ForfaitRow = {
      id: forfaitEditor.id ?? `tmp-${Date.now()}`,
      nom,
      depart: f.depart.trim(), depart_lat: f.depart_coords.lat, depart_lng: f.depart_coords.lng,
      arrivee: f.arrivee.trim(), arrivee_lat: f.arrivee_coords.lat, arrivee_lng: f.arrivee_coords.lng,
      prix: parseFloat(f.prix) || 0,
      sens: f.sens,
      actif: f.actif,
      rayon_km: parseFloat(f.rayon_km) || 1.5,
      isStaged: !vehicleId,
    };

    if (vehicleId && isPersisted) {
      // Forfait déjà en base — mise à jour immédiate
      const r = await fetch(`/api/forfaits/${row.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: row.nom, depart: row.depart, arrivee: row.arrivee, depart_lat: row.depart_lat, depart_lng: row.depart_lng, arrivee_lat: row.arrivee_lat, arrivee_lng: row.arrivee_lng, prix: row.prix, sens: row.sens, actif: row.actif, rayon_km: row.rayon_km }),
      });
      if (!r.ok) { const j = await r.json().catch(() => null); setForfaitError(j?.error ?? t("loc_err_save")); return; }
      toast.success(t("forf_updated"));
    } else if (vehicleId && !isPersisted) {
      // Véhicule déjà existant, nouveau forfait (ou forfait encore en attente) — création immédiate
      const r = await fetch("/api/forfaits", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: row.nom, depart: row.depart, arrivee: row.arrivee, depart_lat: row.depart_lat, depart_lng: row.depart_lng, arrivee_lat: row.arrivee_lat, arrivee_lng: row.arrivee_lng, vehicle_id: vehicleId, prix: row.prix, sens: row.sens, actif: row.actif, rayon_km: row.rayon_km, devise }),
      });
      if (!r.ok) { const j = await r.json().catch(() => null); setForfaitError(j?.error ?? t("loc_err_save")); return; }
      const created = await r.json();
      row.id = created.id;
      row.isStaged = false;
      toast.success(t("forf_created"));
    }
    // sinon (pas encore de vehicleId) : reste en mémoire, sera créé après l'enregistrement du véhicule

    setForfaits(prev => {
      const exists = prev.some(x => x.id === forfaitEditor.id);
      if (exists && forfaitEditor.id) return prev.map(x => x.id === forfaitEditor.id ? row : x);
      return [...prev, row];
    });
    setForfaitEditor(null);
  }

  async function toggleForfaitActif(f: ForfaitRow) {
    const next = { ...f, actif: !f.actif };
    setForfaits(prev => prev.map(x => x.id === f.id ? next : x));
    if (!f.isStaged) {
      await fetch(`/api/forfaits/${f.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actif: next.actif }) });
    }
  }

  async function confirmDeleteForfait() {
    if (!deleteForfaitTarget) return;
    if (!deleteForfaitTarget.isStaged) {
      await fetch(`/api/forfaits/${deleteForfaitTarget.id}`, { method: "DELETE" });
      toast.success(t("forf_deleted"));
    }
    setForfaits(prev => prev.filter(x => x.id !== deleteForfaitTarget.id));
    setDeleteForfaitTarget(null);
  }

  // ── Véhicule ──────────────────────────────────────────────────────────────

  async function submit() {
    if (!form.nom.trim() || !form.tarif_km) {
      setError(t("veh_err_required")); return;
    }
    setSaving(true);
    setError("");
    const payload = {
      nom: form.nom.trim(),
      type: form.type,
      module: "VTC",
      passagers: parseInt(form.passagers) || null,
      bagages: parseInt(form.bagages) || null,
      tarif_km: parseFloat(form.tarif_km) || null,
      photos: form.photo ? [form.photo] : [],
      actif: form.actif,
    };
    try {
      const url = vehicleId ? `/api/vehicles/${vehicleId}` : "/api/vehicles";
      const method = vehicleId ? "PATCH" : "POST";
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!r.ok) { setError(t("loc_err_save")); return; }

      // Création des forfaits mis en attente (mode création uniquement)
      if (!vehicleId) {
        const created = await r.json();
        const staged = forfaits.filter(f => f.isStaged);
        for (const f of staged) {
          await fetch("/api/forfaits", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nom: f.nom, depart: f.depart, arrivee: f.arrivee, depart_lat: f.depart_lat, depart_lng: f.depart_lng, arrivee_lat: f.arrivee_lat, arrivee_lng: f.arrivee_lng, vehicle_id: created.id, prix: f.prix, sens: f.sens, actif: f.actif, rayon_km: f.rayon_km, devise }),
          }).catch(() => {});
        }
      }

      toast.success(vehicleId ? t("veh_updated") : t("veh_created"));
      router.push("/dashboard/vehicules");
    } catch {
      setError(t("loc_err_network"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!vehicleId) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/vehicles/${vehicleId}`, { method: "DELETE" });
      if (r.ok) {
        toast.success(t("veh_deleted"));
        router.push("/dashboard/vehicules");
      }
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
        <Loader2 size={18} className="animate-spin" /> {t("rec_loading")}
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="p-6 space-y-4">
        <p className="text-sm text-muted-foreground">{t("veh_not_found")}</p>
        <Link href="/dashboard/vehicules" className="text-sm text-blue-600 hover:underline flex items-center gap-1.5">
          <ArrowLeft size={14} /> {t("veh_back_to_list")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 sm:p-6 max-w-2xl mx-auto w-full space-y-4">
      <Link href="/dashboard/vehicules" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 w-fit">
        <ArrowLeft size={14} /> {t("veh_back_to_list")}
      </Link>

      <h1 className="text-xl font-bold text-foreground">
        {vehicleId ? t("veh_page_title_edit", { nom: vehicleName }) : t("veh_page_title_add")}
      </h1>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-6 space-y-6">
          {/* ── Photo ── */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{t("veh_section_photo")}</p>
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
                <Button size="sm" variant="outline" className="text-xs h-7 px-2 w-fit" onClick={() => photoInputRef.current?.click()} disabled={photoUploading}>
                  <Upload size={11} className="mr-1" />
                  {form.photo ? t("veh_change_photo") : t("veh_add_photo")}
                </Button>
                {form.photo && (
                  <Button size="sm" variant="ghost" className="text-xs h-7 px-2 w-fit text-red-500 hover:text-red-600" onClick={() => set("photo", "")}>
                    <X size={11} className="mr-1" /> {t("ob_remove")}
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
            <p className="text-[11px] text-muted-foreground">{t("veh_photo_hint")}</p>
          </div>

          {/* ── Informations générales ── */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{t("veh_section_general")}</p>
            <div className="space-y-1.5">
              <Label>{t("loc_veh_label_name")}</Label>
              <Input placeholder={t("loc_veh_name_placeholder")} value={form.nom} onChange={e => set("nom", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("loc_veh_label_type")}</Label>
              <Select value={form.type} onValueChange={v => set("type", v as VehicleType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map(vt => (
                    <SelectItem key={vt} value={vt}>{VEHICLE_EMOJIS[vt]} {VEHICLE_TYPE_LABELS[vt]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("veh_label_passengers")}</Label>
                <Input type="number" min={1} value={form.passagers} onChange={e => set("passagers", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("veh_label_luggage")}</Label>
                <Input type="number" min={0} value={form.bagages} onChange={e => set("bagages", e.target.value)} />
              </div>
            </div>
          </div>

          {/* ── Tarification ── */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{t("veh_section_pricing")}</p>
            <div className="space-y-1.5">
              <Label>{t("veh_label_price_km", { devise })}</Label>
              <Input type="number" min={0} placeholder="500" value={form.tarif_km} onChange={e => set("tarif_km", e.target.value)} />
              <p className="text-xs text-muted-foreground">{t("veh_price_km_hint")}</p>
            </div>
            {form.tarif_km && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-700">
                <span className="font-medium">{t("veh_example_10km")}</span> {calcPreview(form).toLocaleString()} {devise}
              </div>
            )}
          </div>

          {/* ── Forfaits (trajets à prix fixe) ── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{t("veh_forf_section_title")}</p>
              {!forfaitEditor && (
                <Button size="sm" variant="outline" className="h-7 gap-1.5 text-xs" onClick={openAddForfait}>
                  <Plus size={12} /> {t("veh_forf_add")}
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{t("veh_forf_hint")}</p>

            {forfaits.length === 0 && !forfaitEditor && (
              <p className="text-xs text-muted-foreground italic py-2">{t("veh_forf_empty")}</p>
            )}

            <div className="space-y-2">
              {forfaits.map(f => (
                <div key={f.id} className={`rounded-xl border border-border p-3 space-y-1.5 ${!f.actif ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                        <span className="truncate">{f.depart}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                        <span className="truncate">{f.arrivee}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => openEditForfait(f)}><Pencil size={12} /></Button>
                      <Button variant="ghost" size="icon" className={`w-7 h-7 ${f.actif ? "text-amber-500" : ""}`} onClick={() => toggleForfaitActif(f)}><Power size={12} /></Button>
                      <Button variant="ghost" size="icon" className="w-7 h-7 text-muted-foreground hover:text-red-500" onClick={() => setDeleteForfaitTarget(f)}><Trash2 size={12} /></Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold">{f.prix.toLocaleString()} {devise}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      {f.sens === "BOTH" ? <ArrowLeftRight size={10} /> : <ArrowRight size={10} />}
                      {f.sens === "BOTH" ? t("veh_forf_sens_both") : t("mkv_demo_oneway")}
                    </span>
                    {f.isStaged && (
                      <span className="text-[11px] text-blue-600 italic">{t("veh_forf_staged_hint")}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {forfaitEditor && (
              <ForfaitEditor
                form={forfaitEditor.form}
                onChange={f => setForfaitEditor(prev => prev ? { ...prev, form: f } : prev)}
                onSave={saveForfait}
                onCancel={() => setForfaitEditor(null)}
                isLoaded={mapsLoaded}
                t={t}
                error={forfaitError}
                saveLabel={forfaitEditor.id ? t("veh_forf_update_in_list") : t("veh_forf_save_to_list")}
                devise={devise}
              />
            )}
          </div>

          {/* ── Statut ── */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{t("veh_section_status")}</p>
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="text-sm font-medium">{t("loc_veh_active_toggle_label")}</p>
                <p className="text-xs text-muted-foreground">{t("veh_active_toggle_desc")}</p>
              </div>
              <Switch checked={form.actif} onCheckedChange={v => set("actif", v)} />
            </div>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex items-center justify-between gap-3 pt-2">
            {vehicleId ? (
              <Button variant="outline" className="text-red-500 border-red-200 hover:bg-red-50 gap-2" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={14} /> {t("btn_delete")}
              </Button>
            ) : <span />}
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => router.push("/dashboard/vehicules")} disabled={saving}>{t("btn_cancel")}</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={submit} disabled={saving}>
                {saving && <Loader2 size={13} className="animate-spin" />}
                {t("btn_save")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("veh_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>{vehicleName} — {t("veh_delete_confirm_desc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("btn_cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 size={13} className="animate-spin mr-1" />}
              {t("btn_delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteForfaitTarget} onOpenChange={open => { if (!open) setDeleteForfaitTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("veh_forf_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>{deleteForfaitTarget?.nom} — {t("veh_forf_delete_confirm_desc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("btn_cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={confirmDeleteForfait}>{t("btn_delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
