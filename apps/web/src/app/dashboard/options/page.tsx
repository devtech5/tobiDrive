"use client";
import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { useLang } from "@/contexts/LanguageContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2, Search, Package, Baby } from "lucide-react";

type ExtraOptionType = "FIXE" | "PAR_PASSAGER" | "PAR_HEURE";

type ExtraOption = {
  id: string;
  nom: string;
  description: string | null;
  prix: number;
  type: ExtraOptionType;
  actif: boolean;
  ordre: number;
  created_at: string;
};

type FormData = {
  nom: string;
  description: string;
  prix: string;
  type: ExtraOptionType;
  actif: boolean;
  ordre: string;
};

const EMPTY_FORM: FormData = {
  nom: "",
  description: "",
  prix: "0",
  type: "FIXE",
  actif: true,
  ordre: "0",
};

const TYPE_CONFIG: Record<ExtraOptionType, { label: string; className: string }> = {
  FIXE:         { label: "Montant fixe",   className: "bg-blue-50 text-blue-700 border-blue-200" },
  PAR_PASSAGER: { label: "Par passager",   className: "bg-violet-50 text-violet-700 border-violet-200" },
  PAR_HEURE:    { label: "Par heure",      className: "bg-orange-50 text-orange-700 border-orange-200" },
};

