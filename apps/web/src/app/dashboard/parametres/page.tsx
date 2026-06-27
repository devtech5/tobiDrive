"use client";
import { useState, useEffect } from "react";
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
import { Save, CheckCircle2 } from "lucide-react";

// Build unique currencies from countries list
const DEVISES = Array.from(
  new Map(COUNTRIES.map(c => [c.currency, { value: c.currency, label: c.currencyLabel }])).values()
);

// Build unique timezones from countries list
const TIMEZONES = Array.from(new Set(COUNTRIES.map(c => c.timezone)));

export default function ParametresPage() {
  const { data, saveSettings } = useStore();
  const [form, setForm] = useState<Settings>(data.settings);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setForm(data.settings);
  }, [data.settings]);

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

  const currentCountry = getCountry(form.pays || "CI");
  const currencyChanged = form.devise !== currentCountry.currency;

  return (
    <>
      <DashboardHeader title="Paramètres" subtitle="Configurez votre module de réservation" />
      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-6">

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
    </>
  );
}
