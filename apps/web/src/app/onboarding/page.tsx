"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  User, Building2, Car, Package, MapPin,
  CheckCircle2, ArrowRight, ArrowLeft, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COUNTRIES, getCountry } from "@/lib/countries";

// ─── Types ────────────────────────────────────────────────────────────────────

type AccountType = "PARTICULAR" | "COMPANY";
type Mode = "VTC" | "LOCATION" | "DELIVERY";

interface FormData {
  nom:          string;
  telephone:    string;
  account_type: AccountType;
  entreprise:   string;
  rccm:         string;
  modes:        Mode[];
  pays:         string;
  devise:       string;
}

const MODES: { id: Mode; label: string; desc: string; icon: React.ElementType; color: string }[] = [
  { id: "VTC",      label: "VTC / Taxi",    desc: "Réservation de véhicules avec chauffeur",  icon: Car,     color: "blue" },
  { id: "LOCATION", label: "Location",      desc: "Location de véhicules sans chauffeur",      icon: MapPin,  color: "violet" },
  { id: "DELIVERY", label: "Livraison",     desc: "Coursiers, colis, livraisons à domicile",   icon: Package, color: "emerald" },
];

const STEPS = ["Votre profil", "Type de compte", "Vos activités", "Confirmation"];

// ─── Phone input with dial code prefix ────────────────────────────────────────