export default function OptionsPage() {
  const { data, saveSettings } = useStore();
  const { t } = useLang();
  const devise = data.settings.devise || "XOF";

  const [options, setOptions]           = useState<ExtraOption[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState("");
  const [open, setOpen]                 = useState(false);
  const [editing, setEditing]           = useState<ExtraOption | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExtraOption | null>(null);
  const [form, setForm]                 = useState<FormData>(EMPTY_FORM);
  const [formError, setFormError]       = useState("");
  const [saving, setSaving]             = useState(false);

  // ── Sièges enfant (déplacé depuis Paramètres > Disponibilité) ──
  const [seats, setSeats] = useState({
    rehausseur_max:  data.settings.rehausseur_max,
    rehausseur_prix: data.settings.rehausseur_prix,
    siege_auto_max:  data.settings.siege_auto_max,
    siege_auto_prix: data.settings.siege_auto_prix,
  });
  const [seatsDirty, setSeatsDirty]   = useState(false);
  const [seatsSaving, setSeatsSaving] = useState(false);

  function setSeat<K extends keyof typeof seats>(field: K, value: number) {
    setSeats(prev => ({ ...prev, [field]: value }));
    setSeatsDirty(true);
  }

  async function saveSeats() {
    setSeatsSaving(true);
    try {
      await saveSettings({ ...data.settings, ...seats });
      setSeatsDirty(false);
      toast.success("Sièges enfant enregistrés");
    } catch {
      toast.error("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setSeatsSaving(false);
    }
  }

  async function loadOptions() {
    try {
      const res = await fetch("/api/options");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setOptions(data);
    } catch {
      toast.error("Impossible de charger les options");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOptions(); }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return options;
    const q = search.toLowerCase();
    return options.filter(o =>
      o.nom.toLowerCase().includes(q) ||
      (o.description ?? "").toLowerCase().includes(q)
    );
  }, [options, search]);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setOpen(true);
  }

  function openEdit(o: ExtraOption) {
    setEditing(o);
    setForm({
      nom:         o.nom,
      description: o.description ?? "",
      prix:        String(o.prix),
      type:        o.type,
      actif:       o.actif,
      ordre:       String(o.ordre),
    });
    setFormError("");
    setOpen(true);
  }

  function setField<K extends keyof FormData>(field: K, value: FormData[K]) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function submit() {
    if (!form.nom.trim()) {
      setFormError("Le nom est obligatoire.");
      return;
    }
    if (form.prix === "" || isNaN(Number(form.prix)) || Number(form.prix) < 0) {
      setFormError("Le prix doit être un nombre positif.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const payload = {
        nom:         form.nom.trim(),
        description: form.description.trim() || null,
        prix:        Number(form.prix),
        type:        form.type,
        actif:       form.actif,
        ordre:       Number(form.ordre) || 0,
      };

      if (editing) {
        const res = await fetch(`/api/options/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setOptions(prev => prev.map(o => o.id === editing.id ? updated : o));
        toast.success("Option mise à jour");
      } else {
        const res = await fetch("/api/options", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setOptions(prev => [...prev, created].sort((a, b) => a.ordre - b.ordre));
        toast.success("Option créée");
      }
      setOpen(false);
    } catch {
      setFormError("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteOption() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/options/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setOptions(prev => prev.filter(o => o.id !== deleteTarget.id));
      toast.success("Option supprimée");
    } catch {
      toast.error("Impossible de supprimer l'option");
    } finally {
      setDeleteTarget(null);
    }
  }

  async function toggleActif(option: ExtraOption) {
    try {
      const res = await fetch(`/api/options/${option.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actif: !option.actif }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setOptions(prev => prev.map(o => o.id === option.id ? updated : o));
      toast.success(option.actif ? "Option désactivée" : "Option activée");
    } catch {
      toast.error("Impossible de modifier l'option");
    }
  }

  function formatPrix(option: ExtraOption) {
    const formatted = option.prix.toLocaleString();
    switch (option.type) {
      case "FIXE":         return `${formatted} ${devise}`;
      case "PAR_PASSAGER": return `${formatted} ${devise} / passager`;
      case "PAR_HEURE":    return `${formatted} ${devise} / heure`;
    }
  }

  return (
    <>
      <DashboardHeader
        title={t("title_options")}
        subtitle={t("sub_options")}
      />

      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* Sièges enfant */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Baby size={16} className="text-blue-600" />
              Sièges enfant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Définissez le nombre maximum et le prix par siège proposés dans le widget de réservation.
              Le prix est calculé automatiquement dans le tarif total selon la quantité choisie par le client.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-3 p-4 rounded-xl border border-border">
                <p className="text-sm font-medium">Réhausseur / Baby Seat</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Quantité max</Label>
                    <Input
                      type="number"
                      min={0}
                      value={seats.rehausseur_max}
                      onChange={e => setSeat("rehausseur_max", Math.max(0, parseInt(e.target.value) || 0))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Prix / siège ({devise})</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={seats.rehausseur_prix}
                      onChange={e => setSeat("rehausseur_prix", Math.max(0, parseFloat(e.target.value) || 0))}
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-3 p-4 rounded-xl border border-border">
                <p className="text-sm font-medium">Siège auto (bébé)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Quantité max</Label>
                    <Input
                      type="number"
                      min={0}
                      value={seats.siege_auto_max}
                      onChange={e => setSeat("siege_auto_max", Math.max(0, parseInt(e.target.value) || 0))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Prix / siège ({devise})</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={seats.siege_auto_prix}
                      onChange={e => setSeat("siege_auto_prix", Math.max(0, parseFloat(e.target.value) || 0))}
                    />
                  </div>
                </div>
              </div>
            </div>
            {seatsDirty && (
              <div className="flex justify-end">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={saveSeats} disabled={seatsSaving}>
                  {seatsSaving ? "Enregistrement…" : "Enregistrer"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher une option..."
              className="pl-9 h-9 text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {filtered.length} option{filtered.length !== 1 ? "s" : ""}
          </p>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 ml-auto flex-shrink-0" onClick={openAdd}>
            <Plus size={14} /> Nouvelle option
          </Button>
        </div>

        {/* List */}
        <div className="grid gap-3">
          {loading && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Chargement…
              </CardContent>
            </Card>
          )}

          {!loading && filtered.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-10 flex flex-col items-center gap-3 text-center">
                <Package size={32} className="text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  {search
                    ? "Aucune option ne correspond à la recherche."
                    : "Aucune option extra. Créez-en une pour enrichir vos réservations."}
                </p>
              </CardContent>
            </Card>
          )}

          {!loading && filtered.map((option) => (
            <Card key={option.id} className={`border-0 shadow-sm transition-opacity ${!option.actif ? "opacity-60" : ""}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    {/* Name + status badge */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-foreground">{option.nom}</h3>
                      <Badge
                        variant="outline"
                        className={`text-xs font-medium px-2 py-0.5 ${TYPE_CONFIG[option.type].className}`}
                      >
                        {TYPE_CONFIG[option.type].label}
                      </Badge>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${option.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                        {option.actif ? "Actif" : "Inactif"}
                      </span>
                    </div>

                    {/* Description */}
                    {option.description && (
                      <p className="text-sm text-muted-foreground leading-relaxed">{option.description}</p>
                    )}

                    {/* Prix + ordre */}
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-foreground">Prix :</span>
                        <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded">
                          {formatPrix(option)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-foreground">Ordre :</span>
                        <span className="text-xs text-muted-foreground">{option.ordre}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8 text-muted-foreground hover:text-foreground"
                      onClick={() => openEdit(option)}
                      title="Modifier"
                    >
                      <Pencil size={13} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`w-8 h-8 text-xs ${option.actif ? "text-amber-500 hover:text-amber-600" : "text-muted-foreground hover:text-foreground"}`}
                      onClick={() => toggleActif(option)}
                      title={option.actif ? "Désactiver" : "Activer"}
                    >
                      <span className="text-[10px] font-bold leading-none">{option.actif ? "OFF" : "ON"}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8 text-muted-foreground hover:text-red-500"
                      onClick={() => setDeleteTarget(option)}
                      title="Supprimer"
                    >
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Info tip */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
          <strong>Comment fonctionnent les options extras ?</strong>
          <p className="text-xs mt-1 text-blue-600">
            Les options s&apos;affichent dans le widget de réservation. Le client peut les sélectionner
            lors de sa commande. Le prix est ajouté au tarif de base selon le type choisi.
          </p>
        </div>
      </div>

      {/* Dialog Ajout / Édition */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier l'option" : "Nouvelle option extra"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Nom */}
            <div className="space-y-1.5">
              <Label>Nom *</Label>
              <Input
                placeholder="ex. Siège bébé, Bouteille d'eau, Accueil aéroport…"
                value={form.nom}
                onChange={e => setField("nom", e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label>Description <span className="text-muted-foreground text-xs">(optionnel)</span></Label>
              <Textarea
                placeholder="Décrivez brièvement cette option…"
                className="resize-none text-sm"
                rows={2}
                value={form.description}
                onChange={e => setField("description", e.target.value)}
              />
            </div>

            {/* Prix */}
            <div className="space-y-1.5">
              <Label>Prix ({devise}) *</Label>
              <Input
                type="number"
                min={0}
                step={100}
                placeholder="0"
                value={form.prix}
                onChange={e => setField("prix", e.target.value)}
              />
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label>Type de tarification</Label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.entries(TYPE_CONFIG) as [ExtraOptionType, typeof TYPE_CONFIG[ExtraOptionType]][]).map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setField("type", key)}
                    className={`flex flex-col p-3 rounded-xl border text-xs transition-colors text-left ${
                      form.type === key
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <span className="font-semibold">{cfg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Ordre */}
            <div className="space-y-1.5">
              <Label>Ordre d&apos;affichage</Label>
              <Input
                type="number"
                min={0}
                step={1}
                placeholder="0"
                value={form.ordre}
                onChange={e => setField("ordre", e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Les options sont triées par ordre croissant dans le widget.</p>
            </div>

            {/* Actif */}
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Visible dans le widget</p>
                <p className="text-xs text-muted-foreground">Les clients peuvent sélectionner cette option</p>
              </div>
              <Switch
                checked={form.actif}
                onCheckedChange={v => setField("actif", v)}
              />
            </div>

            {formError && <p className="text-xs text-red-500">{formError}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={submit} disabled={saving}>
              {saving ? "Enregistrement…" : editing ? "Enregistrer" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Suppression */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette option ?</AlertDialogTitle>
            <AlertDialogDescription>
              L&apos;option &quot;{deleteTarget?.nom}&quot; sera définitivement supprimée et ne s&apos;affichera
              plus dans le widget de réservation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={deleteOption}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
