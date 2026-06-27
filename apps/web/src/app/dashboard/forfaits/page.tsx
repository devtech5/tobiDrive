"use client";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { Forfait, TripSens } from "@/lib/store";
import { useVehicles } from "@/hooks/useVehicles";
import { useGoogleMaps } from "@/hooks/useGoogleMaps";
import { PlacesInput } from "@/components/ui/PlacesInput";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
// Input kept for prix_fixe / prix_majoration fields
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Copy, Power, Trash2, ArrowLeftRight, ArrowRight, Search } from "lucide-react";

type FormData = {
  adresse_depart: string;
  adresse_arrivee: string;
  vehicule_id: string;
  prix_fixe: string;
  prix_majoration: string;
  sens: TripSens;
  actif: boolean;
};

const EMPTY_FORM: FormData = {
  adresse_depart: "", adresse_arrivee: "",
  vehicule_id: "", prix_fixe: "", prix_majoration: "",
  sens: "ALLER", actif: true,
};

const SENS_CONFIG: Record<TripSens, { label: string; icon: React.ReactNode }> = {
  ALLER: { label: "Aller simple", icon: <ArrowRight size={12} /> },
  ALLER_RETOUR: { label: "Dans les deux sens", icon: <ArrowLeftRight size={12} /> },
};