function PhoneInput({
  value,
  onChange,
  dialCode,
  flag,
  phoneFormat,
}: {
  value: string;
  onChange: (v: string) => void;
  dialCode: string;
  flag: string;
  phoneFormat: string;
}) {
  return (
    <div className="flex rounded-md overflow-hidden border border-slate-700 focus-within:border-blue-500 transition-colors bg-slate-800">
      <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-700/60 border-r border-slate-600 flex-shrink-0 select-none">
        <span className="text-base leading-none">{flag}</span>
        <span className="text-xs font-mono text-slate-300">{dialCode}</span>
      </div>
      <input
        type="tel"
        placeholder={phoneFormat}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none"
      />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router   = useRouter();
  const { user } = useUser();
  const [step, setStep]       = useState(0);
  const [loading, setLoading] = useState(false);

  const initialCountry = getCountry("CI");
  const [form, setForm] = useState<FormData>({
    nom:          "",
    telephone:    "",
    account_type: "PARTICULAR",
    entreprise:   "",
    rccm:         "",
    modes:        [],
    pays:         "CI",
    devise:       initialCountry.currency,
  });

  const currentCountry = getCountry(form.pays);

  function set<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm(f => ({ ...f, [key]: value }));
  }

  function handleCountryChange(code: string) {
    const country = getCountry(code);
    setForm(f => ({
      ...f,
      pays:      code,
      devise:    country.currency,
      telephone: "",  // reset phone when country changes
    }));
  }

  function toggleMode(mode: Mode) {
    setForm(f => ({
      ...f,
      modes: f.modes.includes(mode) ? f.modes.filter(m => m !== mode) : [...f.modes, mode],
    }));
  }

  function canNext() {
    if (step === 0) return form.nom.trim().length >= 2 && form.telephone.trim().length >= 6;
    if (step === 1) return form.account_type === "PARTICULAR" || (form.entreprise.trim().length >= 2);
    if (step === 2) return form.modes.length >= 1;
    return true;
  }

  async function submit() {
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          // Store full number with dial code if not already prefixed
          telephone: form.telephone.startsWith("+")
            ? form.telephone
            : `${currentCountry.dialCode} ${form.telephone}`,
          email: user?.primaryEmailAddress?.emailAddress,
          clerk_user_id: user?.id,
        }),
      });

      if (!res.ok && res.status !== 409) {
        const msg = await res.text();
        throw new Error(msg);
      }

      router.push("/dashboard");
    } catch (e) {
      toast.error("Une erreur est survenue. Réessayez.");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col items-center justify-center p-4">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-10">
        <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center">
          <span className="text-white font-bold">T</span>
        </div>
        <span className="text-white text-xl font-bold">Tobi Drive</span>
      </div>

      {/* Card */}
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Progress */}
        <div className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-2 mb-4">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all flex-shrink-0",
                  i < step  ? "bg-blue-600 text-white" :
                  i === step ? "bg-blue-600 text-white ring-4 ring-blue-600/20" :
                  "bg-slate-800 text-slate-500"
                )}>
                  {i < step ? <CheckCircle2 size={14} /> : i + 1}
                </div>
                {i < STEPS.length - 1 && (
                  <div className={cn("h-0.5 flex-1 rounded transition-all", i < step ? "bg-blue-600" : "bg-slate-800")} />
                )}
              </div>
            ))}
          </div>
          <h1 className="text-lg font-bold text-white">{STEPS[step]}</h1>
          <p className="text-sm text-slate-400">Étape {step + 1} sur {STEPS.length}</p>
        </div>

        <div className="px-6 pb-6 space-y-4">
          {/* ── Étape 0 : Profil ── */}
          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-slate-300 text-sm">Prénom *</Label>
                  <Input
                    placeholder="Jean"
                    value={user?.firstName ?? ""}
                    disabled
                    className="bg-slate-800/50 border-slate-700 text-slate-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-300 text-sm">Nom *</Label>
                  <Input
                    placeholder="Dupont"
                    value={form.nom}
                    onChange={e => set("nom", e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Email</Label>
                <Input
                  value={user?.primaryEmailAddress?.emailAddress ?? ""}
                  disabled
                  className="bg-slate-800/50 border-slate-700 text-slate-400"
                />
              </div>

              {/* ── Pays → auto-fill devise ── */}
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Pays *</Label>
                <select
                  value={form.pays}
                  onChange={e => handleCountryChange(e.target.value)}
                  className="w-full h-10 rounded-md border border-slate-700 bg-slate-800 text-white px-3 text-sm focus:border-blue-500 outline-none transition-colors"
                >
                  {COUNTRIES.map(c => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* ── Téléphone avec préfixe auto ── */}
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Téléphone *</Label>
                <PhoneInput
                  value={form.telephone}
                  onChange={v => set("telephone", v)}
                  dialCode={currentCountry.dialCode}
                  flag={currentCountry.flag}
                  phoneFormat={currentCountry.phoneFormat}
                />
                <p className="text-xs text-slate-500">
                  Format : {currentCountry.dialCode} {currentCountry.phoneFormat}
                </p>
              </div>

              {/* ── Devise (auto-remplie, modifiable) ── */}
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Devise</Label>
                <div className="flex items-center gap-2">
                  <select
                    value={form.devise}
                    onChange={e => set("devise", e.target.value)}
                    className="flex-1 h-10 rounded-md border border-slate-700 bg-slate-800 text-white px-3 text-sm focus:border-blue-500 outline-none transition-colors"
                  >
                    {COUNTRIES.filter((c, i, arr) =>
                      arr.findIndex(x => x.currency === c.currency) === i
                    ).map(c => (
                      <option key={c.currency} value={c.currency}>
                        {c.currency} — {c.currencyLabel.split(" — ")[1]}
                      </option>
                    ))}
                  </select>
                  {form.devise === currentCountry.currency && (
                    <span className="text-xs text-emerald-400 whitespace-nowrap flex items-center gap-1">
                      <CheckCircle2 size={12} /> Auto
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Devise par défaut pour {currentCountry.name} : <strong className="text-slate-400">{currentCountry.currencyLabel}</strong>
                </p>
              </div>
            </div>
          )}

          {/* ── Étape 1 : Type de compte ── */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {([
                  { id: "PARTICULAR", label: "Particulier", desc: "Je gère ma flotte personnellement", icon: User },
                  { id: "COMPANY",    label: "Entreprise",  desc: "Société, agence ou groupe de flotte", icon: Building2 },
                ] as const).map(({ id, label, desc, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => set("account_type", id)}
                    className={cn(
                      "p-4 rounded-xl border-2 text-left transition-all space-y-2",
                      form.account_type === id
                        ? "border-blue-500 bg-blue-500/10"
                        : "border-slate-700 bg-slate-800/50 hover:border-slate-600"
                    )}
                  >
                    <div className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center",
                      form.account_type === id ? "bg-blue-500/20" : "bg-slate-700"
                    )}>
                      <Icon size={16} className={form.account_type === id ? "text-blue-400" : "text-slate-400"} />
                    </div>
                    <p className="text-sm font-semibold text-white">{label}</p>
                    <p className="text-xs text-slate-400">{desc}</p>
                  </button>
                ))}
              </div>

              {form.account_type === "COMPANY" && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="space-y-1.5">
                    <Label className="text-slate-300 text-sm">Nom de l&apos;entreprise *</Label>
                    <Input
                      placeholder="ACME Transport SARL"
                      value={form.entreprise}
                      onChange={e => set("entreprise", e.target.value)}
                      className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-slate-300 text-sm">RCCM / SIRET</Label>
                    <Input
                      placeholder="CI-ABJ-2024-B-XXXXX"
                      value={form.rccm}
                      onChange={e => set("rccm", e.target.value)}
                      className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Étape 2 : Activités ── */}
          {step === 2 && (
            <div className="space-y-3">
              <p className="text-slate-400 text-sm">Sélectionnez une ou plusieurs activités. Vous pourrez en ajouter d&apos;autres plus tard.</p>
              {MODES.map(({ id, label, desc, icon: Icon, color }) => {
                const selected = form.modes.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => toggleMode(id)}
                    className={cn(
                      "w-full p-4 rounded-xl border-2 text-left flex items-center gap-4 transition-all",
                      selected
                        ? color === "blue"    ? "border-blue-500 bg-blue-500/10"
                        : color === "violet"  ? "border-violet-500 bg-violet-500/10"
                        :                       "border-emerald-500 bg-emerald-500/10"
                        : "border-slate-700 bg-slate-800/50 hover:border-slate-600"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                      selected
                        ? color === "blue"    ? "bg-blue-500/20"
                        : color === "violet"  ? "bg-violet-500/20"
                        :                       "bg-emerald-500/20"
                        : "bg-slate-700"
                    )}>
                      <Icon size={18} className={
                        selected
                          ? color === "blue"   ? "text-blue-400"
                          : color === "violet" ? "text-violet-400"
                          :                      "text-emerald-400"
                          : "text-slate-400"
                      } />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-white">{label}</p>
                      <p className="text-xs text-slate-400">{desc}</p>
                    </div>
                    <div className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0",
                      selected ? "border-blue-500 bg-blue-500" : "border-slate-600"
                    )}>
                      {selected && <CheckCircle2 size={12} className="text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* ── Étape 3 : Confirmation ── */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 space-y-3">
                {[
                  { label: "Nom",        value: `${user?.firstName ?? ""} ${form.nom}` },
                  { label: "Email",      value: user?.primaryEmailAddress?.emailAddress ?? "" },
                  { label: "Téléphone",  value: form.telephone ? `${currentCountry.dialCode} ${form.telephone}` : "—" },
                  { label: "Pays",       value: `${currentCountry.flag} ${currentCountry.name}` },
                  { label: "Compte",     value: form.account_type === "PARTICULAR" ? "Particulier" : `Entreprise — ${form.entreprise}` },
                  { label: "Activités",  value: form.modes.map(m => MODES.find(x => x.id === m)?.label).join(", ") || "—" },
                  { label: "Devise",     value: `${form.devise} — ${currentCountry.currencyLabel.split(" — ")[1] ?? form.devise}` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-slate-400">{label}</span>
                    <span className="text-white font-medium text-right max-w-[60%] truncate">{value}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 text-center">
                En continuant, vous acceptez nos conditions d&apos;utilisation et notre politique de confidentialité.
                Votre compte sera en <strong className="text-slate-400">vérification KYC</strong> jusqu&apos;à validation.
              </p>
            </div>
          )}

          {/* ── Navigation ── */}
          <div className="flex gap-3 pt-2">
            {step > 0 && (
              <Button
                variant="outline"
                onClick={() => setStep(s => s - 1)}
                className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 gap-2"
              >
                <ArrowLeft size={14} /> Retour
              </Button>
            )}
            <Button
              className="flex-1 bg-blue-600 hover:bg-blue-700 gap-2"
              disabled={!canNext() || loading}
              onClick={() => step < STEPS.length - 1 ? setStep(s => s + 1) : submit()}
            >
              {loading ? (
                <><Loader2 size={14} className="animate-spin" /> Création en cours…</>
              ) : step < STEPS.length - 1 ? (
                <>Continuer <ArrowRight size={14} /></>
              ) : (
                <>Créer mon compte <CheckCircle2 size={14} /></>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
