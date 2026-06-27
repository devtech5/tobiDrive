"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Car, ArrowRight, CheckCircle2, ChevronDown, Zap, Bell, MapPin,
  Clock, Shield, Users, BarChart3, Smartphone, Star, Check,
} from "lucide-react";

// ─── Demo VTC ─────────────────────────────────────────────────────────────────

const DEMO_VEHICLES = [
  { id: "berline", nom: "Berline Confort", passagers: 4, tarif: 9200, desc: "14 km · 22 min" },
  { id: "van",     nom: "Van Business",   passagers: 7, tarif: 13500, desc: "14 km · 22 min" },
];

function DemoVtc() {
  const [step, setStep]         = useState(1);
  const [vehicleId, setVehicleId] = useState("berline");
  const vehicle = DEMO_VEHICLES.find(v => v.id === vehicleId)!;

  const steps = ["Trajet", "Estimation", "Vos infos", "Confirmation"];

  return (
    <section className="py-20 px-4 sm:px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Démo interactive</span>
          <h2 className="text-3xl font-bold text-gray-900 mt-2">Essayez le widget VTC</h2>
          <p className="text-gray-500 mt-2 text-sm">Expérience identique à ce que verront vos clients sur votre site.</p>
        </div>

        <div className="max-w-md mx-auto">
          {/* Demo badge */}
          <div className="bg-blue-600 text-white text-xs font-bold text-center py-2 rounded-t-2xl tracking-widest">
            DÉMO — DONNÉES FICTIVES
          </div>

          <div className="bg-white border border-blue-200 border-t-0 rounded-b-2xl shadow-2xl overflow-hidden">
            {/* Stepper */}
            <div className="flex border-b border-gray-100 px-4 pt-3 pb-0 gap-0">
              {steps.map((s, i) => (
                <div key={s} className="flex-1 flex flex-col items-center pb-3 relative">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold z-10 ${
                    i + 1 < step ? "bg-blue-600 text-white" :
                    i + 1 === step ? "bg-blue-600 text-white ring-4 ring-blue-100" :
                    "bg-gray-100 text-gray-400"
                  }`}>
                    {i + 1 < step ? <Check size={13} /> : i + 1}
                  </div>
                  <span className={`text-[10px] mt-1 font-medium ${i + 1 <= step ? "text-blue-600" : "text-gray-300"}`}>{s}</span>
                  {i < steps.length - 1 && (
                    <div className={`absolute top-3.5 left-1/2 w-full h-0.5 ${i + 1 < step ? "bg-blue-600" : "bg-gray-100"}`} />
                  )}
                </div>
              ))}
            </div>

            <div className="p-5 space-y-4 min-h-[340px]">

              {/* Step 1 — Trajet */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 bg-blue-50 rounded-xl px-4 py-3 border border-blue-200">
                      <div className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-gray-400">Départ</p>
                        <p className="text-sm font-medium text-gray-900">Aéroport FHB, Abidjan</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 bg-emerald-50 rounded-xl px-4 py-3 border border-emerald-200">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-gray-400">Arrivée</p>
                        <p className="text-sm font-medium text-gray-900">Hôtel Ivoire, Cocody</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1 bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 text-sm text-gray-700">📅 Jeu 26 Juin · 14:30</div>
                      <div className="bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 text-sm text-gray-700">Aller simple</div>
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Choisissez votre véhicule</p>
                  <div className="space-y-2">
                    {DEMO_VEHICLES.map(v => (
                      <button
                        key={v.id}
                        onClick={() => setVehicleId(v.id)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all text-left ${
                          vehicleId === v.id
                            ? "border-blue-600 bg-blue-50"
                            : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${vehicleId === v.id ? "bg-blue-100" : "bg-gray-100"}`}>
                            <Car size={16} className={vehicleId === v.id ? "text-blue-600" : "text-gray-400"} />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{v.nom}</p>
                            <p className="text-xs text-gray-400">{v.passagers} passagers · {v.desc}</p>
                          </div>
                        </div>
                        <p className="font-bold text-gray-900 text-sm">{v.tarif.toLocaleString()} XOF</p>
                      </button>
                    ))}
                  </div>

                  <button onClick={() => setStep(2)} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm">
                    Continuer →
                  </button>
                </div>
              )}

              {/* Step 2 — Estimation */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                        <Car size={18} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{vehicle.nom}</p>
                        <p className="text-xs text-gray-500">{vehicle.passagers} passagers · {vehicle.desc}</p>
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 space-y-1 border-t border-blue-100 pt-3">
                      <div className="flex justify-between"><span>Aéroport FHB → Hôtel Ivoire</span><span className="font-medium text-gray-700">14 km</span></div>
                      <div className="flex justify-between"><span>Durée estimée</span><span className="font-medium text-gray-700">22 min</span></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Détail du tarif</p>
                    <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                      <div className="flex justify-between text-gray-600"><span>Tarif de base</span><span>5 000 XOF</span></div>
                      <div className="flex justify-between text-gray-600"><span>9 km × 470 XOF/km</span><span>4 230 XOF</span></div>
                      {vehicle.id === "van" && <div className="flex justify-between text-gray-600"><span>Supplément Van</span><span>4 270 XOF</span></div>}
                      <div className="flex justify-between font-bold text-gray-900 border-t border-gray-200 pt-2 text-base">
                        <span>Total</span><span>{vehicle.tarif.toLocaleString()} XOF</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm hover:bg-gray-50">
                      ← Retour
                    </button>
                    <button onClick={() => setStep(3)} className="flex-2 flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm">
                      Réserver →
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3 — Client */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[["Prénom", "Jean"], ["Nom", "Kouassi"]].map(([label, val]) => (
                      <div key={label} className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{label}</label>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700">{val}</div>
                      </div>
                    ))}
                  </div>
                  {[["Email", "jean.kouassi@gmail.com"], ["Téléphone", "+225 07 12 34 56"]].map(([label, val]) => (
                    <div key={label} className="space-y-1">
                      <label className="text-xs font-medium text-gray-500">{label}</label>
                      <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700">{val}</div>
                    </div>
                  ))}
                  <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded" />
                    Payer à bord (auprès du chauffeur)
                  </label>
                  <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-500 flex justify-between">
                    <span>{vehicle.nom}</span>
                    <span className="font-bold text-gray-900">{vehicle.tarif.toLocaleString()} XOF</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setStep(2)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm hover:bg-gray-50">
                      ← Retour
                    </button>
                    <button onClick={() => setStep(4)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm">
                      Confirmer →
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4 — Confirmation */}
              {step === 4 && (
                <div className="flex flex-col items-center text-center space-y-4 py-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Check size={32} className="text-emerald-600" strokeWidth={3} />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-gray-900">Réservation confirmée !</p>
                    <p className="text-sm text-gray-500 mt-1">Référence <span className="font-mono font-bold text-gray-800">#TBD-X7K2P9</span></p>
                  </div>
                  <div className="w-full bg-gray-50 rounded-xl p-4 text-sm space-y-2 text-left">
                    <div className="flex items-center gap-2 text-gray-600"><span>📧</span> Email envoyé à jean.kouassi@gmail.com</div>
                    <div className="flex items-center gap-2 text-gray-600"><span>📱</span> SMS envoyé au +225 07 12 34 56</div>
                    <div className="flex items-center gap-2 text-gray-600"><span>💬</span> WhatsApp envoyé</div>
                  </div>
                  <button onClick={() => { setStep(1); setVehicleId("berline"); }} className="w-full border border-blue-200 text-blue-600 font-semibold py-3 rounded-xl text-sm hover:bg-blue-50 transition-colors">
                    Nouvelle réservation
                  </button>
                </div>
              )}

            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            Votre widget sera personnalisé à vos couleurs et intégré en 2 lignes de code.{" "}
            <Link href="/sign-up" className="text-blue-600 font-medium hover:underline">Créer mon compte →</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  { title: "Widget 4 étapes", desc: "Trajet → Estimation → Infos client → Confirmation. Intégrable en 2 lignes de code." },
  { title: "Calcul tarifaire automatique", desc: "Forfaits fixes, tarif au km, majorations horaires/jours, frais d'approche, codes promo." },
  { title: "Gestion des chauffeurs", desc: "Profils, affectation en 1 clic, espace chauffeur dédié mobile, statuts en temps réel." },
  { title: "Notifications multi-canaux", desc: "Email, SMS et WhatsApp envoyés automatiquement au client et à l'opérateur à chaque réservation." },
  { title: "Google Maps intégré", desc: "Autocomplete d'adresses, carte interactive, calcul distance + durée via Google Directions API." },
  { title: "Options & accessibilité", desc: "Siège bébé/rehausseur, PMR (fauteuil roulant, aide montée), aller-retour, numéro de vol." },
];

