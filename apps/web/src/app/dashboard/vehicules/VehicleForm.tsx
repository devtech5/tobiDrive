"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ArrowLeft, Loader2, Upload, X, Trash2 } from "lucide-react";

type VehicleType = "BERLINE" | "VAN" | "LIMOUSINE" | "MOTO" | "TRICYCLE" | "CAMIONNETTE";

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

export function VehicleForm({ vehicleId }: { vehicleId?: string }) {
  const router = useRouter();
  const { t } = useLang();
  const { data: storeData } = useStore();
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
    </div>
  );
}
