"use client";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { useLang } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Plus, Phone, Pencil, Trash2, Search, Loader2, MapPin, KeyRound, Copy } from "lucide-react";
import { StarRating } from "@/components/ui/StarRating";
import { cn } from "@/lib/utils";

type DriverType = "CHAUFFEUR" | "LIVREUR";
type DriverStatus = "DISPONIBLE" | "EN_COURSE" | "INDISPONIBLE" | "SUSPENDU";

type Driver = {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  email: string | null;
  numero_licence: string | null;
  adresse: string | null;
  type: DriverType;
  statut: DriverStatus;
  zone: string | null;
  note_moyenne: number | null;
  nb_courses: number;
  access_code: string;
};

type FormData = {
  prenom: string;
  nom: string;
  telephone: string;
  email: string;
  numero_licence: string;
  adresse: string;
  type: DriverType;
  statut: DriverStatus;
  zone: string;
};

const EMPTY_FORM: FormData = {
  prenom: "", nom: "", telephone: "", email: "",
  numero_licence: "", adresse: "", type: "CHAUFFEUR", statut: "DISPONIBLE", zone: "",
};

const STATUS_CONFIG: Record<DriverStatus, { label: string; class: string }> = {
  DISPONIBLE:   { label: "Disponible",   class: "bg-emerald-50 text-emerald-700" },
  EN_COURSE:    { label: "En course",    class: "bg-blue-50 text-blue-700" },
  INDISPONIBLE: { label: "Indisponible", class: "bg-gray-100 text-gray-500" },
  SUSPENDU:     { label: "Suspendu",     class: "bg-red-50 text-red-600" },
};

const STATUS_FILTERS = [
  { value: "all",          label: "Tous" },
  { value: "DISPONIBLE",   label: "Disponibles" },
  { value: "EN_COURSE",    label: "En course" },
  { value: "INDISPONIBLE", label: "Indisponibles" },
  { value: "SUSPENDU",     label: "Suspendus" },
];