const TESTIMONIALS = [
  {
    name: "Kouamé Bamba",
    role: "Opérateur VTC — Abidjan",
    avatar: "KB",
    text: "Avant Tobi Drive, je gérais mes réservations par WhatsApp. Maintenant mes clients reçoivent une confirmation automatique et j'affecte les courses en 2 clics. Mes revenus ont augmenté de 40%.",
    stars: 5,
  },
  {
    name: "Fatou Camara",
    role: "Taxi Premium — Dakar",
    avatar: "FC",
    text: "Le widget s'intègre parfaitement à mon site. Les majorations de nuit et de weekend se calculent automatiquement. Je ne perds plus de réservations.",
    stars: 5,
  },
];

const FAQ = [
  { q: "Combien de véhicules puis-je gérer ?", a: "Jusqu'à 10 véhicules en plan Particulier, illimités en Entreprise." },
  { q: "Le widget fonctionne-t-il sur mobile ?", a: "Oui, le widget est entièrement responsive et optimisé pour les smartphones." },
  { q: "Puis-je personnaliser les couleurs du widget ?", a: "Complètement — couleurs, police, logo, titre. Le widget prend l'identité visuelle de votre marque." },
  { q: "Comment les chauffeurs reçoivent-ils leurs courses ?", a: "Via l'espace chauffeur web/mobile et par notification SMS/WhatsApp dès qu'une course leur est affectée." },
  { q: "Puis-je définir des tarifs différents selon les véhicules ?", a: "Oui. Chaque véhicule a ses propres tarifs (base, km, minimum) et ses propres majorations." },
];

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

