"use client";

import Link from "next/link";
import { useState } from "react";
import {
  MapPin, ArrowRight, CheckCircle2, ChevronDown, Calendar,
  FileText, CreditCard, Clock, Shield, Star, Car, Check,
} from "lucide-react";
import { useLang, type TKey } from "@/contexts/LanguageContext";

// ─── Demo Location ─────────────────────────────────────────────────────────────

const DEMO_CARS = [
  { id: "rav4",   nom: "Toyota RAV4",       places: 5, prixJour: 25000, caution: 150000 },
  { id: "classe", nom: "Mercedes Classe C", places: 5, prixJour: 35000, caution: 200000 },
];

function DemoLocation() {
  const { t } = useLang();
  const [step, setStep]   = useState(1);
  const [carId, setCarId] = useState("rav4");
  const car   = DEMO_CARS.find(c => c.id === carId)!;
  const duree = 3;
  const total = car.prixJour * duree;

  const steps = [t("mkl_demo_step_vehicle_dates"), t("mkl_demo_step_driver"), t("mkv_demo_step_confirm")];

  return (
    <section className="py-20 px-4 sm:px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <span className="text-xs font-semibold text-violet-600 uppercase tracking-widest">{t("mkv_demo_label")}</span>
          <h2 className="text-3xl font-bold text-gray-900 mt-2">{t("mkl_demo_title")}</h2>
          <p className="text-gray-500 mt-2 text-sm">{t("mkv_demo_sub")}</p>
        </div>

        <div className="max-w-md mx-auto">
          <div className="bg-violet-600 text-white text-xs font-bold text-center py-2 rounded-t-2xl tracking-widest">
            {t("mkv_demo_badge")}
          </div>

          <div className="bg-white border border-violet-200 border-t-0 rounded-b-2xl shadow-2xl overflow-hidden">
            {/* Stepper */}
            <div className="flex border-b border-gray-100 px-4 pt-3 pb-0 gap-0">
              {steps.map((s, i) => (
                <div key={s} className="flex-1 flex flex-col items-center pb-3 relative">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold z-10 ${
                    i + 1 < step ? "bg-violet-600 text-white" :
                    i + 1 === step ? "bg-violet-600 text-white ring-4 ring-violet-100" :
                    "bg-gray-100 text-gray-400"
                  }`}>
                    {i + 1 < step ? <Check size={13} /> : i + 1}
                  </div>
                  <span className={`text-[10px] mt-1 font-medium text-center ${i + 1 <= step ? "text-violet-600" : "text-gray-300"}`}>{s}</span>
                  {i < steps.length - 1 && (
                    <div className={`absolute top-3.5 left-1/2 w-full h-0.5 ${i + 1 < step ? "bg-violet-600" : "bg-gray-100"}`} />
                  )}
                </div>
              ))}
            </div>

            <div className="p-5 space-y-4 min-h-[360px]">

              {/* Step 1 — Véhicule & Dates */}
              {step === 1 && (
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t("mkl_demo_choose_vehicle")}</p>
                  <div className="space-y-2">
                    {DEMO_CARS.map(c => (
                      <button
                        key={c.id}
                        onClick={() => setCarId(c.id)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all text-left ${
                          carId === c.id
                            ? "border-violet-600 bg-violet-50"
                            : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${carId === c.id ? "bg-violet-100" : "bg-gray-100"}`}>
                            <Car size={16} className={carId === c.id ? "text-violet-600" : "text-gray-400"} />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{c.nom}</p>
                            <p className="text-xs text-gray-400">{c.places} {t("mkl_demo_places_suffix")} · {c.prixJour.toLocaleString()} XOF/jour</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-400">{t("mkl_demo_deposit_label")}</p>
                          <p className="text-sm font-bold text-gray-700">{c.caution.toLocaleString()}</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t("mkl_demo_dates_section")}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                        <p className="text-xs text-gray-400">{t("mkl_demo_pickup")}</p>
                        <p className="text-sm font-medium text-gray-800 mt-0.5">Lun 30 Juin · 09:00</p>
                      </div>
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                        <p className="text-xs text-gray-400">{t("mkl_demo_return")}</p>
                        <p className="text-sm font-medium text-gray-800 mt-0.5">Jeu 3 Juil · 09:00</p>
                      </div>
                    </div>
                    <div className="bg-violet-50 border border-violet-100 rounded-xl px-4 py-3 flex justify-between items-center">
                      <span className="text-sm text-violet-700 font-medium">{t("mkl_demo_duration_prefix")} {duree} {t("mkl_demo_duration_days")}</span>
                      <span className="font-bold text-violet-800">{total.toLocaleString()} XOF</span>
                    </div>
                  </div>

                  <button onClick={() => setStep(2)} className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm">
                    {t("mkv_demo_continue")}
                  </button>
                </div>
              )}

              {/* Step 2 — Conducteur */}
              {step === 2 && (
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t("mkl_demo_driver_info")}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[[t("lbl_firstname"), "Aminata"], [t("lbl_lastname"), "Diallo"]].map(([label, val]) => (
                      <div key={label} className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{label}</label>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700">{val}</div>
                      </div>
                    ))}
                  </div>
                  {[[t("lbl_phone"), "+225 05 98 76 54"], [t("lbl_email"), "aminata@gmail.com"], [t("mkl_demo_license_label"), "CI-2019-456789"]].map(([label, val]) => (
                    <div key={label} className="space-y-1">
                      <label className="text-xs font-medium text-gray-500">{label}</label>
                      <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700">{val}</div>
                    </div>
                  ))}
                  <div className="bg-gray-50 rounded-xl p-3 text-sm flex justify-between">
                    <span className="text-gray-600">{car.nom} · {duree} {t("mkl_demo_duration_days")}</span>
                    <span className="font-bold text-gray-900">{total.toLocaleString()} XOF</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm hover:bg-gray-50">{t("mkv_demo_back")}</button>
                    <button onClick={() => setStep(3)} className="flex-1 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm">{t("mkv_demo_confirm_btn")}</button>
                  </div>
                </div>
              )}

              {/* Step 3 — Confirmation */}
              {step === 3 && (
                <div className="flex flex-col items-center text-center space-y-4 py-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Check size={32} className="text-emerald-600" strokeWidth={3} />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-gray-900">{t("mkl_demo_confirmed_title")}</p>
                    <p className="text-sm text-gray-500 mt-1">{car.nom} · {duree} {t("mkl_demo_duration_days")} · {total.toLocaleString()} XOF</p>
                  </div>
                  <div className="w-full bg-gray-50 rounded-xl p-4 text-sm space-y-2 text-left">
                    <div className="flex items-center gap-2 text-gray-600"><span>📄</span> {t("mkl_demo_contract_sent")}</div>
                    <div className="flex items-center gap-2 text-gray-600"><span>💳</span> {t("mkl_demo_deposit_blocked_card", { amount: car.caution.toLocaleString() })}</div>
                    <div className="flex items-center gap-2 text-gray-600"><span>📱</span> {t("mkl_demo_sms_confirm")}</div>
                  </div>
                  <button onClick={() => { setStep(1); setCarId("rav4"); }} className="w-full border border-violet-200 text-violet-600 font-semibold py-3 rounded-xl text-sm hover:bg-violet-50 transition-colors">
                    {t("mkl_demo_new_rental")}
                  </button>
                </div>
              )}

            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            {t("mkv_demo_footer_prefix")}{" "}
            <Link href="/sign-up" className="text-violet-600 font-medium hover:underline">{t("mkv_demo_footer_cta")}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function getFeatures(t: (key: TKey) => string) {
  return [
    { title: t("mkl_feat1_title"), desc: t("mkl_feat1_desc") },
    { title: t("mkl_feat2_title"), desc: t("mkl_feat2_desc") },
    { title: t("mkl_feat3_title"), desc: t("mkl_feat3_desc") },
    { title: t("mkl_feat4_title"), desc: t("mkl_feat4_desc") },
    { title: t("mkl_feat5_title"), desc: t("mkl_feat5_desc") },
    { title: t("mkl_feat6_title"), desc: t("mkl_feat6_desc") },
  ];
}

