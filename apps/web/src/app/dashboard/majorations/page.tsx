"use client";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { Majoration, MajorationType } from "@/lib/store";
import { useVehicles } from "@/hooks/useVehicles";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Power, Trash2, Search } from "lucide-react";

const JOURS_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

type FormData = {
  nom: string;
  heure_debut: string;
  heure_fin: string;
  jours: number[];
  type: MajorationType;
  valeur: string;
  vehicule_id: string;
};

const EMPTY_FORM: FormData = {
  nom: "", heure_debut: "20:00", heure_fin: "07:00",
  jours: [0, 1, 2, 3, 4, 5, 6], type: "MULTIPLICATEUR", valeur: "1.5", vehicule_id: "ALL",
};

export default function MajorationsPage() {
  const { data, addMajoration, updateMajoration, deleteMajoration, toggleMajoration } = useStore();
  const devise = data.settings.devise || "XOF";
  const { vehicles } = useVehicles();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Majoration | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Majoration | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [error, setError] = useState("");

  const filteredMajorations = useMemo(() => {
    if (!search.trim()) return data.majorations;
    const q = search.toLowerCase();
    return data.majorations.filter(m =>
      m.nom.toLowerCase().includes(q) ||
      m.vehicule.toLowerCase().includes(q)
    );
  }, [data.majorations, search]);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError("");
    setOpen(true);
  }

  function openEdit(m: Majoration) {
    setEditing(m);
    setForm({ nom: m.nom, heure_debut: m.heure_debut, heure_fin: m.heure_fin, jours: [...m.jours], type: m.type, valeur: String(m.valeur), vehicule_id: m.vehicule_id });
    setError("");
    setOpen(true);
  }

  function set<K extends keyof FormData>(field: K, value: FormData[K] | null) {
    setForm(prev => ({ ...prev, [field]: value ?? prev[field] }));
  }

  function toggleJour(index: number) {
    setForm(prev => ({
      ...prev,
      jours: prev.jours.includes(index) ? prev.jours.filter(j => j !== index) : [...prev.jours, index].sort(),
    }));
  }

  function submit() {
    if (!form.nom.trim() || !form.valeur || form.jours.length === 0) {
      setError("Nom, valeur et au moins un jour sont obligatoires.");
      return;
    }
    if (form.type === "MULTIPLICATEUR" && parseFloat(form.valeur) <= 1) {
      setError("Le multiplicateur doit être supérieur à 1 (ex. 1.5 pour +50%).");
      return;
    }
    const vehicle = form.vehicule_id === "ALL" ? null : vehicles.find(v => v.id === form.vehicule_id);
    const payload = {
      nom: form.nom.trim(),
      heure_debut: form.heure_debut,
      heure_fin: form.heure_fin,
      jours: form.jours,
      type: form.type,
      valeur: parseFloat(form.valeur),
      vehicule_id: form.vehicule_id,
      vehicule: vehicle ? vehicle.nom : "Tous les véhicules",
      actif: true,
    };
    if (editing) {
      updateMajoration(editing.id, payload);
      toast.success("Majoration mise à jour");
    } else {
      addMajoration(payload);
      toast.success("Majoration créée");
    }
    setOpen(false);
  }

  return (
    <>
      <DashboardHeader title="Majorations" subtitle="Définissez des tarifs majorés selon les horaires et jours" />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Rechercher une majoration..." className="pl-9 h-9 text-sm" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <p className="text-sm text-muted-foreground">{filteredMajorations.length} majoration{filteredMajorations.length > 1 ? "s" : ""}</p>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 ml-auto flex-shrink-0" onClick={openAdd}>
            <Plus size={14} /> Nouvelle majoration
          </Button>
        </div>

        <div className="grid gap-3">
          {filteredMajorations.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                {search ? "Aucune majoration ne correspond à la recherche." : "Aucune majoration. Ajoutez-en une pour moduler vos tarifs."}
              </CardContent>
            </Card>
          )}
          {filteredMajorations.map((m) => (
            <Card key={m.id} className={`border-0 shadow-sm transition-opacity ${!m.actif ? "opacity-60" : ""}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-foreground">{m.nom}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                        {m.actif ? "Actif" : "Inactif"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="text-xs font-medium text-foreground">Horaire :</span>
                        <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{m.heure_debut}</span>
                        <span className="text-xs">→</span>
                        <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{m.heure_fin}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">Véhicule :</span> {m.vehicule}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-foreground">Tarif :</span>
                        {m.type === "MULTIPLICATEUR" ? (
                          <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold">×{m.valeur}</span>
                        ) : (
                          <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-semibold">+{m.valeur.toLocaleString()} {devise}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-foreground mr-1">Jours :</span>
                      {JOURS_LABELS.map((j, i) => (
                        <span key={j} className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${m.jours.includes(i) ? "bg-blue-600 text-white" : "bg-muted text-muted-foreground"}`}>
                          {j}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-foreground" onClick={() => openEdit(m)} title="Modifier"><Pencil size={13} /></Button>
                    <Button variant="ghost" size="icon" className={`w-8 h-8 ${m.actif ? "text-amber-500 hover:text-amber-600" : "text-muted-foreground hover:text-foreground"}`} onClick={() => { toggleMajoration(m.id); toast.success(m.actif ? "Majoration désactivée" : "Majoration activée"); }} title={m.actif ? "Désactiver" : "Activer"}><Power size={13} /></Button>
                    <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-red-500" onClick={() => setDeleteTarget(m)} title="Supprimer"><Trash2 size={13} /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-700">
          <strong>Comment fonctionnent les majorations ?</strong>
          <p className="text-xs mt-1 text-amber-600">
            Les majorations s&apos;appliquent automatiquement selon l&apos;heure et le jour de réservation.
            Un multiplicateur ×1.5 augmente le tarif de 50%. Une augmentation fixe s&apos;ajoute au tarif de base.
          </p>
        </div>
      </div>

      {/* Dialog Ajout / Édition */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier la majoration" : "Nouvelle majoration"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Nom *</Label>
              <Input placeholder="ex. Nuit, Weekend, Heure de pointe..." value={form.nom} onChange={e => set("nom", e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Heure de début</Label>
                <Input type="time" value={form.heure_debut} onChange={e => set("heure_debut", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Heure de fin</Label>
                <Input type="time" value={form.heure_fin} onChange={e => set("heure_fin", e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Jours *</Label>
              <div className="flex gap-1.5">
                {JOURS_LABELS.map((j, i) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => toggleJour(i)}
                    className={`w-9 h-9 rounded-full text-xs font-medium transition-colors ${form.jours.includes(i) ? "bg-blue-600 text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Type de majoration</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["MULTIPLICATEUR", "AUGMENTATION"] as MajorationType[]).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => set("type", t)}
                    className={`flex flex-col p-3 rounded-xl border text-sm transition-colors text-left ${form.type === t ? "border-blue-500 bg-blue-50 text-blue-700" : "border-border hover:bg-muted/40"}`}
                  >
                    <span className="font-semibold">{t === "MULTIPLICATEUR" ? "× Multiplicateur" : "+ Montant fixe"}</span>
                    <span className="text-xs opacity-70 mt-0.5">{t === "MULTIPLICATEUR" ? "ex. ×1.5 = +50%" : `ex. +1500 ${devise}`}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{form.type === "MULTIPLICATEUR" ? "Multiplicateur (ex. 1.5)" : `Montant à ajouter (${devise})`} *</Label>
              <Input type="number" min={form.type === "MULTIPLICATEUR" ? 1.01 : 0} step={form.type === "MULTIPLICATEUR" ? 0.1 : 100} placeholder={form.type === "MULTIPLICATEUR" ? "1.5" : "1500"} value={form.valeur} onChange={e => set("valeur", e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label>Appliquer à</Label>
              <Select value={form.vehicule_id} onValueChange={v => set("vehicule_id", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tous les véhicules</SelectItem>
                  {vehicles.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.nom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={submit}>
              {editing ? "Enregistrer" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Suppression */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette majoration ?</AlertDialogTitle>
            <AlertDialogDescription>La majoration &quot;{deleteTarget?.nom}&quot; sera définitivement supprimée.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => {
              if (deleteTarget) { deleteMajoration(deleteTarget.id); toast.success("Majoration supprimée"); setDeleteTarget(null); }
            }}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