export default function VtcModulePage() {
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
            <Link href="/modules/location" className="hover:text-gray-900 transition-colors">Location</Link>
            <Link href="/modules/livraison" className="hover:text-gray-900 transition-colors">Livraison</Link>
            <Link href="/#tarifs" className="hover:text-gray-900 transition-colors">Pack Tout-en-un</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in" className="hidden sm:block text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-1.5">Se connecter</Link>
            <Link href="/sign-up" className="text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-colors">Démarrer</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white pt-20 pb-28 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 right-10 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl" />
        </div>
        <div className="max-w-4xl mx-auto text-center space-y-6 relative">
          <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/30 rounded-full px-4 py-1.5 text-sm text-blue-300 font-medium">
            <Car size={13} /> Module VTC / Taxi
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
            Le widget de réservation VTC<br />
            <span className="text-blue-400">le plus complet du marché</span>
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Publiez votre service VTC ou Taxi en quelques minutes. Widget personnalisable, calcul tarifaire automatique, gestion des chauffeurs et notifications temps réel — tout inclus.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-7 py-3.5 rounded-xl transition-colors text-base shadow-lg shadow-blue-600/25">
              Démarrer avec le module VTC <ArrowRight size={16} />
            </Link>
            <Link href="/#tarifs" className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-medium px-7 py-3.5 rounded-xl transition-colors text-base">
              Voir le pack Tout-en-un
            </Link>
          </div>
        </div>
      </section>

      {/* Widget mockup */}
      <section className="py-20 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Aperçu du widget</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2 mb-4">Ce que vos clients voient</h2>
            <p className="text-gray-500 leading-relaxed mb-6">Un formulaire de réservation professionnel, responsive et entièrement personnalisé à vos couleurs. Vos clients réservent en moins de 2 minutes.</p>
            <ul className="space-y-3">
              {["Autocomplete Google Maps", "Sélection véhicule avec photos", "Calcul prix instantané", "Confirmation par email + SMS + WhatsApp"].map(f => (
                <li key={f} className="flex items-center gap-2.5 text-sm text-gray-700">
                  <CheckCircle2 size={16} className="text-blue-600 flex-shrink-0" /> {f}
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
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Réservez votre VTC</h3>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">Étape 1/4</span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3 bg-blue-50 rounded-xl px-4 py-3 border border-blue-200">
                  <div className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
                  <span className="text-sm text-blue-700 font-medium">Aéroport FHB, Abidjan</span>
                </div>
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                  <span className="text-sm text-gray-500">Adresse d&apos;arrivée...</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                    <span className="text-xs text-gray-400">Date</span>
                    <p className="text-sm text-gray-700 font-medium mt-0.5">Jeu 26 Juin</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                    <span className="text-xs text-gray-400">Heure</span>
                    <p className="text-sm text-gray-700 font-medium mt-0.5">14:30</p>
                  </div>
                </div>
              </div>
              <div className="border-2 border-blue-600 rounded-2xl p-4 bg-blue-50/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                      <Car size={18} className="text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">Berline Confort</p>
                      <p className="text-xs text-gray-500">4 passagers · 3 bagages</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">9 200 XOF</p>
                    <p className="text-xs text-gray-400">14 km · 22 min</p>
                  </div>
                </div>
              </div>
              <button className="w-full bg-blue-600 text-white font-semibold py-3 rounded-xl text-sm">
                Continuer →
              </button>
            </div>
          </div>
        </div>
      </section>

      <DemoVtc />

      {/* Features */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Fonctionnalités</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">Tout ce dont un opérateur VTC a besoin</h2>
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
      <section className="py-10 px-4 bg-blue-600 text-white">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: Zap, label: "Widget en ligne en 10 min" },
            { icon: Bell, label: "Notifications automatiques" },
            { icon: MapPin, label: "Google Maps intégré" },
            { icon: Smartphone, label: "100% responsive mobile" },
          ].map(b => (
            <div key={b.label} className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-3">
              <b.icon size={15} className="text-blue-200 flex-shrink-0" />
              <span className="text-sm font-medium">{b.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Témoignages</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">Ce qu&apos;ils en disent</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {TESTIMONIALS.map(t => (
              <div key={t.name} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                <div className="flex gap-0.5">
                  {Array.from({ length: t.stars }).map((_, i) => <Star key={i} size={14} className="text-amber-400 fill-amber-400" />)}
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
                  <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">{t.avatar}</div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Tarifs — Module VTC</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">Choisissez votre profil</h2>
            <p className="text-gray-500 mt-2 text-sm">Tarif communiqué à l&apos;inscription selon votre configuration</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                plan: "Particulier VTC",
                desc: "Indépendants & petites flottes",
                highlight: false,
                features: ["Jusqu'à 10 véhicules", "Jusqu'à 10 chauffeurs", "1 widget intégrable", "Forfaits + majorations + options", "Notifications Email + SMS + WhatsApp", "Support 48h"],
              },
              {
                plan: "Entreprise VTC",
                desc: "Sociétés & agences de transport",
                highlight: true,
                features: ["Véhicules & chauffeurs illimités", "Superviseurs inclus", "Widgets illimités", "Codes promo illimités", "Rapports avancés + Export CSV", "Support prioritaire 24h"],
              },
            ].map(p => (
              <div key={p.plan} className={`rounded-2xl p-6 space-y-5 ${p.highlight ? "bg-blue-600 text-white shadow-xl shadow-blue-600/25" : "bg-white border border-gray-100 shadow-sm"}`}>
                <div>
                  <p className={`font-bold text-xl ${p.highlight ? "text-white" : "text-gray-900"}`}>{p.plan}</p>
                  <p className={`text-sm mt-1 ${p.highlight ? "text-blue-200" : "text-gray-500"}`}>{p.desc}</p>
                </div>
                <ul className="space-y-2.5">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 size={15} className={`flex-shrink-0 mt-0.5 ${p.highlight ? "text-blue-200" : "text-blue-600"}`} />
                      <span className={p.highlight ? "text-blue-50" : "text-gray-600"}>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/sign-up" className={`block text-center font-semibold py-3 rounded-xl transition-colors text-sm ${p.highlight ? "bg-white text-blue-600 hover:bg-blue-50" : "bg-blue-600 text-white hover:bg-blue-700"}`}>
                  Démarrer
                </Link>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl text-center">
            <p className="text-sm font-semibold text-amber-800">Vous avez aussi besoin de Location ou de Livraison ?</p>
            <p className="text-xs text-amber-600 mt-1">Découvrez le <Link href="/#tarifs" className="font-bold underline">Pack Tout-en-un</Link> — tous les modules à prix réduit.</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Questions fréquentes — VTC</h2>
          <div className="space-y-3">
            {FAQ.map(item => <FaqItem key={item.q} q={item.q} a={item.a} />)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-slate-950 text-white text-center space-y-5">
        <h2 className="text-3xl sm:text-4xl font-bold">Lancez votre activité VTC aujourd&apos;hui</h2>
        <p className="text-slate-400 max-w-lg mx-auto">Widget de réservation professionnel, dashboard opérateur, espace chauffeur — tout inclus dans le module VTC.</p>
        <Link href="/sign-up" className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-4 rounded-xl transition-colors shadow-lg shadow-blue-600/25">
          Créer mon compte <ArrowRight size={16} />
        </Link>
        <p className="text-xs text-slate-500">Tarif selon votre profil · Accès immédiat</p>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center"><span className="text-white font-bold text-xs">T</span></div>
            <span className="font-semibold text-white">Tobi Drive</span>
          </Link>
          <div className="flex gap-4">
            <Link href="/modules/location" className="hover:text-slate-300">Module Location</Link>
            <Link href="/modules/livraison" className="hover:text-slate-300">Module Livraison</Link>
            <Link href="/#tarifs" className="hover:text-slate-300">Pack Tout-en-un</Link>
          </div>
          <p>© 2026 Tobi Drive.</p>
        </div>
      </footer>
    </div>
  );
}