export default function ForfaitsPage() {
  const { data, addForfait, updateForfait, deleteForfait, toggleForfait, duplicateForfait } = useStore();
  const { vehicles } = useVehicles();
  const { isLoaded } = useGoogleMaps();
  const devise = data.settings.devise || "XOF";

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Forfait | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Forfait | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return data.forfaits;
    const q = search.toLowerCase();
    return data.forfaits.filter(f =>
      f.nom.toLowerCase().includes(q) ||
      f.vehicule.toLowerCase().includes(q) ||
      (f.adresse_depart || "").toLowerCase().includes(q) ||
      (f.adresse_arrivee || "").toLowerCase().includes(q)
    );
  }, [data.forfaits, search]);

  function openAdd() {
    setEditing(null); setForm(EMPTY_FORM); setError(""); setOpen(true);
  }

  function openEdit(f: Forfait) {
    setEditing(f);
    setForm({
      adresse_depart: f.adresse_depart || "",
      adresse_arrivee: f.adresse_arrivee || "",
      vehicule_id: f.vehicule_id,
      prix_fixe: String(f.prix_fixe),
      prix_majoration: String(f.prix_majoration),
      sens: f.sens, actif: f.actif,
    });
    setError(""); setOpen(true);
  }

  function set(field: keyof FormData, value: string | boolean | null) {
    setForm(prev => ({ ...prev, [field]: value ?? "" }));
  }

  function submit() {
    if (!form.adresse_depart.trim() || !form.adresse_arrivee.trim()) {
      setError("Les adresses de départ et d'arrivée sont obligatoires."); return;
    }
    if (!form.vehicule_id || !form.prix_fixe) {
      setError("Véhicule et prix fixe sont obligatoires."); return;
    }
    const vehicle = vehicles.find(v => v.id === form.vehicule_id);
    const nom = `${form.adresse_depart.trim()} → ${form.adresse_arrivee.trim()}`;
    const payload = {
      nom,
      adresse_depart: form.adresse_depart.trim(),
      adresse_arrivee: form.adresse_arrivee.trim(),
      vehicule_id: form.vehicule_id,
      vehicule: vehicle?.nom ?? "",
      prix_fixe: parseFloat(form.prix_fixe) || 0,
      prix_majoration: parseFloat(form.prix_majoration) || parseFloat(form.prix_fixe) || 0,
      sens: form.sens,
      actif: form.actif,
    };
    if (editing) {
      updateForfait(editing.id, payload); toast.success("Forfait mis à jour");
    } else {
      addForfait(payload); toast.success("Forfait créé");
    }
    setOpen(false);
  }

  return (
    <>
      <DashboardHeader title="Forfaits" subtitle="Définissez des prix fixes pour des trajets spécifiques" />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Rechercher un forfait..." className="pl-9 h-9 text-sm" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <p className="text-sm text-muted-foreground">
            {filtered.length} forfait{filtered.length > 1 ? "s" : ""}
          </p>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 ml-auto" onClick={openAdd}>
            <Plus size={14} /> Nouveau forfait
          </Button>
        </div>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {["Départ → Arrivée", "Véhicule", "Prix fixe", "Prix majoré", "Sens", "Actif", ""].map(h => (
                      <th key={h} className="text-left text-xs font-medium text-muted-foreground px-4 py-3 first:pl-6 last:pr-6 last:text-right whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={7} className="px-6 py-8 text-center text-sm text-muted-foreground">
                      {search ? "Aucun forfait ne correspond à la recherche." : "Aucun forfait. Créez-en un pour définir des prix fixes."}
                    </td></tr>
                  )}
                  {filtered.map((f) => {
                    const sens = SENS_CONFIG[f.sens];
                    return (
                      <tr key={f.id} className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${!f.actif ? "opacity-60" : ""}`}>
                        <td className="pl-6 pr-4 py-3.5">
                          <div className="flex items-center gap-2 text-sm font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                            <span className="truncate max-w-[200px]">{f.adresse_depart || f.nom.split(" → ")[0]}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                            <span className="truncate max-w-[200px]">{f.adresse_arrivee || f.nom.split(" → ")[1]}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted-foreground">{f.vehicule}</td>
                        <td className="px-4 py-3.5 text-sm font-semibold whitespace-nowrap">{f.prix_fixe.toLocaleString()} {devise}</td>
                        <td className="px-4 py-3.5 text-sm font-semibold text-blue-600 whitespace-nowrap">{f.prix_majoration.toLocaleString()} {devise}</td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full whitespace-nowrap">
                            {sens.icon} {sens.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${f.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                            {f.actif ? "✓ Actif" : "Inactif"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 pr-6">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-foreground" onClick={() => openEdit(f)} title="Modifier"><Pencil size={13} /></Button>
                            <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-foreground" onClick={() => { duplicateForfait(f.id); toast.success("Forfait dupliqué"); }} title="Dupliquer"><Copy size={13} /></Button>
                            <Button variant="ghost" size="icon" className={`w-8 h-8 ${f.actif ? "text-amber-500 hover:text-amber-600" : "text-muted-foreground hover:text-foreground"}`} onClick={() => { toggleForfait(f.id); toast.success(f.actif ? "Forfait désactivé" : "Forfait activé"); }} title={f.actif ? "Désactiver" : "Activer"}><Power size={13} /></Button>
                            <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-red-500" onClick={() => setDeleteTarget(f)} title="Supprimer"><Trash2 size={13} /></Button>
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

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
          <strong>Comment fonctionnent les forfaits ?</strong>
          <p className="text-xs mt-1 text-blue-600">
            Un forfait définit un prix fixe pour un trajet précis. Il prend la priorité sur le calcul kilométrique.
            Le prix majoré s&apos;applique automatiquement selon les créneaux de majoration actifs.
          </p>
        </div>
      </div>

      {/* Dialog Ajout / Édition */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier le forfait" : "Nouveau forfait"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Adresses */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Adresse de départ *</Label>
                <PlacesInput
                  value={form.adresse_depart}
                  onChange={v => set("adresse_depart", v)}
                  placeholder="ex. Aéroport FHB, Abidjan"
                  icon="navigation"
                  isLoaded={isLoaded}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Adresse d&apos;arrivée *</Label>
                <PlacesInput
                  value={form.adresse_arrivee}
                  onChange={v => set("adresse_arrivee", v)}
                  placeholder="ex. Plateau, Abidjan"
                  icon="pin"
                  isLoaded={isLoaded}
                />
              </div>
              {form.adresse_depart && form.adresse_arrivee && (
                <div className="px-3 py-2 bg-blue-50 rounded-lg border border-blue-100 text-xs text-blue-700 font-medium">
                  Nom généré : {form.adresse_depart} → {form.adresse_arrivee}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Véhicule *</Label>
              <Select value={form.vehicule_id} onValueChange={v => set("vehicule_id", v)}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">
                    {form.vehicule_id
                      ? vehicles.find(v => v.id === form.vehicule_id)?.nom ?? "Sélectionner"
                      : <span className="text-muted-foreground">Sélectionner un véhicule</span>}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {vehicles.length === 0
                    ? <SelectItem value="_empty" disabled>Aucun véhicule — ajoutez-en un d&apos;abord</SelectItem>
                    : vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.nom}</SelectItem>)
                  }
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Prix fixe ({devise}) *</Label>
                <Input type="number" min={0} placeholder="8000" value={form.prix_fixe} onChange={e => set("prix_fixe", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Prix majoré ({devise})</Label>
                <Input type="number" min={0} placeholder="12000" value={form.prix_majoration} onChange={e => set("prix_majoration", e.target.value)} />
                <p className="text-xs text-muted-foreground">Si vide = prix fixe</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Sens du trajet</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["ALLER", "ALLER_RETOUR"] as TripSens[]).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => set("sens", s)}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-sm transition-colors ${form.sens === s ? "border-blue-500 bg-blue-50 text-blue-700" : "border-border hover:bg-muted/40"}`}
                  >
                    {SENS_CONFIG[s].icon} {SENS_CONFIG[s].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="text-sm font-medium">Forfait actif</p>
                <p className="text-xs text-muted-foreground">Applicable dans le calcul tarifaire</p>
              </div>
              <Switch checked={form.actif} onCheckedChange={v => set("actif", v)} />
            </div>

            {error && <p className="text-xs text-red-500 bg-red-50 rounded-lg p-2">{error}</p>}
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
            <AlertDialogTitle>Supprimer ce forfait ?</AlertDialogTitle>
            <AlertDialogDescription>Le forfait &quot;{deleteTarget?.nom}&quot; sera définitivement supprimé.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => {
              if (deleteTarget) { deleteForfait(deleteTarget.id); toast.success("Forfait supprimé"); setDeleteTarget(null); }
            }}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