export default function ChauffeursPage() {
  const { t } = useLang();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Driver | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [error, setError] = useState("");

  async function load() {
    try {
      const r = await fetch("/api/drivers");
      if (r.ok) setDrivers(await r.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let list = drivers;
    if (filterStatut !== "all") list = list.filter(d => d.statut === filterStatut);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        `${d.prenom} ${d.nom}`.toLowerCase().includes(q) ||
        d.telephone.includes(q) ||
        (d.email ?? "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [drivers, search, filterStatut]);

  function openAdd() {
    setEditing(null); setForm(EMPTY_FORM); setError(""); setOpen(true);
  }
  function openEdit(d: Driver) {
    setEditing(d);
    setForm({
      prenom: d.prenom, nom: d.nom, telephone: d.telephone,
      email: d.email ?? "", numero_licence: d.numero_licence ?? "",
      adresse: d.adresse ?? "",
      type: d.type, statut: d.statut, zone: d.zone ?? "",
    });
    setError(""); setOpen(true);
  }
  function set(field: keyof FormData, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function submit() {
    if (!form.prenom.trim() || !form.nom.trim() || !form.telephone.trim()) {
      setError("Prénom, nom et téléphone sont obligatoires."); return;
    }
    setSaving(true); setError("");
    const payload = {
      prenom: form.prenom.trim(), nom: form.nom.trim(),
      telephone: form.telephone.trim(),
      email: form.email.trim() || null,
      numero_licence: form.numero_licence.trim() || null,
      adresse: form.adresse.trim() || null,
      type: form.type, statut: form.statut,
      zone: form.zone.trim() || null,
    };
    try {
      const url = editing ? `/api/drivers/${editing.id}` : "/api/drivers";
      const method = editing ? "PATCH" : "POST";
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!r.ok) { setError("Erreur lors de l'enregistrement."); return; }
      toast.success(editing ? "Chauffeur mis à jour" : "Chauffeur ajouté");
      setOpen(false);
      load();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSaving(false);
    }
  }

  async function copyAccess(d: Driver) {
    const message = t("drv_access_message")
      .replace("{prenom}", d.prenom)
      .replace("{lien}", `${window.location.origin}/chauffeur`)
      .replace("{telephone}", d.telephone)
      .replace("{code}", d.access_code);
    try {
      await navigator.clipboard.writeText(message);
      toast.success(t("drv_access_copied"));
    } catch {
      toast.error(t("drv_access_copy_failed"));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const r = await fetch(`/api/drivers/${deleteTarget.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success(t("drv_deleted"));
      setDrivers(prev => prev.filter(d => d.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  }

  return (
    <>
      <DashboardHeader title={t("title_chauffeurs")} subtitle={t("sub_chauffeurs")} />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t("drv_search_placeholder")} className="pl-9 h-9 text-sm" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="overflow-x-auto">
            <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-1 py-1 min-w-max">
              {STATUS_FILTERS.map(({ value, label }) => (
                <button key={value} onClick={() => setFilterStatut(value)}
                  className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                    filterStatut === value ? "bg-blue-600 text-white" : "text-muted-foreground hover:text-foreground")}>
                  {label}
                  <span className="ml-1 opacity-70">
                    {value === "all" ? drivers.length : drivers.filter(d => d.statut === value).length}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 flex-shrink-0" onClick={openAdd}>
            <Plus size={14} /> <span className="hidden sm:inline">{t("drv_new")}</span><span className="sm:hidden">{t("btn_add")}</span>
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> Chargement…
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{filtered.length} chauffeur{filtered.length > 1 ? "s" : ""}</p>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.length === 0 && (
                <Card className="border-0 shadow-sm col-span-full">
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    {search || filterStatut !== "all" ? t("drv_no_results") : t("empty_drivers")}
                  </CardContent>
                </Card>
              )}
              {filtered.map(d => {
                const cfg = STATUS_CONFIG[d.statut];
                return (
                  <Card key={d.id} className="border-0 shadow-sm">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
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
                          <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => openEdit(d)}>
                            <Pencil size={12} />
                          </Button>
                          <Button variant="ghost" size="icon" className="w-7 h-7 hover:text-red-500" onClick={() => setDeleteTarget(d)}>
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", cfg.class)}>{cfg.label}</span>
                        <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
                          {d.type === "CHAUFFEUR" ? "Chauffeur" : "Livreur"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-3 rounded-lg bg-muted px-3 py-1.5">
                        <span className="text-xs text-muted-foreground flex items-center gap-1.5 min-w-0">
                          <KeyRound size={12} className="flex-shrink-0" /> {t("drv_access_code")}
                          <span className="font-mono font-semibold text-foreground whitespace-nowrap">{d.access_code}</span>
                        </span>
                        <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs flex-shrink-0" onClick={() => copyAccess(d)}>
                          <Copy size={12} /> {t("drv_access_copy")}
                        </Button>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1">
                        <StarRating value={d.note_moyenne ?? 0} size="sm" />
                        <span className="text-xs text-muted-foreground">
                          {d.note_moyenne !== null ? d.note_moyenne.toFixed(1) : "–"}
                          {d.nb_courses > 0 && ` (${d.nb_courses} course${d.nb_courses > 1 ? "s" : ""})`}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Dialog Ajout / Édition */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier le chauffeur" : "Ajouter un chauffeur"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Prénom *</Label>
                <Input placeholder="Kouamé" value={form.prenom} onChange={e => set("prenom", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Nom *</Label>
                <Input placeholder="Bamba" value={form.nom} onChange={e => set("nom", e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Téléphone *</Label>
              <Input placeholder="+225 07 00 00 00" value={form.telephone} onChange={e => set("telephone", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" placeholder="chauffeur@email.com" value={form.email} onChange={e => set("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>N° de permis de conduire</Label>
              <Input placeholder="AB123456" value={form.numero_licence} onChange={e => set("numero_licence", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Lieu d'habitation</Label>
              <div className="relative">
                <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-8" placeholder="ex. Yopougon, Abidjan" value={form.adresse} onChange={e => set("adresse", e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Zone d'intervention</Label>
              <div className="relative">
                <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-8" placeholder="ex. Cocody, Abidjan" value={form.zone} onChange={e => set("zone", e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => set("type", v ?? "")}>
                  <SelectTrigger>
                    <span className="flex flex-1 text-left text-sm">{form.type === "CHAUFFEUR" ? "Chauffeur VTC" : "Livreur"}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CHAUFFEUR">Chauffeur VTC</SelectItem>
                    <SelectItem value="LIVREUR">Livreur</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Statut initial</Label>
                <Select value={form.statut} onValueChange={v => set("statut", v ?? "")}>
                  <SelectTrigger>
                    <span className="flex flex-1 text-left text-sm">{STATUS_CONFIG[form.statut as DriverStatus].label}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DISPONIBLE">Disponible</SelectItem>
                    <SelectItem value="INDISPONIBLE">Indisponible</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {error && <p className="text-xs text-red-500 bg-red-50 rounded-lg p-2">{error}</p>}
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
            <AlertDialogTitle>{t("drv_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.prenom} {deleteTarget?.nom} — {t("drv_delete_confirm_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={confirmDelete}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
