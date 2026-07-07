"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Car, Package, MapPin, Building2, Globe, Upload, X,
  CheckCircle2, ArrowRight, ArrowLeft, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COUNTRIES, getCountry } from "@/lib/countries";
import { formatCurrency } from "@/lib/currency";
import { useLang, type TKey } from "@/contexts/LanguageContext";

// ─── Types ────────────────────────────────────────────────────────────────────

type Mode = "VTC" | "LOCATION" | "DELIVERY";

interface FormData {
  prenom:           string;
  nom:              string;
  email:            string;
  telephone:        string;
  modes:            Mode[];
  pays:             string;
  devise:           string;
  nom_organisation: string;
  url_site:         string;
  logo_url:         string;
}

function getModes(t: (key: TKey) => string): { id: Mode; label: string; desc: string; icon: React.ElementType; color: string; price: number }[] {
  return [
    { id: "VTC",      label: t("ob_mode_vtc_label"),      desc: t("ob_mode_vtc_desc"),      icon: Car,     color: "blue",    price: 0 },
    { id: "LOCATION", label: t("ob_mode_location_label"), desc: t("ob_mode_location_desc"), icon: MapPin,  color: "violet",  price: 0 },
    { id: "DELIVERY", label: t("ob_mode_delivery_label"), desc: t("ob_mode_delivery_desc"), icon: Package, color: "emerald", price: 0 },
  ];
}

function formatModulePrice(price: number, devise: string, freeLabel: string): string {
  return price === 0 ? freeLabel : formatCurrency(price, devise);
}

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

