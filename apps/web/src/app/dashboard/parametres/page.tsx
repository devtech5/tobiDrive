"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { Settings } from "@/lib/store";
import { COUNTRIES, getCountry } from "@/lib/countries";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Save, CheckCircle2, Upload, X, Building2, Moon, Layers } from "lucide-react";

// Build unique currencies from countries list
const DEVISES = Array.from(
  new Map(COUNTRIES.map(c => [c.currency, { value: c.currency, label: c.currencyLabel }])).values()
);

// Build unique timezones from countries list
const TIMEZONES = Array.from(new Set(COUNTRIES.map(c => c.timezone)));

const ALL_MODES = [
  { value: "VTC",      label: "VTC (Véhicule avec Chauffeur)" },
  { value: "LOCATION", label: "Location de véhicules" },
  { value: "DELIVERY", label: "Livraison" },
] as const;

const MODE_BADGE_LABELS: Record<string, string> = {
  VTC:      "VTC",
  LOCATION: "Location",
  DELIVERY: "Livraison",
};

interface ModeChangeRequest {
  id: string;
  statut: string;
  mode_demande: string[];
  created_at: string;
}

export default function ParametresPage() {
  const { data, saveSettings } = useStore();
  const [form, setForm] = useState<Settings>(data.settings);
  const [dirty, setDirty] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [modeDialogOpen, setModeDialogOpen] = useState(false);
  const [pendingModeRequest, setPendingModeRequest] = useState<ModeChangeRequest | null>(null);
  const [selectedModes, setSelectedModes] = useState<string[]>([]);
  const [modeMessage, setModeMessage] = useState("");
  const [modeSubmitting, setModeSubmitting] = useState(false);

  useEffect(() => {
    setForm(data.settings);
  }, [data.settings]);

  const fetchModeRequest = useCallback(async () => {
    try {
      const res = await fetch("/api/me/modes");
      if (!res.ok) return;
      const data = await res.json();
      setPendingModeRequest(data);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchModeRequest();
  }, [fetchModeRequest]);

  async function handleLogoUpload(file: File) {
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/settings/upload-logo", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur upload");
      set("logo_url", json.url);
      toast.success("Logo uploadé avec succès");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erreur upload logo");
    } finally {
      setLogoUploading(false);
    }
  }

  function set<K extends keyof Settings>(field: K, value: Settings[K]) {
    setForm(prev => ({ ...prev, [field]: value }));
    setDirty(true);
  }

  function handleCountryChange(code: string) {
    const country = getCountry(code);
    setForm(prev => ({
      ...prev,
      pays:     code,
      devise:   country.currency,
      timezone: country.timezone,
    }));
    setDirty(true);
  }

  function submit() {
    saveSettings(form);
    setDirty(false);
    toast.success("Paramètres enregistrés");
  }

  function openModeDialog() {
    setSelectedModes([...data.tenant.mode]);
    setModeMessage("");
    setModeDialogOpen(true);
  }

  function toggleMode(mode: string) {
    setSelectedModes(prev =>
      prev.includes(mode) ? prev.filter(m => m !== mode) : [...prev, mode]
    );
  }

  async function handleModeSubmit() {
    if (selectedModes.length === 0) {
      toast.error("Sélectionnez au moins un mode");
      return;
    }
    setModeSubmitting(true);
    try {
      const res = await fetch("/api/me/modes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode_demande: selectedModes, message: modeMessage || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur");
      toast.success("Demande envoyée — en attente de validation");
      setPendingModeRequest(json);
      setModeDialogOpen(false);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    } finally {
      setModeSubmitting(false);
    }
  }

  const currentCountry = getCountry(form.pays || "CI");
  const currencyChanged = form.devise !== currentCountry.currency;

  return (
    <>
      <DashboardHeader title="Paramètres" subtitle="Configurez votre module de réservation" />
      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-6">

          {/* ── Identité de l'organisation ── */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 size={16} className="text-blue-600" />
                Identité de l&apos;organisation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-6 items-start">

                {/* Logo upload */}
                <div className="flex flex-col items-center gap-3 flex-shrink-0">
                  <div
                    className="w-24 h-24 rounded-2xl border-2 border-dashed border-border bg-muted/30 flex items-center justify-center overflow-hidden cursor-pointer hover:border-blue-400 transition-colors relative"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    {form.logo_url ? (
                      <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain p-1" />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-muted-foreground">
                        <Upload size={20} />
                        <span className="text-[10px] text-center leading-tight">Ajouter<br/>un logo</span>
                      </div>
                    )}
                    {logoUploading && (
                      <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-7 px-2"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={logoUploading}
                    >
                      <Upload size={11} className="mr-1" />
                      {form.logo_url ? "Changer" : "Uploader"}
                    </Button>
                    {form.logo_url && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs h-7 px-2 text-red-500 hover:text-red-600"
                        onClick={() => set("logo_url", "")}
                      >
                        <X size={11} />
                      </Button>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground text-center">PNG, JPG, SVG<br/>max 5 Mo</p>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleLogoUpload(file);
                      e.target.value = "";
                    }}
                  />
                </div>

                {/* Nom organisation */}
                <div className="flex-1 space-y-3 w-full">
                  <div className="space-y-1.5">
                    <Label>Nom de l&apos;organisation</Label>
                    <Input
                      placeholder="Ex : Koné Transfers"
                      value={form.nom_organisation}
                      onChange={e => set("nom_organisation", e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Ce nom apparaît en haut de votre page de réservation et dans les emails envoyés aux clients.
                    </p>
                  </div>

                  {/* Aperçu mini reserve page */}
                  {(form.nom_organisation || form.logo_url) && (
                    <div className="rounded-xl border border-border p-3 bg-[#0F172A] flex items-center gap-3">
                      {form.logo_url ? (
                        <img src={form.logo_url} alt="Logo" className="h-8 w-auto object-contain flex-shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {form.nom_organisation.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="text-white text-sm font-bold truncate">{form.nom_organisation}</span>
                      <span className="ml-auto text-[10px] text-white/30 flex-shrink-0">Aperçu lien de réservation</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Ligne 1 : Infos générales + Charte graphique ── */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {/* Informations générales */}
            <Card className="border-0 shadow-sm">
              <CardHeader><CardTitle className="text-base">Informations générales</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>URL de votre site</Label>
                    <Input placeholder="https://mon-site.com" value={form.url_site} onChange={e => set("url_site", e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Titre du formulaire</Label>
                    <Input value={form.titre} onChange={e => set("titre", e.target.value)} />
                  </div>
                </div>

                {/* Pays → auto-fill devise + timezone */}
                <div className="space-y-1.5">
                  <Label>Pays d&apos;exploitation</Label>
                  <select
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-background outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    value={form.pays || "CI"}
                    onChange={e => handleCountryChange(e.target.value)}
                  >
                    {COUNTRIES.map(c => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Définit automatiquement la devise ({currentCountry.currency}) et le fuseau horaire ({currentCountry.timezone})
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Devise</Label>
                    <select
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-background outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      value={form.devise}
                      onChange={e => set("devise", e.target.value)}
                    >
                      {DEVISES.map(d => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                    {!currencyChanged && (
                      <p className="text-xs text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 size={11} /> Correspondant à {currentCountry.flag} {currentCountry.name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Fuseau horaire</Label>
                    <select
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-border bg-background outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      value={form.timezone}
                      onChange={e => set("timezone", e.target.value)}
                    >
                      {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                    </select>
                  </div>
                </div>

                <div className="rounded-xl bg-muted/40 border border-border p-3 flex items-center gap-3">
                  <span className="text-2xl leading-none">{currentCountry.flag}</span>
                  <div>
                    <p className="text-xs font-medium text-foreground">{currentCountry.name} — Format téléphone</p>
                    <p className="text-sm font-mono text-muted-foreground">{currentCountry.dialCode} {currentCountry.phoneFormat}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Charte graphique + Paiements */}
            <div className="space-y-6">
              <Card className="border-0 shadow-sm">
                <CardHeader><CardTitle className="text-base">Charte graphique</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {([
                      { label: "Couleur principale", field: "couleur_principale" as const },
                      { label: "Couleur boutons", field: "couleur_boutons" as const },
                      { label: "Couleur icônes", field: "couleur_icones" as const },
                    ]).map(({ label, field }) => (
                      <div key={field} className="space-y-1.5">
                        <Label>{label}</Label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={form[field]}
                            onChange={e => set(field, e.target.value)}
                            className="w-10 h-10 rounded-lg border border-border cursor-pointer"
                          />
                          <Input
                            value={form[field]}
                            onChange={e => set(field, e.target.value)}
                            className="flex-1 font-mono text-sm"
                            placeholder="#2563EB"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-border p-4 space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Aperçu</p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: form.couleur_principale }} />
                      <div className="flex-1 h-9 rounded-lg flex items-center justify-center text-white text-sm font-medium" style={{ backgroundColor: form.couleur_boutons }}>
                        Réserver
                      </div>
                      <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: form.couleur_icones }} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader><CardTitle className="text-base">Paiements acceptés</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {([
                    { label: "Paiement au chauffeur", desc: "Espèces ou mobile money directement au chauffeur", field: "paiement_chauffeur" as const },
                    { label: "Paiement en ligne", desc: "Stripe — carte bancaire sécurisée (nécessite configuration Stripe)", field: "paiement_en_ligne" as const },
                  ]).map(({ label, desc, field }) => (
                    <div key={field} className="flex items-center justify-between p-4 rounded-xl border border-border">
                      <div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                      <Switch checked={form[field]} onCheckedChange={v => set(field, v)} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* ── Mode Vacances ── */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Moon size={16} className="text-blue-600" />
                Mode vacances
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl border border-border">
                <div>
                  <p className="text-sm font-medium">Activer le mode vacances</p>
                  <p className="text-xs text-muted-foreground">
                    Suspend temporairement la prise de réservations sur votre widget
                  </p>
                </div>
                <Switch
                  checked={form.mode_vacances}
                  onCheckedChange={v => set("mode_vacances", v)}
                />
              </div>
              {form.mode_vacances && (
                <div className="space-y-1.5">
                  <Label>Message affiché aux clients</Label>
                  <Textarea
                    placeholder="Ex : Nous sommes en congés jusqu'au 15 janvier. Réservations reprises le 16."
                    value={form.msg_mode_vacances}
                    onChange={e => set("msg_mode_vacances", e.target.value)}
                    rows={3}
                    className="resize-none"
                  />
                </div>
              )}
              {form.mode_vacances && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <Moon size={14} className="text-amber-600 flex-shrink-0" />
                  <p className="text-xs text-amber-800">
                    Le widget affiche votre message et bloque les nouvelles réservations.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Mode d'exploitation ── */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Layers size={16} className="text-blue-600" />
                Mode d&apos;exploitation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground mb-2">Mode(s) actuel(s)</p>
                <div className="flex gap-2 flex-wrap">
                  {data.tenant.mode.map(m => (
                    <Badge key={m} className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-50">
                      {MODE_BADGE_LABELS[m] ?? m}
                    </Badge>
                  ))}
                </div>
              </div>

              {pendingModeRequest ? (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="flex-1">
                    <p className="text-xs font-medium text-amber-800">Demande en cours de traitement</p>
                    <p className="text-xs text-amber-600 mt-0.5">
                      Vers : {pendingModeRequest.mode_demande.map(m => MODE_BADGE_LABELS[m] ?? m).join(", ")}
                    </p>
                  </div>
                  <Badge className="bg-amber-100 text-amber-700 border border-amber-300 hover:bg-amber-100 flex-shrink-0">
                    En attente
                  </Badge>
                </div>
              ) : (
                <Button variant="outline" className="gap-2" onClick={openModeDialog}>
                  <Layers size={14} />
                  Demander un changement
                </Button>
              )}
            </CardContent>
          </Card>

          {/* ── Bouton enregistrer ── */}
          <div className="flex items-center justify-between">
            {dirty && <p className="text-xs text-amber-600">Modifications non enregistrées</p>}
            <div className="ml-auto">
              <Button className="gap-2 bg-blue-600 hover:bg-blue-700" onClick={submit}>
                <Save size={14} /> Enregistrer les paramètres
              </Button>
            </div>
          </div>

        </div>
      </div>

      <Dialog open={modeDialogOpen} onOpenChange={setModeDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Demander un changement de mode</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Sélectionnez le ou les modes souhaités :</p>
              {ALL_MODES.map(({ value, label }) => (
                <div key={value} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id={`mode-${value}`}
                    checked={selectedModes.includes(value)}
                    onChange={() => toggleMode(value)}
                    className="w-4 h-4 rounded border-border accent-blue-600 cursor-pointer"
                  />
                  <label
                    htmlFor={`mode-${value}`}
                    className="text-sm font-medium cursor-pointer select-none"
                  >
                    {label}
                  </label>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label>Message (optionnel)</Label>
              <Textarea
                placeholder="Expliquez la raison de votre demande…"
                value={modeMessage}
                onChange={e => setModeMessage(e.target.value)}
                rows={3}
                className="resize-none"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setModeDialogOpen(false)} disabled={modeSubmitting}>
                Annuler
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleModeSubmit}
                disabled={modeSubmitting || selectedModes.length === 0}
              >
                {modeSubmitting ? "Envoi…" : "Envoyer la demande"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
