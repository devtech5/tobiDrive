import { useEffect, useState } from 'react'
import { useGoogleMaps } from './hooks/useGoogleMaps'
import { useDirections } from './hooks/useDirections'
import { BookingWidget } from './components/BookingWidget'
import { mockConfig } from './data/mock-config'
import { RightPanel } from './components/RightPanel'
import { StepIndicator } from './components/StepIndicator'
import { Step1Trajet } from './components/steps/Step1Trajet'
import { Step2Vehicle } from './components/steps/Step2Vehicle'
import { Step3Client } from './components/steps/Step3Client'
import { Step4Confirmation } from './components/steps/Step4Confirmation'
import type { BookingFormData, BookingStep } from './types/booking'

const cfg = { ...mockConfig, afficher_carte: false }
const cfgWithMap = { ...mockConfig, afficher_carte: true }

const mockData: BookingFormData = {
  depart: { adresse: 'Aéroport Félix Houphouët-Boigny, Abidjan', lat: 5.2613, lng: -3.9262 },
  arrivee: { adresse: 'Hotel Ivoire, Cocody, Abidjan', lat: 5.3518, lng: -4.0074 },
  type_trajet: 'ONE_WAY',
  date_aller: '2026-07-15',
  heure_aller: '14:30',
  date_retour: '',
  heure_retour: '',
  vehicle_id: 'v1',
  passagers: 2,
  bagages: 2,
  siege_auto: null,
  pmr: null,
  options: ['accueil'],
  code_promo: '',
  rehausseur: 0,
  siege_auto_qty: 0,
  distance_km: 12.4,
  duree_minutes: 28,
  tarif_total: 9200,
  client_prenom: 'Jean',
  client_nom: 'Kouassi',
  client_email: 'jean.kouassi@gmail.com',
  client_telephone: '+225 07 12 34 56 78',
  client_entreprise: '',
  client_notes: '',
  client_vol_train: 'VH 123',
  paiement_mode: 'DRIVER',
}

interface TwoColWrapperProps {
  step: BookingStep
  title: string
  children: React.ReactNode
}

function TwoColWrapper({ step, title, children }: TwoColWrapperProps) {
  const [data, setData] = useState<BookingFormData>(mockData)
  const onChange = (p: Partial<BookingFormData>) => setData(prev => ({ ...prev, ...p }))

  const { isLoaded } = useGoogleMaps(cfgWithMap.google_maps_key)
  const { result: directionsResult, loading: directionsLoading, calculate } = useDirections()

  useEffect(() => {
    if (isLoaded && data.depart && data.arrivee) {
      calculate(data.depart, data.arrivee)
    }
  }, [isLoaded, data.depart, data.arrivee, calculate])

  return (
    <div className="flex rounded-2xl shadow-xl overflow-hidden bg-white" style={{ width: 900 }}>
      {/* Gauche */}
      <div className="w-[480px] flex-shrink-0 flex flex-col">
        <div className="bg-[#0F172A] px-5 pt-5 pb-3">
          <h2 className="text-white font-bold text-base">Réservez votre VTC</h2>
          <p className="text-white/70 text-xs mt-0.5">{title}</p>
        </div>
        <div className="px-5 py-3 bg-white border-b border-gray-100">
          <StepIndicator current={step} />
        </div>
        <div className="px-5 py-4 bg-white overflow-y-auto">
          {children}
        </div>
      </div>
      {/* Droite */}
      <div className="flex-1 border-l border-gray-100 flex flex-col min-h-[580px]">
        <RightPanel
          step={step}
          data={data}
          config={cfgWithMap}
          isLoaded={isLoaded}
          directions={directionsResult?.polyline}
          directionsLoading={directionsLoading}
          onChange={onChange}
        />
      </div>
    </div>
  )
}

export default function PreviewAllSteps() {
  const [data, setData] = useState<BookingFormData>(mockData)
  const onChange = (p: Partial<BookingFormData>) => setData(prev => ({ ...prev, ...p }))

  return (
    <div className="bg-gray-100 min-h-screen py-10 px-4">
      <h1 className="text-center text-2xl font-bold text-gray-700 mb-2">Aperçu — Widget VTC Tobi Drive</h1>
      <p className="text-center text-sm text-gray-400 mb-10">Layout 2 colonnes (form + carte)</p>

      <div className="flex flex-col gap-10 items-center">
        {/* Étape 1 — vide (état initial) */}
        <div>
          <p className="text-center text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wide">Étape 1 — État initial</p>
          <BookingWidget config={cfgWithMap} />
        </div>

        {/* Étape 1 — avec prix calculé (bouton bleu) */}
        <div>
          <p className="text-center text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wide">Étape 1 — Prix calculé (bouton bleu)</p>
          <TwoColWrapper step={1} title="Votre trajet">
            <Step1Trajet
              data={mockData}
              config={cfg}
              isLoaded={false}
              onChange={onChange}
              onNext={() => {}}
            />
          </TwoColWrapper>
        </div>

        {/* Étape 2 — pas de colonne carte, l'étape gère sa propre disposition résumé + liste */}
        <div>
          <p className="text-center text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wide">Étape 2 — Choisir un véhicule (données mock)</p>
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden" style={{ width: 1000 }}>
            <div className="bg-[#0F172A] px-5 pt-5 pb-3">
              <h2 className="text-white font-bold text-base">Réservez votre VTC</h2>
              <p className="text-white/70 text-xs mt-0.5">Choisir un véhicule</p>
            </div>
            <div className="px-5 py-3 bg-white border-b border-gray-100">
              <StepIndicator current={2} />
            </div>
            <div className="px-5 py-4 bg-white">
              <Step2Vehicle
                data={data}
                config={cfg}
                directionsLoading={false}
                onChange={onChange}
                onNext={() => {}}
                onBack={() => {}}
              />
            </div>
          </div>
        </div>

        {/* Étape 3 */}
        <div>
          <p className="text-center text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wide">Étape 3 — Vos informations</p>
          <TwoColWrapper step={3} title="Vos informations">
            <Step3Client
              data={data}
              config={cfg}
              onChange={onChange}
              onNext={() => {}}
              onBack={() => {}}
            />
          </TwoColWrapper>
        </div>

        {/* Étape 4 */}
        <div>
          <p className="text-center text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wide">Étape 4 — Confirmation</p>
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden" style={{ width: 480 }}>
            <div className="bg-[#0F172A] px-5 pt-5 pb-3">
              <h2 className="text-white font-bold text-base">Réservez votre VTC</h2>
            </div>
            <div className="px-5 py-4">
              <Step4Confirmation data={data} config={cfg} bookingId="TBD-X7K2P9" onReset={() => {}} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
