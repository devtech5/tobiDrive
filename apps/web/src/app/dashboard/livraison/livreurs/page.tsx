"use client";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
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

const STATUS_CONFIG: Record<DriverStatus, { label: string; class: string }> = {
  DISPONIBLE:   { label: "Disponible",   class: "bg-emerald-50 text-emerald-700" },
  EN_COURSE:    { label: "En livraison", class: "bg-blue-50 text-blue-700" },
  INDISPONIBLE: { label: "Indisponible", class: "bg-amber-50 text-amber-700" },
  SUSPENDU:     { label: "Suspendu",     class: "bg-red-50 text-red-600" },
};

const STATUS_FILTERS = [
  { value: "all",          label: "Tous" },
  { value: "DISPONIBLE",   label: "Disponibles" },
  { value: "EN_COURSE",    label: "En livraison" },
  { value: "INDISPONIBLE", label: "Indisponibles" },
  { value: "SUSPENDU",     label: "Suspendus" },
];

const VEHICLE_LABELS: Record<string, string> = {
  MOTO:        "Moto 2 roues",
  TRICYCLE:    "Tricycle / 3 roues",
  CAMIONNETTE: "Camionnette",
  BERLINE:     "Voiture",
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LivreursPage() {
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
      setError("Prénom, nom et téléphone sont obligatoires."); return;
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
      if (!r.ok) { setError("Erreur lors de l'enregistrement."); return; }
      toast.success(editing ? "Livreur mis à jour" : "Livreur ajouté");
      setOpen(false);
      load();
    } catch {
      setError("Erreur réseau.");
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
      toast.success("Statut mis à jour");
      setLivreurs(prev => prev.map(d => d.id === livreur.id ? { ...d, statut } : d));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const r = await fetch(`/api/drivers/${deleteTarget.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success("Livreur supprimé");
      setLivreurs(prev => prev.filter(d => d.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  }

  return (
    <>
      <DashboardHeader title="Livreurs" subtitle="Gérez votre équipe de livreurs" />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* Toolbar */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher un livreur…"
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
            <span className="hidden sm:inline">Ajouter un livreur</span>
            <span className="sm:hidden">Ajouter</span>
          </Button>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> Chargement…
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              {filtered.length} livreur{filtered.length > 1 ? "s" : ""}
            </p>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.length === 0 && (
                <Card className="border-0 shadow-sm col-span-full">
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    {search || filterStatut !== "all"
                      ? "Aucun livreur ne correspond à votre recherche."
                      : "Aucun livreur. Ajoutez-en un pour commencer."}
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
                          {d.nb_courses} livraison{d.nb_courses !== 1 ? "s" : ""}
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
                            <span className="text-xs text-muted-foreground">Changer</span>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DISPONIBLE">Disponible</SelectItem>
                            <SelectItem value="EN_COURSE">En livraison</SelectItem>
                            <SelectItem value="INDISPONIBLE">Indisponible</SelectItem>
                            <SelectItem value="SUSPENDU">Suspendu</SelectItem>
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
            <DialogTitle>{editing ? "Modifier le livreur" : "Ajouter un livreur"}</DialogTitle>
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
              <Label>Email (optionnel)</Label>
              <Input type="email" placeholder="livreur@email.com" value={form.email} onChange={e => set("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Type de véhicule</Label>
              <Select value={form.vehicle_type ?? undefined} onValueChange={v => { if (v != null) set("vehicle_type", v); }}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">
                    {VEHICLE_LABELS[form.vehicle_type] ?? form.vehicle_type}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MOTO">Moto 2 roues</SelectItem>
                  <SelectItem value="TRICYCLE">Tricycle / 3 roues</SelectItem>
                  <SelectItem value="CAMIONNETTE">Camionnette</SelectItem>
                  <SelectItem value="BERLINE">Voiture</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Zone de livraison (optionnel)</Label>
              <div className="relative">
                <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="ex. Cocody, Plateau, Abidjan"
                  value={form.zone}
                  onChange={e => set("zone", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Statut</Label>
              <Select value={form.statut} onValueChange={v => set("statut", v as DriverStatus)}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">
                    {STATUS_CONFIG[form.statut].label}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DISPONIBLE">Disponible</SelectItem>
                  <SelectItem value="INDISPONIBLE">Indisponible</SelectItem>
                  <SelectItem value="SUSPENDU">Suspendu</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {error && <p className="text-xs text-red-500 bg-red-50 rounded-lg p-2">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={submit} disabled={saving}>
              {saving && <Loader2 size={13} className="animate-spin" />}
              {editing ? "Enregistrer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── AlertDialog Suppression ─────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce livreur ?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.prenom} {deleteTarget?.nom} sera définitivement supprimé.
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