function getFaq(t: (key: TKey) => string) {
  return [
    { q: t("mkl_faq_q1"), a: t("mkl_faq_a1") },
    { q: t("mkl_faq_q2"), a: t("mkl_faq_a2") },
    { q: t("mkl_faq_q3"), a: t("mkl_faq_a3") },
    { q: t("mkl_faq_q4"), a: t("mkl_faq_a4") },
    { q: t("mkl_faq_q5"), a: t("mkl_faq_a5") },
  ];
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors gap-4">
        <span className="font-semibold text-gray-900 text-sm sm:text-base">{q}</span>
        <ChevronDown size={18} className={`text-gray-400 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="px-6 pb-5"><p className="text-sm text-gray-500 leading-relaxed">{a}</p></div>}
    </div>
  );
}

export default function LocationModulePage() {
  const { t } = useLang();
  const FEATURES = getFeatures(t);
  const FAQ = getFaq(t);
  return (
    <div className="min-h-screen bg-white font-sans">

      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-sm">T</span>
            </div>
            <span className="font-bold text-gray-900 text-lg tracking-tight">Tobi Drive</span>
          </Link>
          <div className="hidden md:flex items-center gap-5 text-sm font-medium text-gray-500">
            <Link href="/modules/vtc" className="hover:text-gray-900 transition-colors">VTC</Link>
            <Link href="/modules/livraison" className="hover:text-gray-900 transition-colors">{t("nav_delivery_group")}</Link>
            <Link href="/#tarifs" className="hover:text-gray-900 transition-colors">{t("mkv_nav_bundle")}</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in" className="hidden sm:block text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-1.5">{t("mk_nav_signin")}</Link>
            <Link href="/sign-up" className="text-sm font-semibold bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl transition-colors">{t("mkv_nav_start")}</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 text-white pt-20 pb-28 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 right-10 w-80 h-80 bg-violet-600/10 rounded-full blur-3xl" />
        </div>
        <div className="max-w-4xl mx-auto text-center space-y-6 relative">
          <div className="inline-flex items-center gap-2 bg-violet-500/20 border border-violet-400/30 rounded-full px-4 py-1.5 text-sm text-violet-300 font-medium">
            <MapPin size={13} /> {t("mkl_hero_badge")}
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
            {t("mkl_hero_title_l1")}<br />
            <span className="text-violet-400">{t("mkl_hero_title_l2")}</span>
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            {t("mkl_hero_desc")}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold px-7 py-3.5 rounded-xl transition-colors text-base shadow-lg shadow-violet-600/25">
              {t("mkl_hero_cta1")} <ArrowRight size={16} />
            </Link>
            <Link href="/#tarifs" className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-medium px-7 py-3.5 rounded-xl transition-colors text-base">
              {t("mkv_hero_cta2")}
            </Link>
          </div>
        </div>
      </section>

      {/* Widget mockup */}
      <section className="py-20 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-semibold text-violet-600 uppercase tracking-widest">{t("mkl_mock_label")}</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2 mb-4">{t("mkl_mock_title")}</h2>
            <p className="text-gray-500 leading-relaxed mb-6">{t("mkl_mock_desc")}</p>
            <ul className="space-y-3">
              {[t("mkl_mock_f1"), t("mkl_mock_f2"), t("mkl_mock_f3"), t("mkl_mock_f4"), t("mkl_mock_f5")].map(f => (
                <li key={f} className="flex items-center gap-2.5 text-sm text-gray-700">
                  <CheckCircle2 size={16} className="text-violet-600 flex-shrink-0" /> {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            <div className="bg-slate-900 px-6 py-3 flex items-center gap-3">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/70" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                <div className="w-3 h-3 rounded-full bg-green-500/70" />
              </div>
              <div className="flex-1 bg-slate-800 rounded-lg px-3 py-1 text-xs text-slate-400 text-center">votresite.com</div>
            </div>
            <div className="p-6 space-y-4">
              <h3 className="font-bold text-gray-900">{t("mkl_mock_form_title")}</h3>

              {/* Vehicle card */}
              <div className="border-2 border-violet-600 rounded-2xl p-4 bg-violet-50/30">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
                      <MapPin size={18} className="text-violet-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">Toyota RAV4</p>
                      <p className="text-xs text-gray-500">{t("mkl_mock_car_specs")}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900 text-sm">25 000 XOF</p>
                    <p className="text-xs text-gray-400">{t("mkl_mock_per_day")}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[[t("mkl_mock_pickup_label"), "Lun 30 Juin, 09:00"], [t("mkl_mock_return_label"), "Jeu 3 Juil, 09:00"]].map(([label, val]) => (
                  <div key={label} className="bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                    <span className="text-xs text-gray-400">{label}</span>
                    <p className="text-sm text-gray-700 font-medium mt-0.5">{val}</p>
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                <span className="text-xs text-gray-400">{t("mkl_mock_pickup_place_label")}</span>
                <p className="text-sm text-gray-700 font-medium mt-0.5">{t("mkl_mock_pickup_place")}</p>
              </div>

              <div className="bg-violet-50 rounded-xl p-3 border border-violet-100">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">3 jours × 25 000 XOF</span>
                  <span className="font-bold text-gray-900">75 000 XOF</span>
                </div>
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>{t("mkl_mock_deposit_blocked")}</span>
                  <span>150 000 XOF</span>
                </div>
              </div>

              <button className="w-full bg-violet-600 text-white font-semibold py-3 rounded-xl text-sm">
                {t("mkl_mock_reserve_btn")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <DemoLocation />

      {/* Features */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-violet-600 uppercase tracking-widest">{t("mkv_features_label")}</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">{t("mkl_features_title")}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(f => (
              <div key={f.title} className="bg-gray-50 rounded-2xl p-6 border border-gray-100 space-y-2">
                <h3 className="font-bold text-gray-900">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits strip */}
      <section className="py-10 px-4 bg-violet-600 text-white">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: Calendar, label: t("mkl_ben1") },
            { icon: CreditCard, label: t("mkl_ben2") },
            { icon: FileText, label: t("mkl_ben3") },
            { icon: Shield, label: t("mkl_ben4") },
          ].map(b => (
            <div key={b.label} className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-3">
              <b.icon size={15} className="text-violet-200 flex-shrink-0" />
              <span className="text-sm font-medium">{b.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonial */}
      <section className="py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center space-y-4">
            <div className="flex justify-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={16} className="text-amber-400 fill-amber-400" />)}
            </div>
            <p className="text-gray-600 leading-relaxed text-lg italic">
              &ldquo;{t("mkl_testi_text")}&rdquo;
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <div className="w-10 h-10 rounded-full bg-violet-600 flex items-center justify-center text-white text-sm font-bold">AD</div>
              <div className="text-left">
                <p className="font-semibold text-gray-900 text-sm">Aminata Diallo</p>
                <p className="text-xs text-gray-400">{t("mkl_testi_role")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-violet-600 uppercase tracking-widest">{t("mkl_pricing_label")}</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">{t("mkv_pricing_title")}</h2>
            <p className="text-gray-500 mt-2 text-sm">{t("mkv_pricing_sub")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                plan: t("mkl_plan_particular_title"),
                desc: t("mkl_plan_particular_desc"),
                highlight: false,
                features: [t("mkl_plan_particular_f1"), t("mkl_plan_particular_f2"), t("mkl_plan_particular_f3"), t("mkl_plan_particular_f4"), t("mkl_plan_particular_f5"), t("mkl_plan_particular_f6")],
              },
              {
                plan: t("mkl_plan_enterprise_title"),
                desc: t("mkl_plan_enterprise_desc"),
                highlight: true,
                features: [t("mkl_plan_enterprise_f1"), t("mkl_plan_enterprise_f2"), t("mkl_plan_enterprise_f3"), t("mkl_plan_enterprise_f4"), t("mkl_plan_enterprise_f5"), t("mkl_plan_enterprise_f6")],
              },
            ].map(p => (
              <div key={p.plan} className={`rounded-2xl p-6 space-y-5 ${p.highlight ? "bg-violet-600 text-white shadow-xl shadow-violet-600/25" : "bg-white border border-gray-100 shadow-sm"}`}>
                <div>
                  <p className={`font-bold text-xl ${p.highlight ? "text-white" : "text-gray-900"}`}>{p.plan}</p>
                  <p className={`text-sm mt-1 ${p.highlight ? "text-violet-200" : "text-gray-500"}`}>{p.desc}</p>
                </div>
                <ul className="space-y-2.5">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 size={15} className={`flex-shrink-0 mt-0.5 ${p.highlight ? "text-violet-200" : "text-violet-600"}`} />
                      <span className={p.highlight ? "text-violet-50" : "text-gray-600"}>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/sign-up" className={`block text-center font-semibold py-3 rounded-xl transition-colors text-sm ${p.highlight ? "bg-white text-violet-600 hover:bg-violet-50" : "bg-violet-600 text-white hover:bg-violet-700"}`}>
                  {t("mkv_plan_start")}
                </Link>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl text-center">
            <p className="text-sm font-semibold text-amber-800">{t("mkl_cross_sell_title")}</p>
            <p className="text-xs text-amber-600 mt-1">{t("mkv_cross_sell_prefix")} <Link href="/#tarifs" className="font-bold underline">{t("mk_price_bundle_title")}</Link> {t("mkv_cross_sell_suffix")}</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">{t("mkl_faq_title")}</h2>
          <div className="space-y-3">
            {FAQ.map(item => <FaqItem key={item.q} q={item.q} a={item.a} />)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-slate-950 text-white text-center space-y-5">
        <h2 className="text-3xl sm:text-4xl font-bold">{t("mkl_cta_title")}</h2>
        <p className="text-slate-400 max-w-lg mx-auto">{t("mkl_cta_desc")}</p>
        <Link href="/sign-up" className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold px-8 py-4 rounded-xl transition-colors shadow-lg shadow-violet-600/25">
          {t("mk_cta_btn")} <ArrowRight size={16} />
        </Link>
        <p className="text-xs text-slate-500">{t("mkv_cta_footer")}</p>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center"><span className="text-white font-bold text-xs">T</span></div>
            <span className="font-semibold text-white">Tobi Drive</span>
          </Link>
          <div className="flex gap-4">
            <Link href="/modules/vtc" className="hover:text-slate-300">{t("mkl_footer_vtc")}</Link>
            <Link href="/modules/livraison" className="hover:text-slate-300">{t("mkl_footer_liv")}</Link>
            <Link href="/#tarifs" className="hover:text-slate-300">{t("mkv_nav_bundle")}</Link>
          </div>
          <p>{t("mkv_footer_copyright")}</p>
        </div>
      </footer>
    </div>
  );
}