function OnboardingContent() {
  const router   = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get("ref");
  const { user, isLoaded: userLoaded } = useUser();
  const { t } = useLang();
  const MODES = getModes(t);
  const STEPS = [t("ob_step_profile"), t("ob_step_general"), t("ob_step_activities"), t("ob_step_confirm")];
  const [step, setStep]       = useState(0);
  const [loading, setLoading] = useState(false);
  const [checkingTenant, setCheckingTenant] = useState(true);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const countryTouchedRef = useRef(false);

  const initialCountry = getCountry("CI");
  const [form, setForm] = useState<FormData>({
    prenom:           "",
    nom:              "",
    email:            "",
    telephone:        "",
    modes:            [],
    pays:             "CI",
    devise:           initialCountry.currency,
    nom_organisation: "",
    url_site:         "",
    logo_url:         "",
  });

  const currentCountry = getCountry(form.pays);
  const totalPrice = form.modes.reduce((sum, id) => sum + (MODES.find(m => m.id === id)?.price ?? 0), 0);

  // Sécurité : un utilisateur déjà onboardé (tenant existant) n'a rien à faire ici → dashboard.
  // On ne redirige que sur un vrai succès (200 = tenant trouvé) : toute autre réponse (404 = pas
  // de tenant, ou une erreur transitoire) laisse l'accès à l'onboarding plutôt que de bloquer l'utilisateur.
  useEffect(() => {
    if (!userLoaded || !user) { setCheckingTenant(false); return; }
    fetch("/api/me")
      .then(r => {
        if (r.ok) router.replace("/dashboard");
        else setCheckingTenant(false);
      })
      .catch(() => setCheckingTenant(false));
  }, [userLoaded, user, router]);

  // Pré-remplit prénom/email depuis Clerk — l'email n'est pas modifiable (identité vérifiée par Clerk)
  useEffect(() => {
    if (!user) return;
    setForm(f => ({
      ...f,
      prenom: f.prenom || user.firstName || "",
      email:  f.email  || user.primaryEmailAddress?.emailAddress || "",
    }));
  }, [user]);

  // Détecte automatiquement le pays du visiteur (en-tête géo du reverse proxy) et applique
  // sa devise par défaut — tant que l'utilisateur n'a pas lui-même changé le pays.
  useEffect(() => {
    fetch("/api/geo")
      .then(r => r.json())
      .then(({ country }: { country: string | null }) => {
        if (country && !countryTouchedRef.current) handleCountryChange(country);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogoUpload(file: File) {
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/onboarding/upload-logo", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? t("ob_upload_error"));
      set("logo_url", json.url);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : t("ob_upload_logo_error"));
    } finally {
      setLogoUploading(false);
    }
  }

  function set<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm(f => ({ ...f, [key]: value }));
  }

  function handleCountryChange(code: string) {
    countryTouchedRef.current = true;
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
    if (step === 0) return (
      form.prenom.trim().length >= 2 &&
      form.nom.trim().length >= 2 &&
      form.email.trim().includes("@") &&
      form.telephone.trim().length >= 6
    );
    if (step === 1) return form.nom_organisation.trim().length >= 2;
    if (step === 2) return form.modes.length >= 1;
    return true;
  }

  async function submit() {
    setLoading(true);
    try {
      // Synchronise le prénom/nom personnel sur le profil Clerk (identité), distinct du nom
      // de l'organisation qui devient le nom public du tenant.
      try {
        await user?.update({ firstName: form.prenom.trim(), lastName: form.nom.trim() });
      } catch {
        // non-bloquant — le compte peut être créé même si la synchro Clerk échoue
      }

      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          // Store full number with dial code if not already prefixed
          telephone: form.telephone.startsWith("+")
            ? form.telephone
            : `${currentCountry.dialCode} ${form.telephone}`,
          clerk_user_id: user?.id,
          ref_code: refCode || undefined,
        }),
      });

      if (!res.ok && res.status !== 409) {
        const msg = await res.text();
        throw new Error(msg);
      }

      router.push("/dashboard");
    } catch (e) {
      toast.error(t("ob_generic_error"));
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  if (checkingTenant) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-blue-500" />
      </div>
    );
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
          <p className="text-sm text-slate-400">{t("ob_step_progress", { current: step + 1, total: STEPS.length })}</p>
        </div>

        <div className="px-6 pb-6 space-y-4">
          {/* ── Étape 0 : Profil ── */}
          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-slate-300 text-sm">{t("lbl_firstname")} *</Label>
                  <Input
                    placeholder="Jean"
                    value={form.prenom}
                    onChange={e => set("prenom", e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-300 text-sm">{t("lbl_lastname")} *</Label>
                  <Input
                    placeholder="Dupont"
                    value={form.nom}
                    onChange={e => set("nom", e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">{t("lbl_email")}</Label>
                <Input
                  type="email"
                  value={form.email}
                  disabled
                  className="bg-slate-800/50 border-slate-700 text-slate-400"
                />
              </div>

              {/* ── Pays → auto-fill devise ── */}
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">{t("ob_country_label")}</Label>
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
                <Label className="text-slate-300 text-sm">{t("lbl_phone")} *</Label>
                <PhoneInput
                  value={form.telephone}
                  onChange={v => set("telephone", v)}
                  dialCode={currentCountry.dialCode}
                  flag={currentCountry.flag}
                  phoneFormat={currentCountry.phoneFormat}
                />
                <p className="text-xs text-slate-500">
                  {t("ob_phone_format_prefix")} {currentCountry.dialCode} {currentCountry.phoneFormat}
                </p>
              </div>

              {/* ── Devise (auto-remplie, modifiable) ── */}
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">{t("ob_currency_label")}</Label>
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
                      <CheckCircle2 size={12} /> {t("ob_auto")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {t("ob_currency_default", { country: currentCountry.name })} <strong className="text-slate-400">{currentCountry.currencyLabel}</strong>
                </p>
              </div>
            </div>
          )}

          {/* ── Étape 1 : Informations générales ── */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-3">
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
                <div
                  className="w-20 h-20 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/50 flex items-center justify-center overflow-hidden cursor-pointer hover:border-blue-500 transition-colors relative"
                  onClick={() => logoInputRef.current?.click()}
                >
                  {form.logo_url ? (
                    <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain p-1" />
                  ) : (
                    <Upload size={20} className="text-slate-500" />
                  )}
                  {logoUploading && (
                    <div className="absolute inset-0 bg-slate-900/70 flex items-center justify-center">
                      <Loader2 size={16} className="animate-spin text-blue-400" />
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-xs h-7 border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={logoUploading}
                  >
                    {form.logo_url ? t("ob_change_logo") : t("ob_add_logo")}
                  </Button>
                  {form.logo_url && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-xs h-7 text-red-400 hover:text-red-300"
                      onClick={() => set("logo_url", "")}
                    >
                      <X size={12} className="mr-1" /> {t("ob_remove")}
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">{t("ob_logo_hint")}</p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm flex items-center gap-1.5">
                  <Building2 size={13} /> {t("ob_org_name_label")}
                </Label>
                <Input
                  placeholder="Koné Transfers"
                  value={form.nom_organisation}
                  onChange={e => set("nom_organisation", e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                />
                <p className="text-xs text-slate-500">
                  {t("ob_org_name_hint")}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm flex items-center gap-1.5">
                  <Globe size={13} /> {t("ob_website_label")}
                </Label>
                <Input
                  placeholder="https://mon-site.com"
                  value={form.url_site}
                  onChange={e => set("url_site", e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                />
              </div>
            </div>
          )}

          {/* ── Étape 2 : Activités (cards avec prix) ── */}
          {step === 2 && (
            <div className="space-y-3">
              <p className="text-slate-400 text-sm">{t("ob_modules_hint")}</p>
              {MODES.map(({ id, label, desc, icon: Icon, color, price }) => {
                const selected = form.modes.includes(id);
                return (
                  <button
                    key={id}
                    onClick={() => toggleMode(id)}
                    className={cn(
                      "w-full p-4 rounded-xl border-2 text-left transition-all",
                      selected
                        ? color === "blue"    ? "border-blue-500 bg-blue-500/10"
                        : color === "violet"  ? "border-violet-500 bg-violet-500/10"
                        :                       "border-emerald-500 bg-emerald-500/10"
                        : "border-slate-700 bg-slate-800/50 hover:border-slate-600"
                    )}
                  >
                    <div className="flex items-center gap-4">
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
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white">{label}</p>
                        <p className="text-xs text-slate-400">{desc}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={cn("text-sm font-bold", selected ? "text-emerald-400" : "text-slate-300")}>
                          {formatModulePrice(price, form.devise, t("ob_free"))}
                        </p>
                      </div>
                      <div className={cn(
                        "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0",
                        selected ? "border-blue-500 bg-blue-500" : "border-slate-600"
                      )}>
                        {selected && <CheckCircle2 size={12} className="text-white" />}
                      </div>
                    </div>
                    {selected && (
                      <p className="text-xs text-emerald-400/80 mt-2 pt-2 border-t border-slate-700/60">
                        {t("ob_module_unlimited", { label })}
                      </p>
                    )}
                  </button>
                );
              })}

              {form.modes.length >= 2 && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-blue-500/10 border border-blue-500/30">
                  <span className="text-sm text-blue-300 font-medium">{t("ob_total_modules", { count: form.modes.length })}</span>
                  <span className="text-sm font-bold text-white">{formatModulePrice(totalPrice, form.devise, t("ob_free"))}</span>
                </div>
              )}
            </div>
          )}

          {/* ── Étape 3 : Confirmation ── */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 space-y-3">
                {[
                  { label: t("ob_field_org"), value: form.nom_organisation || "—" },
                  { label: t("ob_field_contact"),    value: `${form.prenom} ${form.nom}`.trim() },
                  { label: t("lbl_email"),      value: form.email },
                  { label: t("ob_field_phone"),  value: form.telephone ? `${currentCountry.dialCode} ${form.telephone}` : "—" },
                  { label: t("ob_field_website"),   value: form.url_site || "—" },
                  { label: t("ob_field_country"),       value: `${currentCountry.flag} ${currentCountry.name}` },
                  { label: t("ob_field_modules"),    value: form.modes.map(m => MODES.find(x => x.id === m)?.label).join(", ") || "—" },
                  { label: t("ob_field_total"),      value: formatModulePrice(totalPrice, form.devise, t("ob_free")) },
                  { label: t("ob_field_currency"),     value: `${form.devise} — ${currentCountry.currencyLabel.split(" — ")[1] ?? form.devise}` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-slate-400">{label}</span>
                    <span className="text-white font-medium text-right max-w-[60%] truncate">{value}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 text-center">
                {t("ob_disclaimer_before")} <strong className="text-slate-400">{t("ob_disclaimer_bold")}</strong>.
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
                <ArrowLeft size={14} /> {t("ob_back")}
              </Button>
            )}
            <Button
              className="flex-1 bg-blue-600 hover:bg-blue-700 gap-2"
              disabled={!canNext() || loading}
              onClick={() => step < STEPS.length - 1 ? setStep(s => s + 1) : submit()}
            >
              {loading ? (
                <><Loader2 size={14} className="animate-spin" /> {t("ob_creating")}</>
              ) : step < STEPS.length - 1 ? (
                <>{t("ob_continue")} <ArrowRight size={14} /></>
              ) : (
                <>{t("mk_cta_btn")} <CheckCircle2 size={14} /></>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={null}>
      <OnboardingContent />
    </Suspense>
  );
}
