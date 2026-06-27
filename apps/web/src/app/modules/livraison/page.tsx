"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Package, ArrowRight, CheckCircle2, ChevronDown,
  MapPin, Camera, Star, Smartphone, Clock, Shield, Check,
} from "lucide-react";

// ─── Demo Livraison ────────────────────────────────────────────────────────────

const VEHICLE_TYPES = [
  { id: "moto",     label: "Moto 2 roues", emoji: "🏍️" },
  { id: "tricycle", label: "Tricycle",     emoji: "🛺" },
  { id: "camion",   label: "Camionnette",  emoji: "🚐" },
  { id: "voiture",  label: "Voiture",      emoji: "🚗" },
];
const SIZES = ["Petit", "Moyen", "Grand", "Hors gabarit"];

function DemoLivraison() {
  const [step, setStep]           = useState(1);
  const [vehicleType, setVehicleType] = useState("moto");
  const [size, setSize]           = useState("Petit");
  const [express, setExpress]     = useState(false);
  const steps = ["Véhicule", "Expéditeur & Dest.", "Colis", "Confirmation"];

  return (
    <section className="py-20 px-4 sm:px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-widest">Démo interactive</span>
          <h2 className="text-3xl font-bold text-gray-900 mt-2">Essayez le widget Livraison</h2>
          <p className="text-gray-500 mt-2 text-sm">Expérience identique à ce que verront vos clients sur votre site.</p>
        </div>

        <div className="max-w-md mx-auto">
          <div className="bg-emerald-600 text-white text-xs font-bold text-center py-2 rounded-t-2xl tracking-widest">
            DÉMO — DONNÉES FICTIVES
          </div>

          <div className="bg-white border border-emerald-200 border-t-0 rounded-b-2xl shadow-2xl overflow-hidden">
            {/* Stepper */}
            <div className="flex border-b border-gray-100 px-2 pt-3 pb-0 gap-0">
              {steps.map((s, i) => (
                <div key={s} className="flex-1 flex flex-col items-center pb-3 relative">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold z-10 ${
                    i + 1 < step ? "bg-emerald-600 text-white" :
                    i + 1 === step ? "bg-emerald-600 text-white ring-4 ring-emerald-100" :
                    "bg-gray-100 text-gray-400"
                  }`}>
                    {i + 1 < step ? <Check size={13} /> : i + 1}
                  </div>
                  <span className={`text-[9px] mt-1 font-medium text-center leading-tight ${i + 1 <= step ? "text-emerald-600" : "text-gray-300"}`}>{s}</span>
                  {i < steps.length - 1 && (
                    <div className={`absolute top-3.5 left-1/2 w-full h-0.5 ${i + 1 < step ? "bg-emerald-600" : "bg-gray-100"}`} />
                  )}
                </div>
              ))}
            </div>

            <div className="p-5 space-y-4 min-h-[340px]">

              {/* Step 1 — Véhicule */}
              {step === 1 && (
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Type de véhicule</p>
                  <div className="grid grid-cols-2 gap-3">
                    {VEHICLE_TYPES.map(v => (
                      <button
                        key={v.id}
                        onClick={() => setVehicleType(v.id)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                          vehicleType === v.id
                            ? "border-emerald-600 bg-emerald-50"
                            : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                      >
                        <span className="text-2xl">{v.emoji}</span>
                        <span className={`text-xs font-semibold ${vehicleType === v.id ? "text-emerald-700" : "text-gray-600"}`}>{v.label}</span>
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setStep(2)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl transition-colors text-sm">
                    Continuer →
                  </button>
                </div>
              )}

              {/* Step 2 — Expéditeur & Destinataire */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Expéditeur (Point A)</p>
                    <div className="space-y-2">
                      {[["Nom", "Kofi Asante"], ["Téléphone", "+225 07 45 67 89"]].map(([l, v]) => (
                        <div key={l} className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 flex justify-between">
                          <span className="text-gray-400 text-xs">{l}</span><span>{v}</span>
                        </div>
                      ))}
                      <div className="flex items-center gap-2 bg-blue-50 rounded-xl px-3 py-2.5 border border-blue-200">
                        <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                        <span className="text-sm text-gray-700">Marché de Treichville, Abidjan</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Destinataire (Point B)</p>
                    <div className="space-y-2">
                      {[["Nom", "Marie Diallo"], ["Téléphone", "+225 05 23 45 67"]].map(([l, v]) => (
                        <div key={l} className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 flex justify-between">
                          <span className="text-gray-400 text-xs">{l}</span><span>{v}</span>
                        </div>
                      ))}
                      <div className="flex items-center gap-2 bg-emerald-50 rounded-xl px-3 py-2.5 border border-emerald-200">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                        <span className="text-sm text-gray-700">Angré Djibi, Abidjan</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm hover:bg-gray-50">← Retour</button>
                    <button onClick={() => setStep(3)} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm">Continuer →</button>
                  </div>
                </div>
              )}

              {/* Step 3 — Colis */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">Description du colis</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700">Documents administratifs</div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2">Taille</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {SIZES.map(s => (
                        <button
                          key={s}
                          onClick={() => setSize(s)}
                          className={`text-xs py-1.5 px-1 rounded-lg border transition-all font-medium ${
                            size === s ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500 hover:border-gray-300"
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2">Type de livraison</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[{ id: false, l: "Standard", d: "~45 min · 2 500 XOF" }, { id: true, l: "Express", d: "~20 min · 4 000 XOF" }].map(t => (
                        <button
                          key={String(t.id)}
                          onClick={() => setExpress(t.id)}
                          className={`p-3 rounded-xl border-2 transition-all text-left ${
                            express === t.id ? "border-emerald-600 bg-emerald-50" : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <p className={`text-sm font-bold ${express === t.id ? "text-emerald-700" : "text-gray-700"}`}>{t.l}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{t.d}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex justify-between items-center">
                    <span className="text-sm text-emerald-700 font-medium">{express ? "Express" : "Standard"}</span>
                    <span className="font-bold text-emerald-800">{express ? "4 000" : "2 500"} XOF · ~{express ? "20" : "45"} min</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setStep(2)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm hover:bg-gray-50">← Retour</button>
                    <button onClick={() => setStep(4)} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm">Commander →</button>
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
                    <p className="text-xl font-bold text-gray-900">Commande envoyée !</p>
                    <p className="text-sm text-gray-500 mt-1">Votre colis sera pris en charge par un livreur.</p>
                  </div>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2 text-sm font-semibold text-amber-800 flex items-center gap-2">
                    <span>⏳</span> En attente d&apos;assignation
                  </div>
                  <div className="w-full bg-gray-50 rounded-xl p-4 text-sm space-y-2 text-left">
                    <div className="flex items-center gap-2 text-gray-600"><span>📱</span> SMS dès la prise en charge</div>
                    <div className="flex items-center gap-2 text-gray-600"><span>📍</span> Suivi GPS en temps réel activé</div>
                    <div className="flex items-center gap-2 text-gray-600"><span>📸</span> Photo de livraison + signature</div>
                  </div>
                  <button
                    onClick={() => { setStep(1); setVehicleType("moto"); setSize("Petit"); setExpress(false); }}
                    className="w-full border border-emerald-200 text-emerald-600 font-semibold py-3 rounded-xl text-sm hover:bg-emerald-50 transition-colors"
                  >
                    Nouvelle commande
                  </button>
                </div>
              )}

            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            Votre widget sera personnalisé à vos couleurs et intégré en 2 lignes de code.{" "}
            <Link href="/sign-up" className="text-emerald-600 font-medium hover:underline">Créer mon compte →</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  { title: "Formulaire commanditaire/expéditeur/destinataire", desc: "Le commanditaire peut commander une livraison depuis n'importe où — l'expéditeur et le destinataire peuvent être des personnes différentes." },
  { title: "Suivi GPS temps réel", desc: "Le client suit son colis en direct sur une carte. Le livreur partage sa position en continu via l'app." },
  { title: "Preuves de livraison", desc: "Photos du colis à la commande, à la collecte et à la livraison. Signature électronique du destinataire sur écran tactile." },
  { title: "Statuts en temps réel", desc: "PENDING → ASSIGNED → COLLECTING → COLLECTED → IN_TRANSIT → DELIVERED. Notifications à chaque étape." },
  { title: "Multi-livreurs", desc: "Gérez plusieurs livreurs (moto, tricycle, camionnette). Affectation manuelle ou zone par zone selon votre organisation." },
  { title: "Photos du colis", desc: "Jusqu'à 3 photos prises à la commande pour documenter l'état initial du colis. Preuve en cas de litige." },
];

const FAQ = [
  { q: "Le commanditaire peut-il commander pour quelqu'un d'autre ?", a: "Oui. Le commanditaire peut être une personne différente de l'expéditeur (au point A) et du destinataire (au point B). Cas typique : une entreprise qui envoie des colis pour ses clients." },
  { q: "Comment le livreur reçoit-il ses missions ?", a: "Via l'espace livreur mobile (web app) et par notification SMS/WhatsApp dès qu'une mission lui est affectée." },
  { q: "Que se passe-t-il si la livraison échoue ?", a: "Le statut passe à FAILED. Vous pouvez programmer une nouvelle tentative ou initier un retour. Jusqu'à N tentatives configurables." },
  { q: "La signature électronique est-elle légalement valable ?", a: "Oui, la signature capturée sur écran est horodatée et géolocalisée, ce qui lui confère une valeur probante solide." },
  { q: "Puis-je proposer une livraison express ?", a: "Oui. Vous définissez deux types : Standard et Express, avec des tarifs et délais différents selon votre configuration." },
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

const STATUSES = [
  { label: "Commande reçue", color: "bg-amber-100 text-amber-700", done: true },
  { label: "Livreur assigné", color: "bg-blue-100 text-blue-700", done: true },
  { label: "Colis collecté", color: "bg-violet-100 text-violet-700", done: true },
  { label: "En transit", color: "bg-orange-100 text-orange-700", done: false },
  { label: "Livré ✓", color: "bg-emerald-100 text-emerald-700", done: false },
];

export default function LivraisonModulePage() {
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
            <Link href="/modules/location" className="hover:text-gray-900 transition-colors">Location</Link>
            <Link href="/#tarifs" className="hover:text-gray-900 transition-colors">Pack Tout-en-un</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in" className="hidden sm:block text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-1.5">Se connecter</Link>
            <Link href="/sign-up" className="text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl transition-colors">Démarrer</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white pt-20 pb-28 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 right-10 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl" />
        </div>
        <div className="max-w-4xl mx-auto text-center space-y-6 relative">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 rounded-full px-4 py-1.5 text-sm text-emerald-300 font-medium">
            <Package size={13} /> Module Livraison
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
            La solution complète<br />
            <span className="text-emerald-400">pour vos livraisons</span>
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Suivi GPS temps réel, preuves photos, signature électronique du destinataire et gestion multi-livreurs. Du premier kilomètre à la preuve de livraison.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-7 py-3.5 rounded-xl transition-colors text-base shadow-lg shadow-emerald-600/25">
              Démarrer avec le module Livraison <ArrowRight size={16} />
            </Link>
            <Link href="/#tarifs" className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-medium px-7 py-3.5 rounded-xl transition-colors text-base">
              Voir le pack Tout-en-un
            </Link>
          </div>
        </div>
      </section>

      {/* Widget mockup + statuses */}
      <section className="py-20 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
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
                <h3 className="font-bold text-gray-900">Commander une livraison</h3>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">Étape 2/5</span>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Expéditeur (point A)</p>
                <div className="flex items-center gap-3 bg-emerald-50 rounded-xl px-4 py-3 border border-emerald-200">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Marché de Treichville</p>
                    <p className="text-xs text-gray-400">Treichville, Abidjan</p>
                  </div>
                </div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Destinataire (point B)</p>
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3 border border-gray-200">
                  <div className="w-2 h-2 rounded-full bg-gray-400 flex-shrink-0" />
                  <span className="text-sm text-gray-400">Adresse de livraison...</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 text-center">
                    <p className="text-xs text-gray-400">Type</p>
                    <p className="text-sm font-semibold text-emerald-600 mt-0.5">🏍️ Moto</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 text-center">
                    <p className="text-xs text-gray-400">Délai</p>
                    <p className="text-sm font-semibold text-gray-800 mt-0.5">Express</p>
                  </div>
                </div>
              </div>
              <button className="w-full bg-emerald-600 text-white font-semibold py-3 rounded-xl text-sm">
                Continuer →
              </button>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-widest">Suivi en temps réel</span>
              <h2 className="text-3xl font-bold text-gray-900 mt-2 mb-4">De la commande à la preuve</h2>
              <p className="text-gray-500 leading-relaxed">Chaque livraison est tracée de bout en bout. Le client et l&apos;opérateur voient l&apos;avancement en direct.</p>
            </div>

            {/* Status timeline */}
            <div className="space-y-2">
              {STATUSES.map((s, i) => (
                <div key={s.label} className={`flex items-center gap-3 p-3 rounded-xl border ${s.done ? "border-emerald-200 bg-emerald-50/50" : "border-gray-200 bg-gray-50"}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${s.done ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-400"}`}>
                    {s.done ? "✓" : i + 1}
                  </div>
                  <span className={`text-sm font-medium ${s.done ? "text-emerald-800" : "text-gray-500"}`}>{s.label}</span>
                  {i === 2 && <span className="ml-auto text-xs text-emerald-600 font-medium">En cours</span>}
                </div>
              ))}
            </div>

            {/* Proof */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <p className="text-xs font-semibold text-gray-500 mb-3">Preuves de livraison</p>
              <div className="flex gap-2">
                {["📦 Photo colis", "📸 Photo collecte", "✍️ Signature"].map(p => (
                  <span key={p} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-lg">{p}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <DemoLivraison />

      {/* Features */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-emerald-600 uppercase tracking-widest">Fonctionnalités</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">Tout pour votre activité de livraison</h2>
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
      <section className="py-10 px-4 bg-emerald-600 text-white">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { icon: MapPin, label: "GPS temps réel" },
            { icon: Camera, label: "Preuves photos horodatées" },
            { icon: Smartphone, label: "App livreur mobile" },
            { icon: Shield, label: "Signature électronique légale" },
          ].map(b => (
            <div key={b.label} className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-3">
              <b.icon size={15} className="text-emerald-200 flex-shrink-0" />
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
              &ldquo;Nous gérons 30 livreurs avec Tobi Drive. Le suivi en temps réel et les preuves photos ont éliminé tous les litiges avec nos clients. L&apos;intégration a pris une après-midi.&rdquo;
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-bold">IT</div>
              <div className="text-left">
                <p className="font-semibold text-gray-900 text-sm">Ismaël Touré</p>
                <p className="text-xs text-gray-400">CEO — Flash Livraison Express, Lomé</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-emerald-600 uppercase tracking-widest">Tarifs — Module Livraison</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">Choisissez votre profil</h2>
            <p className="text-gray-500 mt-2 text-sm">Tarif communiqué à l&apos;inscription selon votre configuration</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                plan: "Particulier Livraison",
                desc: "Coursiers indépendants & petites équipes",
                highlight: false,
                features: ["Jusqu'à 10 livreurs", "Widget de commande livraison", "Suivi GPS temps réel", "Preuves photos + signature", "Notifications SMS & WhatsApp", "Support 48h"],
              },
              {
                plan: "Entreprise Livraison",
                desc: "Sociétés & plateformes de livraison",
                highlight: true,
                features: ["Livreurs illimités", "Superviseurs inclus", "Widgets illimités", "Optimisation de tournée multi-stops", "Rapports avancés + Export CSV", "Support prioritaire 24h"],
              },
            ].map(p => (
              <div key={p.plan} className={`rounded-2xl p-6 space-y-5 ${p.highlight ? "bg-emerald-600 text-white shadow-xl shadow-emerald-600/25" : "bg-white border border-gray-100 shadow-sm"}`}>
                <div>
                  <p className={`font-bold text-xl ${p.highlight ? "text-white" : "text-gray-900"}`}>{p.plan}</p>
                  <p className={`text-sm mt-1 ${p.highlight ? "text-emerald-200" : "text-gray-500"}`}>{p.desc}</p>
                </div>
                <ul className="space-y-2.5">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 size={15} className={`flex-shrink-0 mt-0.5 ${p.highlight ? "text-emerald-200" : "text-emerald-600"}`} />
                      <span className={p.highlight ? "text-emerald-50" : "text-gray-600"}>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/sign-up" className={`block text-center font-semibold py-3 rounded-xl transition-colors text-sm ${p.highlight ? "bg-white text-emerald-600 hover:bg-emerald-50" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}>
                  Démarrer
                </Link>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl text-center">
            <p className="text-sm font-semibold text-amber-800">Vous avez aussi besoin de VTC ou de Location ?</p>
            <p className="text-xs text-amber-600 mt-1">Découvrez le <Link href="/#tarifs" className="font-bold underline">Pack Tout-en-un</Link> — tous les modules à prix réduit.</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Questions fréquentes — Livraison</h2>
          <div className="space-y-3">
            {FAQ.map(item => <FaqItem key={item.q} q={item.q} a={item.a} />)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-slate-950 text-white text-center space-y-5">
        <h2 className="text-3xl sm:text-4xl font-bold">Digitalisez votre activité de livraison</h2>
        <p className="text-slate-400 max-w-lg mx-auto">Suivi GPS, preuves photos, signature électronique et gestion multi-livreurs — tout inclus dans le module Livraison.</p>
        <Link href="/sign-up" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-8 py-4 rounded-xl transition-colors shadow-lg shadow-emerald-600/25">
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
            <Link href="/modules/vtc" className="hover:text-slate-300">Module VTC</Link>
            <Link href="/modules/location" className="hover:text-slate-300">Module Location</Link>
            <Link href="/#tarifs" className="hover:text-slate-300">Pack Tout-en-un</Link>
          </div>
          <p>© 2026 Tobi Drive.</p>
        </div>
      </footer>
    </div>
  );
}
