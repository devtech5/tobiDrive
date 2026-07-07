"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Phone, Mail, MessageCircle, MapPin, Car, Star, CheckCircle2, Loader2, ArrowRight, ArrowLeft, Users, Briefcase, ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/currency";
import { COUNTRIES } from "@/lib/countries";
import { APP_URL } from "@/lib/constants";
import { useLang, type Lang } from "@/contexts/LanguageContext";

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

const VISITOR_DEVISES = Array.from(new Set(COUNTRIES.map(c => c.currency))).sort();

// Convertit un montant (dans la devise de l'opérateur) vers la devise choisie par le visiteur, à titre indicatif uniquement — la facturation réelle reste dans la devise de l'opérateur.
function usePriceConverter(operatorDevise: string) {
  const [visitorDevise, setVisitorDevise] = useState(operatorDevise);
  const [rate, setRate] = useState<number | null>(1);

  useEffect(() => {
    if (visitorDevise === operatorDevise) { setRate(1); return; }
    let cancelled = false;
    setRate(null);
    fetch(`/api/currency/rates?base=${operatorDevise}`)
      .then(r => r.json())
      .then(data => { if (!cancelled) setRate(data.rates?.[visitorDevise] ?? null); })
      .catch(() => { if (!cancelled) setRate(null); });
    return () => { cancelled = true; };
  }, [visitorDevise, operatorDevise]);

  function displayPrice(amount: number) {
    const real = formatCurrency(amount, operatorDevise);
    if (visitorDevise === operatorDevise) return real;
    if (rate == null) return real;
    return `${real} · ≈ ${formatCurrency(amount * rate, visitorDevise)}`;
  }

  return { visitorDevise, setVisitorDevise, displayPrice };
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Vehicle {
  id: string;
  nom: string;
  type: string;
  passagers: number | null;
  bagages: number | null;
  tarif_base: number;
  tarif_km: number | null;
  tarif_minimum: number | null;
  photos: string[];
}

interface Settings {
  titre: string | null;
  logo_url: string | null;
  cover_url: string | null;
  slogan: string | null;
  description: string | null;
  couleur_principale: string | null;
  couleur_bouton: string | null;
  couleur_texte: string | null;
  couleur_fond: string | null;
  police: string | null;
  devise: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  twitter_url: string | null;
  whatsapp_number: string | null;
  remove_branding: boolean;
}

interface Tenant {
  id: string;
  nom: string;
  email: string;
  telephone: string | null;
  slug: string;
  widget_token: string;
  settings: Settings | null;
  vehicles: Vehicle[];
}

// ─── Booking Form ─────────────────────────────────────────────────────────────

interface BookingFormData {
  vehicle_id: string;
  client_prenom: string;
  client_nom: string;
  client_email: string;
  client_telephone: string;
  depart_adresse: string;
  arrivee_adresse: string;
  date_aller: string;
  passagers: number;
  bagages: number;
  notes: string;
}

function BookingForm({ tenant, devise, displayPrice }: { tenant: Tenant; devise: string; displayPrice: (amount: number) => string }) {
  const { t, lang } = useLang();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState<BookingFormData>({
    vehicle_id: tenant.vehicles[0]?.id ?? "",
    client_prenom: "",
    client_nom: "",
    client_email: "",
    client_telephone: "",
    depart_adresse: "",
    arrivee_adresse: "",
    date_aller: "",
    passagers: 1,
    bagages: 0,
    notes: "",
  });

  function set<K extends keyof BookingFormData>(key: K, val: BookingFormData[K]) {
    setForm(f => ({ ...f, [key]: val }));
  }

  const selectedVehicle = tenant.vehicles.find(v => v.id === form.vehicle_id);

  function canNext() {
    if (step === 0) return !!form.vehicle_id && !!form.depart_adresse && !!form.arrivee_adresse && !!form.date_aller;
    if (step === 1) return form.client_prenom.length >= 2 && form.client_nom.length >= 2 && form.client_email.includes("@") && form.client_telephone.length >= 8;
    return true;
  }

  async function submit() {
    setLoading(true);
    try {
      const res = await fetch(`/api/widget/${tenant.widget_token}/booking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicle_id: form.vehicle_id,
          client_prenom: form.client_prenom,
          client_nom: form.client_nom,
          client_email: form.client_email,
          client_telephone: form.client_telephone,
          client_notes: form.notes,
          depart_adresse: form.depart_adresse,
          depart_lat: 0, depart_lng: 0,
          arrivee_adresse: form.arrivee_adresse,
          arrivee_lat: 0, arrivee_lng: 0,
          date_aller: new Date(form.date_aller).toISOString(),
          passagers: form.passagers,
          bagages: form.bagages,
          devise,
        }),
      });
      if (!res.ok) throw new Error("Erreur");
      setSuccess(true);
    } catch {
      alert(t("pro_error_generic"));
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="text-center py-10 space-y-4">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
          <CheckCircle2 size={32} className="text-green-600" />
        </div>
        <h3 className="text-xl font-bold">{t("pro_booking_sent_title")}</h3>
        <p className="text-gray-500 text-sm">{t("pro_booking_sent_desc")}</p>
        <button onClick={() => { setSuccess(false); setStep(0); }} className="text-sm text-blue-600 hover:underline">{t("pro_new_booking")}</button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stepper */}
      <div className="flex items-center gap-2">
        {[t("pro_step_route"), t("pro_step_info"), t("pro_step_confirm")].map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0",
              i <= step ? "text-white" : "bg-gray-100 text-gray-400"
            )} style={i <= step ? { backgroundColor: tenant.settings?.couleur_bouton ?? "#2563EB" } : {}}>
              {i < step ? <CheckCircle2 size={14} /> : i + 1}
            </div>
            <span className={cn("text-xs flex-shrink-0", i <= step ? "font-semibold text-gray-800" : "text-gray-400")}>{s}</span>
            {i < 2 && <div className={cn("h-px flex-1", i < step ? "bg-blue-500" : "bg-gray-200")} style={i < step ? { backgroundColor: tenant.settings?.couleur_bouton ?? "#2563EB" } : {}} />}
          </div>
        ))}
      </div>

      {/* Step 0 — Trajet */}
      {step === 0 && (
        <div className="space-y-4">
          {tenant.vehicles.length > 1 && (
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">{t("pro_vehicle_label")}</label>
              <div className="grid gap-2">
                {tenant.vehicles.map(v => (
                  <button
                    key={v.id}
                    onClick={() => set("vehicle_id", v.id)}
                    className={cn(
                      "p-3 rounded-xl border-2 text-left flex items-center gap-3 transition-all",
                      form.vehicle_id === v.id ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"
                    )}
                    style={form.vehicle_id === v.id ? { borderColor: tenant.settings?.couleur_bouton ?? "#2563EB", background: `${tenant.settings?.couleur_bouton ?? "#2563EB"}10` } : {}}
                  >
                    <Car size={18} className="text-gray-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">{v.nom}</p>
                      <p className="text-xs text-gray-500">{v.passagers} {t("pro_pass_abbr")} • {t("pro_starting_from")} {displayPrice(v.tarif_base)}</p>
                    </div>
                    {form.vehicle_id === v.id && <CheckCircle2 size={16} className="text-blue-600 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("pro_departure_label")}</label>
            <input
              type="text"
              placeholder="Ex: Aéroport Félix Houphouët-Boigny"
              value={form.depart_adresse}
              onChange={e => set("depart_adresse", e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("pro_arrival_label")}</label>
            <input
              type="text"
              placeholder="Ex: Plateau, Abidjan"
              value={form.arrivee_adresse}
              onChange={e => set("arrivee_adresse", e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("pro_datetime_label")}</label>
            <input
              type="datetime-local"
              value={form.date_aller}
              onChange={e => set("date_aller", e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">{t("pro_passengers_label")}</label>
              <div className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-2">
                <button onClick={() => set("passagers", Math.max(1, form.passagers - 1))} className="w-6 h-6 rounded-full bg-gray-100 text-sm flex items-center justify-center">−</button>
                <span className="flex-1 text-center text-sm font-medium">{form.passagers}</span>
                <button onClick={() => set("passagers", Math.min(selectedVehicle?.passagers ?? 8, form.passagers + 1))} className="w-6 h-6 rounded-full bg-gray-100 text-sm flex items-center justify-center">+</button>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">{t("pro_luggage_label")}</label>
              <div className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-2">
                <button onClick={() => set("bagages", Math.max(0, form.bagages - 1))} className="w-6 h-6 rounded-full bg-gray-100 text-sm flex items-center justify-center">−</button>
                <span className="flex-1 text-center text-sm font-medium">{form.bagages}</span>
                <button onClick={() => set("bagages", Math.min(selectedVehicle?.bagages ?? 8, form.bagages + 1))} className="w-6 h-6 rounded-full bg-gray-100 text-sm flex items-center justify-center">+</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 1 — Infos client */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">{t("lbl_firstname")} *</label>
              <input type="text" value={form.client_prenom} onChange={e => set("client_prenom", e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Jean" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">{t("lbl_lastname")} *</label>
              <input type="text" value={form.client_nom} onChange={e => set("client_nom", e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Dupont" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("lbl_email")} *</label>
            <input type="email" value={form.client_email} onChange={e => set("client_email", e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="jean@exemple.com" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("lbl_phone")} *</label>
            <input type="tel" value={form.client_telephone} onChange={e => set("client_telephone", e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="+225 07 00 00 00 00" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("pro_notes_label")}</label>
            <textarea value={form.notes} onChange={e => set("notes", e.target.value)} rows={3} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" placeholder={t("pro_notes_placeholder")} />
          </div>
        </div>
      )}

      {/* Step 2 — Récapitulatif */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            {[
              { label: t("pro_recap_vehicle"),  value: selectedVehicle?.nom ?? "—" },
              { label: t("pro_recap_departure"),    value: form.depart_adresse },
              { label: t("pro_recap_arrival"),   value: form.arrivee_adresse },
              { label: t("pro_recap_date"),      value: form.date_aller ? new Date(form.date_aller).toLocaleString(LOCALE_BY_LANG[lang]) : "—" },
              { label: t("pro_recap_client"),    value: `${form.client_prenom} ${form.client_nom}` },
              { label: t("pro_recap_passengers"), value: String(form.passagers) },
            ].map(row => (
              <div key={row.label} className="flex justify-between text-sm gap-4">
                <span className="text-gray-500 flex-shrink-0">{row.label}</span>
                <span className="font-medium text-right text-gray-800 truncate">{row.value}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 text-center">{t("pro_recap_note")}</p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-3">
        {step > 0 && (
          <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
            <ArrowLeft size={14} /> {t("ob_back")}
          </button>
        )}
        <button
          onClick={() => step < 2 ? setStep(s => s + 1) : submit()}
          disabled={!canNext() || loading}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50"
          style={{ backgroundColor: tenant.settings?.couleur_bouton ?? "#2563EB" }}
        >
          {loading ? <><Loader2 size={14} className="animate-spin" /> {t("pro_sending")}</> :
           step < 2 ? <>{t("ob_continue")} <ArrowRight size={14} /></> :
           <>{t("pro_confirm_booking")} <CheckCircle2 size={14} /></>}
        </button>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ProPageClient({ tenant }: { tenant: Tenant }) {
  const { t } = useLang();
  const s = tenant.settings;
  const devise = s?.devise ?? "XOF";
  const primaryColor = s?.couleur_principale ?? "#1e293b";
  const btnColor = s?.couleur_bouton ?? "#2563EB";
  const { visitorDevise, setVisitorDevise, displayPrice } = usePriceConverter(devise);

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: `${s?.police ?? "Inter"}, system-ui, sans-serif` }}>
      {/* Header */}
      <header style={{ backgroundColor: primaryColor }} className="text-white">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {s?.logo_url ? (
              <Image src={s.logo_url} alt={tenant.nom} width={40} height={40} className="rounded-lg object-contain bg-white" />
            ) : (
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg" style={{ backgroundColor: btnColor }}>
                {tenant.nom.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-bold text-lg leading-tight">{tenant.nom}</h1>
              {s?.slogan && <p className="text-xs opacity-70">{s.slogan}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {tenant.telephone && (
              <a href={`tel:${tenant.telephone}`} className="flex items-center gap-1.5 text-sm opacity-90 hover:opacity-100">
                <Phone size={14} /> <span className="hidden sm:inline">{tenant.telephone}</span>
              </a>
            )}
            {s?.whatsapp_number && (
              <a
                href={`https://wa.me/${s.whatsapp_number.replace(/\D/g, "")}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-sm bg-green-500 hover:bg-green-600 px-3 py-1.5 rounded-full transition-colors"
              >
                <MessageCircle size={14} /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Cover */}
      {s?.cover_url && (
        <div className="relative h-48 sm:h-64 overflow-hidden">
          <Image src={s.cover_url} alt="Cover" fill className="object-cover" />
          <div className="absolute inset-0 bg-black/30" />
        </div>
      )}

      {/* Main content */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left — Info + véhicules */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            {s?.description && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <p className="text-gray-600 text-sm leading-relaxed">{s.description}</p>
              </div>
            )}

            {/* Véhicules */}
            {tenant.vehicles.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Car size={18} /> {t("pro_our_vehicles")}
                  </h2>
                  <label className="flex items-center gap-1.5 text-xs text-gray-500">
                    <ArrowLeftRight size={12} />
                    {t("pro_see_prices_in")}
                    <select
                      value={visitorDevise}
                      onChange={e => setVisitorDevise(e.target.value)}
                      className="border border-gray-200 rounded-lg px-1.5 py-1 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {VISITOR_DEVISES.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {tenant.vehicles.map(v => (
                    <div key={v.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
                      {v.photos[0] ? (
                        <div className="relative h-32 rounded-xl overflow-hidden">
                          <Image src={v.photos[0]} alt={v.nom} fill className="object-cover" />
                        </div>
                      ) : (
                        <div className="h-32 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                          <Car size={32} className="text-gray-400" />
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-gray-900">{v.nom}</p>
                        <p className="text-xs text-gray-500 capitalize">{v.type.toLowerCase()}</p>
                      </div>
                      <div className="flex gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1"><Users size={11} /> {v.passagers ?? "—"} {t("pro_pass_abbr")}</span>
                        <span className="flex items-center gap-1"><Briefcase size={11} /> {v.bagages ?? "—"} {t("chf_bag_abbr")}</span>
                      </div>
                      <div className="pt-1 border-t border-gray-100">
                        <p className="text-sm font-bold" style={{ color: btnColor }}>
                          {t("pro_starting_from")} {displayPrice(v.tarif_base)}
                        </p>
                        {v.tarif_km && v.tarif_km > 0 && (
                          <p className="text-xs text-gray-400">+ {displayPrice(v.tarif_km)}/km</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contact */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-3">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Phone size={16} /> {t("mk_footer_contact")}
              </h2>
              <div className="space-y-2">
                {tenant.telephone && (
                  <a href={`tel:${tenant.telephone}`} className="flex items-center gap-3 text-sm text-gray-700 hover:text-blue-600 transition-colors">
                    <Phone size={14} className="text-gray-400" />
                    {tenant.telephone}
                  </a>
                )}
                <a href={`mailto:${tenant.email}`} className="flex items-center gap-3 text-sm text-gray-700 hover:text-blue-600 transition-colors">
                  <Mail size={14} className="text-gray-400" />
                  {tenant.email}
                </a>
                {s?.whatsapp_number && (
                  <a
                    href={`https://wa.me/${s.whatsapp_number.replace(/\D/g, "")}`}
                    target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-3 text-sm text-green-600 hover:text-green-700 transition-colors"
                  >
                    <MessageCircle size={14} />
                    {t("pro_whatsapp_prefix")} {s.whatsapp_number}
                  </a>
                )}
              </div>
            </div>

            {/* Avantages */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Star size={16} /> {t("pro_why_us")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { icon: CheckCircle2, label: t("pro_adv1_label"), desc: t("pro_adv1_desc") },
                  { icon: Star,         label: t("pro_adv2_label"),   desc: t("pro_adv2_desc") },
                  { icon: MapPin,       label: t("pro_adv3_label"), desc: t("pro_adv3_desc") },
                ].map(({ icon: Icon, label, desc }) => (
                  <div key={label} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${btnColor}15` }}>
                      <Icon size={14} style={{ color: btnColor }} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{label}</p>
                      <p className="text-xs text-gray-400">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right — Formulaire de réservation */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h2 className="text-base font-bold text-gray-900 mb-4">
                {s?.titre ?? t("pro_book_now")}
              </h2>
              {tenant.vehicles.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">{t("pro_no_vehicles")}</p>
              ) : (
                <BookingForm tenant={tenant} devise={devise} displayPrice={displayPrice} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      {!s?.remove_branding && (
        <footer className="text-center py-4 text-xs text-gray-400 border-t border-gray-100">
          {t("pro_powered_by")} <a href={APP_URL} className="text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">Tobi Drive</a>
        </footer>
      )}
    </div>
  );
}
