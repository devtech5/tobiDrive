"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Car, Package, MapPin, Star, ArrowRight, CheckCircle2,
  ChevronDown, Check, Zap, Shield, Globe, BarChart3,
} from "lucide-react";

// ─── Démo VTC ────────────────────────────────────────────────────────────────

const DEMO_VTC_VEHICLES = [
  { id: "berline", nom: "Berline Confort", passagers: 4, tarif: 9200 },
  { id: "van",     nom: "Van Business",   passagers: 7, tarif: 13500 },
];

function DemoVtcTab() {
  const [step, setStep]           = useState(1);
  const [vehicleId, setVehicleId] = useState("berline");
  const vehicle = DEMO_VTC_VEHICLES.find(v => v.id === vehicleId)!;
  const steps = ["Trajet", "Estimation", "Vos infos", "Confirmation"];

  return (
    <div className="space-y-0">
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
      <div className="p-5 space-y-4 min-h-[300px]">
        {step === 1 && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 bg-blue-50 rounded-xl px-4 py-3 border border-blue-200">
              <div className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
              <div><p className="text-xs text-gray-400">Départ</p><p className="text-sm font-medium text-gray-900">Aéroport FHB, Abidjan</p></div>
            </div>
            <div className="flex items-center gap-3 bg-emerald-50 rounded-xl px-4 py-3 border border-emerald-200">
              <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
              <div><p className="text-xs text-gray-400">Arrivée</p><p className="text-sm font-medium text-gray-900">Hôtel Ivoire, Cocody</p></div>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 text-sm text-gray-700">📅 Jeu 26 Juin · 14:30</div>
              <div className="bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 text-sm text-gray-700">Aller simple</div>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Choisissez votre véhicule</p>
            {DEMO_VTC_VEHICLES.map(v => (
              <button key={v.id} onClick={() => setVehicleId(v.id)}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all text-left ${vehicleId === v.id ? "border-blue-600 bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${vehicleId === v.id ? "bg-blue-100" : "bg-gray-100"}`}>
                    <Car size={16} className={vehicleId === v.id ? "text-blue-600" : "text-gray-400"} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{v.nom}</p>
                    <p className="text-xs text-gray-400">{v.passagers} passagers · 14 km · 22 min</p>
                  </div>
                </div>
                <p className="font-bold text-gray-900 text-sm">{v.tarif.toLocaleString()} XOF</p>
              </button>
            ))}
            <button onClick={() => setStep(2)} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl text-sm">Continuer →</button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center"><Car size={18} className="text-blue-600" /></div>
                <div><p className="font-bold text-gray-900">{vehicle.nom}</p><p className="text-xs text-gray-500">14 km · 22 min</p></div>
              </div>
              <div className="text-xs text-gray-500 space-y-1 border-t border-blue-100 pt-3">
                <div className="flex justify-between"><span>Tarif de base</span><span>5 000 XOF</span></div>
                <div className="flex justify-between"><span>9 km × 470 XOF/km</span><span>4 230 XOF</span></div>
                {vehicle.id === "van" && <div className="flex justify-between"><span>Supplément Van</span><span>4 270 XOF</span></div>}
                <div className="flex justify-between font-bold text-gray-900 border-t border-blue-100 pt-2 text-sm"><span>Total</span><span>{vehicle.tarif.toLocaleString()} XOF</span></div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm">← Retour</button>
              <button onClick={() => setStep(3)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl text-sm">Réserver →</button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {[["Prénom","Jean"],["Nom","Kouassi"]].map(([l,v]) => (
                <div key={l}><label className="text-xs font-medium text-gray-500">{l}</label>
                <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 mt-1">{v}</div></div>
              ))}
            </div>
            {[["Email","jean.kouassi@gmail.com"],["Téléphone","+225 07 12 34 56"]].map(([l,v]) => (
              <div key={l}><label className="text-xs font-medium text-gray-500">{l}</label>
              <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 mt-1">{v}</div></div>
            ))}
            <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-500 flex justify-between">
              <span>{vehicle.nom}</span><span className="font-bold text-gray-900">{vehicle.tarif.toLocaleString()} XOF</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStep(2)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm">← Retour</button>
              <button onClick={() => setStep(4)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl text-sm">Confirmer →</button>
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="flex flex-col items-center text-center space-y-3 py-2">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center"><Check size={28} className="text-emerald-600" strokeWidth={3} /></div>
            <div><p className="text-lg font-bold text-gray-900">Réservation confirmée !</p><p className="text-xs text-gray-500 mt-1">Réf. <span className="font-mono font-bold">#TBD-X7K2P9</span></p></div>
            <div className="w-full bg-gray-50 rounded-xl p-3 text-xs space-y-1.5 text-left">
              <div className="flex items-center gap-2 text-gray-600"><span>📧</span>Email envoyé à jean.kouassi@gmail.com</div>
              <div className="flex items-center gap-2 text-gray-600"><span>📱</span>SMS + WhatsApp envoyés</div>
            </div>
            <button onClick={() => { setStep(1); setVehicleId("berline"); }} className="w-full border border-blue-200 text-blue-600 font-semibold py-2.5 rounded-xl text-sm">Nouvelle réservation</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Démo Location ────────────────────────────────────────────────────────────

const DEMO_LOCATION_CARS = [
  { id: "rav4",   nom: "Toyota RAV4",       prixJour: 25000, caution: 150000 },
  { id: "classe", nom: "Mercedes Classe C", prixJour: 35000, caution: 200000 },
];

function DemoLocationTab() {
  const [step, setStep]   = useState(1);
  const [carId, setCarId] = useState("rav4");
  const car   = DEMO_LOCATION_CARS.find(c => c.id === carId)!;
  const total = car.prixJour * 3;
  const steps = ["Véhicule & Dates", "Conducteur", "Confirmation"];

  return (
    <div>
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
      <div className="p-5 space-y-4 min-h-[300px]">
        {step === 1 && (
          <div className="space-y-3">
            {DEMO_LOCATION_CARS.map(c => (
              <button key={c.id} onClick={() => setCarId(c.id)}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all text-left ${carId === c.id ? "border-violet-600 bg-violet-50" : "border-gray-200 hover:border-gray-300"}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${carId === c.id ? "bg-violet-100" : "bg-gray-100"}`}>
                    <Car size={16} className={carId === c.id ? "text-violet-600" : "text-gray-400"} />
                  </div>
                  <div><p className="font-semibold text-gray-900 text-sm">{c.nom}</p><p className="text-xs text-gray-400">{c.prixJour.toLocaleString()} XOF/jour</p></div>
                </div>
                <div className="text-right"><p className="text-xs text-gray-400">Caution</p><p className="text-sm font-bold text-gray-700">{c.caution.toLocaleString()}</p></div>
              </button>
            ))}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3"><p className="text-xs text-gray-400">Prise en charge</p><p className="text-sm font-medium text-gray-800 mt-0.5">Lun 30 Juin · 09:00</p></div>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3"><p className="text-xs text-gray-400">Restitution</p><p className="text-sm font-medium text-gray-800 mt-0.5">Jeu 3 Juil · 09:00</p></div>
            </div>
            <div className="bg-violet-50 border border-violet-100 rounded-xl px-4 py-3 flex justify-between">
              <span className="text-sm text-violet-700 font-medium">Durée : 3 jours</span>
              <span className="font-bold text-violet-800">{total.toLocaleString()} XOF</span>
            </div>
            <button onClick={() => setStep(2)} className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl text-sm">Continuer →</button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {[["Prénom","Aminata"],["Nom","Diallo"]].map(([l,v]) => (
                <div key={l}><label className="text-xs font-medium text-gray-500">{l}</label>
                <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 mt-1">{v}</div></div>
              ))}
            </div>
            {[["Téléphone","+225 05 98 76 54"],["N° Permis","CI-2019-456789"]].map(([l,v]) => (
              <div key={l}><label className="text-xs font-medium text-gray-500">{l}</label>
              <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 mt-1">{v}</div></div>
            ))}
            <div className="bg-gray-50 rounded-xl p-3 text-xs flex justify-between"><span className="text-gray-500">{car.nom} · 3 jours</span><span className="font-bold text-gray-900">{total.toLocaleString()} XOF</span></div>
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm">← Retour</button>
              <button onClick={() => setStep(3)} className="flex-1 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl text-sm">Confirmer →</button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="flex flex-col items-center text-center space-y-3 py-2">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center"><Check size={28} className="text-emerald-600" strokeWidth={3} /></div>
            <div><p className="text-lg font-bold text-gray-900">Location confirmée !</p><p className="text-xs text-gray-500 mt-1">{car.nom} · 3 jours · {total.toLocaleString()} XOF</p></div>
            <div className="w-full bg-gray-50 rounded-xl p-3 text-xs space-y-1.5 text-left">
              <div className="flex items-center gap-2 text-gray-600"><span>📄</span>Contrat PDF envoyé par email</div>
              <div className="flex items-center gap-2 text-gray-600"><span>💳</span>Caution {car.caution.toLocaleString()} XOF bloquée</div>
            </div>
            <button onClick={() => { setStep(1); setCarId("rav4"); }} className="w-full border border-violet-200 text-violet-600 font-semibold py-2.5 rounded-xl text-sm">Nouvelle location</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Démo Livraison ───────────────────────────────────────────────────────────

const VEHICLE_TYPES_LIV = [
  { id: "moto",     label: "Moto 2 roues", emoji: "🏍️" },
  { id: "tricycle", label: "Tricycle",     emoji: "🛺" },
  { id: "camion",   label: "Camionnette",  emoji: "🚐" },
  { id: "voiture",  label: "Voiture",      emoji: "🚗" },
];

function DemoLivraisonTab() {
  const [step, setStep]           = useState(1);
  const [vehicleType, setVehicleType] = useState("moto");
  const [express, setExpress]     = useState(false);
  const steps = ["Véhicule", "Trajet", "Colis", "Confirmation"];

  return (
    <div>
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
            <span className={`text-[10px] mt-1 font-medium text-center leading-tight ${i + 1 <= step ? "text-emerald-600" : "text-gray-300"}`}>{s}</span>
            {i < steps.length - 1 && (
              <div className={`absolute top-3.5 left-1/2 w-full h-0.5 ${i + 1 < step ? "bg-emerald-600" : "bg-gray-100"}`} />
            )}
          </div>
        ))}
      </div>
      <div className="p-5 space-y-4 min-h-[300px]">
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {VEHICLE_TYPES_LIV.map(v => (
                <button key={v.id} onClick={() => setVehicleType(v.id)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${vehicleType === v.id ? "border-emerald-600 bg-emerald-50" : "border-gray-200 hover:border-gray-300"}`}>
                  <span className="text-2xl">{v.emoji}</span>
                  <span className={`text-xs font-semibold ${vehicleType === v.id ? "text-emerald-700" : "text-gray-600"}`}>{v.label}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setStep(2)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm">Continuer →</button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Expéditeur</p>
              <div className="space-y-1.5">
                <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 flex justify-between"><span className="text-gray-400 text-xs">Nom</span><span>Kofi Asante</span></div>
                <div className="flex items-center gap-2 bg-blue-50 rounded-xl px-3 py-2.5 border border-blue-200">
                  <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                  <span className="text-sm text-gray-700">Marché de Treichville, Abidjan</span>
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Destinataire</p>
              <div className="space-y-1.5">
                <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 flex justify-between"><span className="text-gray-400 text-xs">Nom</span><span>Marie Diallo</span></div>
                <div className="flex items-center gap-2 bg-emerald-50 rounded-xl px-3 py-2.5 border border-emerald-200">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                  <span className="text-sm text-gray-700">Angré Djibi, Abidjan</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm">← Retour</button>
              <button onClick={() => setStep(3)} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm">Continuer →</button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3">
            <div><label className="text-xs font-medium text-gray-500">Description</label>
            <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-700 mt-1">Documents administratifs</div></div>
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-2">Type de livraison</p>
              <div className="grid grid-cols-2 gap-2">
                {[{id:false,l:"Standard",d:"~45 min · 2 500 XOF"},{id:true,l:"Express",d:"~20 min · 4 000 XOF"}].map(t => (
                  <button key={String(t.id)} onClick={() => setExpress(t.id)}
                    className={`p-3 rounded-xl border-2 transition-all text-left ${express === t.id ? "border-emerald-600 bg-emerald-50" : "border-gray-200 hover:border-gray-300"}`}>
                    <p className={`text-sm font-bold ${express === t.id ? "text-emerald-700" : "text-gray-700"}`}>{t.l}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{t.d}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex justify-between">
              <span className="text-sm text-emerald-700 font-medium">{express ? "Express" : "Standard"}</span>
              <span className="font-bold text-emerald-800">{express ? "4 000" : "2 500"} XOF</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStep(2)} className="flex-1 border border-gray-200 text-gray-600 font-medium py-3 rounded-xl text-sm">← Retour</button>
              <button onClick={() => setStep(4)} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl text-sm">Commander →</button>
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="flex flex-col items-center text-center space-y-3 py-2">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center"><Check size={28} className="text-emerald-600" strokeWidth={3} /></div>
            <div><p className="text-lg font-bold text-gray-900">Commande envoyée !</p></div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2 text-sm font-semibold text-amber-800">⏳ En attente d&apos;assignation</div>
            <div className="w-full bg-gray-50 rounded-xl p-3 text-xs space-y-1.5 text-left">
              <div className="flex items-center gap-2 text-gray-600"><span>📍</span>Suivi GPS en temps réel activé</div>
              <div className="flex items-center gap-2 text-gray-600"><span>📸</span>Photo + signature à la livraison</div>
            </div>
            <button onClick={() => { setStep(1); setVehicleType("moto"); setExpress(false); }} className="w-full border border-emerald-200 text-emerald-600 font-semibold py-2.5 rounded-xl text-sm">Nouvelle commande</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── FAQ ─────────────────────────────────────────────────────────────────────

const FAQ_ITEMS = [
  { q: "Le Pack Tout-en-un est-il obligatoire ou puis-je prendre un seul module ?", a: "Vous pouvez activer uniquement les modules dont vous avez besoin. Le Pack Tout-en-un est simplement l'option la plus avantageuse si vous souhaitez combiner plusieurs activités (ex. : VTC + Livraison)." },
  { q: "Puis-je ajouter un module plus tard ?", a: "Oui. Vous pouvez démarrer avec un seul module et ajouter les autres à tout moment depuis votre tableau de bord, sans interruption de service." },
  { q: "Les widgets des 3 modules sont-ils séparés ou unifiés ?", a: "Chaque module a son propre widget intégrable. Vous pouvez les intégrer sur différentes pages de votre site selon vos besoins." },
  { q: "Le Pack Tout-en-un inclut-il les superviseurs ?", a: "Les superviseurs sont disponibles sur le profil Entreprise. En Particulier, vous gérez tout seul. Le pack n'impose pas de profil — vous choisissez au moment de l'inscription." },
  { q: "Y a-t-il une limite de véhicules ou de chauffeurs par module ?", a: "En profil Particulier : max 10 véhicules et 10 chauffeurs toutes activités confondues. En profil Entreprise : illimité." },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 gap-4">
        <span className="font-semibold text-gray-900 text-sm sm:text-base">{q}</span>
        <ChevronDown size={18} className={`text-gray-400 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="px-6 pb-5"><p className="text-sm text-gray-500 leading-relaxed">{a}</p></div>}
    </div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

const MODULES = [
  {
    icon: Car,
    label: "Module VTC",
    color: "blue",
    href: "/modules/vtc",
    features: ["Widget réservation 4 étapes", "Calcul tarifaire automatique", "Gestion des chauffeurs", "Forfaits & majorations"],
  },
  {
    icon: MapPin,
    label: "Module Location",
    color: "violet",
    href: "/modules/location",
    features: ["Calendrier de disponibilité", "Cautions Stripe auto", "Contrats PDF générés", "Tarifs jour / semaine / mois"],
  },
  {
    icon: Package,
    label: "Module Livraison",
    color: "emerald",
    href: "/modules/livraison",
    features: ["Suivi GPS temps réel", "Preuves photos + signature", "Multi-livreurs", "Statuts à chaque étape"],
  },
];

const COLOR_MAP: Record<string, { badge: string; icon: string; border: string }> = {
  blue:    { badge: "bg-blue-100 text-blue-700",   icon: "text-blue-600 bg-blue-100",   border: "border-blue-200" },
  violet:  { badge: "bg-violet-100 text-violet-700", icon: "text-violet-600 bg-violet-100", border: "border-violet-200" },
  emerald: { badge: "bg-emerald-100 text-emerald-700", icon: "text-emerald-600 bg-emerald-100", border: "border-emerald-200" },
};

type DemoTab = "vtc" | "location" | "livraison";

export default function ToutEnUnPage() {
  const [activeDemo, setActiveDemo] = useState<DemoTab>("vtc");

  const DEMO_TABS: { id: DemoTab; label: string; icon: typeof Car; color: string; activeClass: string }[] = [
    { id: "vtc",       label: "VTC",      icon: Car,     color: "blue",    activeClass: "bg-blue-600 text-white" },
    { id: "location",  label: "Location", icon: MapPin,  color: "violet",  activeClass: "bg-violet-600 text-white" },
    { id: "livraison", label: "Livraison",icon: Package, color: "emerald", activeClass: "bg-emerald-600 text-white" },
  ];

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
            <Link href="/modules/vtc"       className="hover:text-gray-900">VTC</Link>
            <Link href="/modules/location"  className="hover:text-gray-900">Location</Link>
            <Link href="/modules/livraison" className="hover:text-gray-900">Livraison</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in" className="hidden sm:block text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-1.5">Se connecter</Link>
            <Link href="/sign-up" className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white px-4 py-2 rounded-xl transition-all">
              Démarrer
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white pt-20 pb-28 px-4 sm:px-6 relative overflow-hidden">
        {/* Ambient blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-600/5 rounded-full blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto text-center space-y-7 relative">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-sm font-medium text-white/80">
            <Star size={13} className="text-amber-400 fill-amber-400" />
            Pack Tout-en-un — La formule complète
          </div>

          {/* Module pills */}
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { label: "VTC",      color: "bg-blue-500/20 border-blue-400/30 text-blue-300" },
              { label: "Location", color: "bg-violet-500/20 border-violet-400/30 text-violet-300" },
              { label: "Livraison",color: "bg-emerald-500/20 border-emerald-400/30 text-emerald-300" },
            ].map(m => (
              <span key={m.label} className={`text-xs font-semibold px-3 py-1 rounded-full border ${m.color}`}>{m.label}</span>
            ))}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
            Toutes vos activités<br />
            <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
              dans un seul abonnement
            </span>
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            VTC, Location de véhicules et Livraison — les 3 modules en 1. Un tableau de bord, un widget par service, une tarification unifiée.
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto pt-2">
            {[["3", "Modules inclus"], ["1", "Abonnement"], ["∞", "Widgets"]].map(([val, label]) => (
              <div key={label} className="text-center">
                <p className="text-3xl font-bold text-white">{val}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-semibold px-7 py-3.5 rounded-xl transition-all text-base shadow-lg shadow-blue-600/20">
              Démarrer avec le pack <ArrowRight size={16} />
            </Link>
            <a href="#demo" className="inline-flex items-center justify-center gap-2 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-medium px-7 py-3.5 rounded-xl transition-colors text-base">
              Essayer la démo
            </a>
          </div>
        </div>
      </section>

      {/* Ce qui est inclus */}
      <section className="py-20 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Ce qui est inclus</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">3 modules, 1 seul abonnement</h2>
            <p className="text-gray-500 mt-2 max-w-xl mx-auto text-sm">Activez les 3 dès le départ ou commencez par un seul — vous pouvez activer les autres quand vous le souhaitez.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MODULES.map(m => {
              const c = COLOR_MAP[m.color];
              const Icon = m.icon;
              return (
                <div key={m.label} className={`bg-white rounded-2xl border ${c.border} p-6 space-y-4 shadow-sm`}>
                  <div className="flex items-center justify-between">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${c.icon}`}>
                      <Icon size={20} />
                    </div>
                    <Link href={m.href} className="text-xs font-medium text-gray-400 hover:text-gray-700">Voir la page →</Link>
                  </div>
                  <p className="font-bold text-gray-900 text-lg">{m.label}</p>
                  <ul className="space-y-2">
                    {m.features.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 size={14} className={`flex-shrink-0 mt-0.5 ${c.icon.split(" ")[0]}`} />
                        <span className="text-gray-600">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* + all common features */}
          <div className="mt-8 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">Inclus dans tous les modules</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { icon: Zap,      label: "Notifications Email / SMS / WhatsApp" },
                { icon: Globe,    label: "Widget intégrable sur votre site" },
                { icon: Shield,   label: "Paiement sécurisé Stripe" },
                { icon: BarChart3,label: "Rapports & export CSV" },
              ].map(f => (
                <div key={f.label} className="flex items-start gap-2.5 text-sm text-gray-600">
                  <f.icon size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
                  <span>{f.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Démo interactive */}
      <section id="demo" className="py-20 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Démo interactive</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">Testez les 3 modules</h2>
            <p className="text-gray-500 mt-2 text-sm">Sélectionnez un module et naviguez à travers le formulaire comme le ferait un client.</p>
          </div>

          <div className="max-w-md mx-auto">
            {/* Tab switcher */}
            <div className="flex gap-2 mb-0 bg-gray-100 p-1 rounded-2xl">
              {DEMO_TABS.map(tab => {
                const Icon = tab.icon;
                const isActive = activeDemo === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveDemo(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isActive ? tab.activeClass + " shadow-sm" : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <Icon size={13} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Demo banner */}
            <div className={`text-white text-xs font-bold text-center py-2 mt-2 rounded-t-2xl tracking-widest ${
              activeDemo === "vtc" ? "bg-blue-600" : activeDemo === "location" ? "bg-violet-600" : "bg-emerald-600"
            }`}>
              DÉMO — DONNÉES FICTIVES
            </div>

            <div className={`bg-white border-t-0 rounded-b-2xl shadow-2xl overflow-hidden ${
              activeDemo === "vtc" ? "border border-blue-200" : activeDemo === "location" ? "border border-violet-200" : "border border-emerald-200"
            }`}>
              {activeDemo === "vtc"       && <DemoVtcTab />}
              {activeDemo === "location"  && <DemoLocationTab />}
              {activeDemo === "livraison" && <DemoLivraisonTab />}
            </div>

            <p className="text-center text-xs text-gray-400 mt-4">
              Votre widget sera personnalisé à vos couleurs.{" "}
              <Link href="/sign-up" className="text-blue-600 font-medium hover:underline">Créer mon compte →</Link>
            </p>
          </div>
        </div>
      </section>

      {/* Avantages pack vs séparé */}
      <section className="py-16 px-4 sm:px-6 bg-slate-950 text-white">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold">Pack vs modules séparés</h2>
            <p className="text-slate-400 mt-2 text-sm">Pourquoi choisir le pack plutôt que d&apos;activer les modules un par un ?</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              { title: "Tarif réduit", desc: "Le pack coûte moins cher que la somme des 3 modules pris séparément.", icon: "💰" },
              { title: "1 seul tableau de bord", desc: "Gérez VTC, locations et livraisons depuis une interface unifiée, sans changer de compte.", icon: "📊" },
              { title: "Clients communs", desc: "Vos clients qui ont voyagé avec vous peuvent aussi demander une livraison — tout est connecté.", icon: "👥" },
            ].map(b => (
              <div key={b.title} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-2">
                <span className="text-3xl">{b.icon}</span>
                <p className="font-bold text-white">{b.title}</p>
                <p className="text-sm text-slate-400 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Tarifs — Pack Tout-en-un</span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">Choisissez votre profil</h2>
            <p className="text-gray-500 mt-2 text-sm">Tarif communiqué à l&apos;inscription selon votre configuration</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                plan: "Particulier Pack",
                desc: "Indépendants multi-activités",
                highlight: false,
                features: [
                  "VTC + Location + Livraison inclus",
                  "Jusqu'à 10 véhicules",
                  "Jusqu'à 10 chauffeurs / livreurs",
                  "3 widgets intégrables (1 par module)",
                  "Notifications Email + SMS + WhatsApp",
                  "Support standard 48h",
                ],
              },
              {
                plan: "Entreprise Pack",
                desc: "Sociétés & agences multi-services",
                highlight: true,
                features: [
                  "VTC + Location + Livraison inclus",
                  "Véhicules & chauffeurs illimités",
                  "Superviseurs inclus",
                  "Widgets illimités par module",
                  "Rapports avancés + Facturation B2B",
                  "API publique + Support prioritaire 24h",
                ],
              },
            ].map(p => (
              <div key={p.plan} className={`rounded-2xl p-6 space-y-5 ${p.highlight ? "bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-xl shadow-blue-600/20" : "bg-white border border-gray-100 shadow-sm"}`}>
                {p.highlight && (
                  <div className="inline-flex items-center gap-1.5 bg-white/20 rounded-full px-3 py-1 text-xs font-semibold text-white">
                    <Star size={11} className="fill-amber-300 text-amber-300" /> MEILLEURE VALEUR
                  </div>
                )}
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
                <Link href="/sign-up" className={`block text-center font-semibold py-3 rounded-xl transition-colors text-sm ${p.highlight ? "bg-white text-blue-700 hover:bg-blue-50" : "bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-700 hover:to-violet-700"}`}>
                  Démarrer
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { href: "/modules/vtc",       label: "Module VTC seul →",      color: "text-blue-600 border-blue-200 hover:bg-blue-50" },
              { href: "/modules/location",  label: "Module Location seul →", color: "text-violet-600 border-violet-200 hover:bg-violet-50" },
              { href: "/modules/livraison", label: "Module Livraison seul →",color: "text-emerald-600 border-emerald-200 hover:bg-emerald-50" },
            ].map(l => (
              <Link key={l.href} href={l.href} className={`block text-center text-xs font-semibold border rounded-xl py-2.5 transition-colors ${l.color}`}>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonial */}
      <section className="py-16 px-4 sm:px-6 bg-white">
        <div className="max-w-2xl mx-auto">
          <div className="bg-gradient-to-br from-slate-50 to-blue-50 border border-blue-100 rounded-2xl p-8 text-center space-y-4">
            <div className="flex justify-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={16} className="text-amber-400 fill-amber-400" />)}
            </div>
            <p className="text-gray-600 leading-relaxed text-lg italic">
              &ldquo;Avec le Pack Tout-en-un, j&apos;ai lancé mon service VTC en semaine 1, la location de véhicules en semaine 2, et la livraison de colis en semaine 3. Trois activités, un seul abonnement, un seul dashboard.&rdquo;
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white text-sm font-bold">SK</div>
              <div className="text-left">
                <p className="font-semibold text-gray-900 text-sm">Seydou Koné</p>
                <p className="text-xs text-gray-400">Fondateur — SkyMobility, Dakar & Abidjan</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">Questions fréquentes — Pack Tout-en-un</h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map(item => <FaqItem key={item.q} q={item.q} a={item.a} />)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white text-center space-y-5 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/3 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/3 w-72 h-72 bg-violet-600/10 rounded-full blur-3xl" />
        </div>
        <div className="relative space-y-5">
          <div className="flex justify-center gap-2">
            {["🚗 VTC", "🔑 Location", "📦 Livraison"].map(l => (
              <span key={l} className="text-xs font-semibold bg-white/10 border border-white/20 px-3 py-1 rounded-full text-white/80">{l}</span>
            ))}
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold">Lancez vos 3 activités aujourd&apos;hui</h2>
          <p className="text-slate-400 max-w-lg mx-auto">Un seul compte. Trois modules. Tous les outils pour gérer votre flotte, publier vos services et recevoir des réservations.</p>
          <Link href="/sign-up" className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-semibold px-8 py-4 rounded-xl transition-all shadow-lg shadow-blue-600/25">
            Créer mon compte — Pack Tout-en-un <ArrowRight size={16} />
          </Link>
          <p className="text-xs text-slate-500">Tarif selon votre profil · Accès immédiat</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center"><span className="text-white font-bold text-xs">T</span></div>
            <span className="font-semibold text-white">Tobi Drive</span>
          </Link>
          <div className="flex gap-4">
            <Link href="/modules/vtc"       className="hover:text-slate-300">VTC</Link>
            <Link href="/modules/location"  className="hover:text-slate-300">Location</Link>
            <Link href="/modules/livraison" className="hover:text-slate-300">Livraison</Link>
            <Link href="/#tarifs"           className="hover:text-slate-300">Tarifs</Link>
          </div>
          <p>© 2026 Tobi Drive.</p>
        </div>
      </footer>
    </div>
  );
}
