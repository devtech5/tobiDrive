import { useCallback, useEffect, useState } from 'react'
import { useDirections } from '../hooks/useDirections'
import { useGoogleMaps } from '../hooks/useGoogleMaps'
import { calculateTariff } from '../lib/tariff'
import type { BookingFormData, BookingStep } from '../types/booking'
import type { WidgetConfig } from '../types/widget-config'
import { RightPanel } from './RightPanel'
import { StepIndicator } from './StepIndicator'
import { Step1Trajet } from './steps/Step1Trajet'
import { Step2Estimation } from './steps/Step2Estimation'
import { Step3Client } from './steps/Step3Client'
import { Step4Confirmation } from './steps/Step4Confirmation'

const defaultFormData: BookingFormData = {
  depart: null,
  arrivee: null,
  type_trajet: 'ONE_WAY',
  date_aller: '',
  heure_aller: '',
  date_retour: '',
  heure_retour: '',
  vehicle_id: '',
  passagers: 1,
  bagages: 1,
  siege_auto: null,
  pmr: null,
  options: [],
  code_promo: '',
  rehausseur: 0,
  siege_auto_qty: 0,
  distance_km: 0,
  duree_minutes: 0,
  tarif_total: 0,
  client_prenom: '',
  client_nom: '',
  client_email: '',
  client_telephone: '',
  client_entreprise: '',
  client_notes: '',
  client_vol_train: '',
  paiement_mode: 'DRIVER',
}

interface BookingWidgetProps {
  config: WidgetConfig
}

const STEP_LABELS: Record<BookingStep, string> = {
  1: 'Votre trajet',
  2: 'Estimation du prix',
  3: 'Vos informations',
  4: 'Confirmation',
}

export function BookingWidget({ config }: BookingWidgetProps) {
  const [step, setStep] = useState<BookingStep>(1)
  const [formData, setFormData] = useState<BookingFormData>(defaultFormData)
  const [submitting, setSubmitting] = useState(false)
  const [bookingId, setBookingId] = useState<string | undefined>()

  const { isLoaded } = useGoogleMaps(config.google_maps_key)
  const { result: directionsResult, loading: directionsLoading, calculate } = useDirections()

  // Calculer l'itinéraire dès que les deux adresses sont remplies
  useEffect(() => {
    if (isLoaded && formData.depart && formData.arrivee) {
      calculate(formData.depart, formData.arrivee)
    }
  }, [isLoaded, formData.depart, formData.arrivee, calculate])

  // Recalculer le tarif quand l'itinéraire, le véhicule ou les options changent
  useEffect(() => {
    if (!directionsResult || !formData.vehicle_id) return
    const vehicle = config.vehicles.find((v) => v.id === formData.vehicle_id)
    if (!vehicle) return

    const tarif = calculateTariff({
      vehicle,
      distance_km: directionsResult.distance_km,
      duree_minutes: directionsResult.duree_minutes,
      options_ids: formData.options,
      options_extras: config.options_extras,
      type_trajet: formData.type_trajet,
      rehausseur_qty: formData.rehausseur,
      rehausseur_prix: config.rehausseur_prix,
      siege_auto_qty: formData.siege_auto_qty,
      siege_auto_prix: config.siege_auto_prix,
    })

    setFormData((prev) => {
      if (
        prev.tarif_total === tarif &&
        prev.distance_km === directionsResult.distance_km &&
        prev.duree_minutes === directionsResult.duree_minutes
      ) return prev
      return {
        ...prev,
        distance_km: directionsResult.distance_km,
        duree_minutes: directionsResult.duree_minutes,
        tarif_total: tarif,
      }
    })
  }, [directionsResult, formData.vehicle_id, formData.options, formData.type_trajet, formData.rehausseur, formData.siege_auto_qty, config])

  const handleChange = useCallback((partial: Partial<BookingFormData>) => {
    setFormData((prev) => ({ ...prev, ...partial }))
  }, [])

  const handleReset = () => {
    setStep(1)
    setFormData(defaultFormData)
    setBookingId(undefined)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const apiUrl = (config.api_url ?? '').replace(/\/$/, '')
      const res = await fetch(`${apiUrl}/api/widget/${config.token}/booking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicle_id:        formData.vehicle_id,
          client_prenom:     formData.client_prenom,
          client_nom:        formData.client_nom,
          client_email:      formData.client_email,
          client_telephone:  formData.client_telephone || null,
          client_entreprise: formData.client_entreprise || null,
          client_notes:      formData.client_notes || null,
          client_vol_train:  formData.client_vol_train || null,
          depart_adresse:    formData.depart?.adresse,
          depart_lat:        formData.depart?.lat,
          depart_lng:        formData.depart?.lng,
          arrivee_adresse:   formData.arrivee?.adresse,
          arrivee_lat:       formData.arrivee?.lat,
          arrivee_lng:       formData.arrivee?.lng,
          distance_km:       formData.distance_km,
          duree_minutes:     formData.duree_minutes,
          tarif_total:       formData.tarif_total,
          date_aller:        formData.date_aller && formData.heure_aller
            ? `${formData.date_aller}T${formData.heure_aller}:00`
            : formData.date_aller,
          date_retour:       formData.date_retour && formData.heure_retour
            ? `${formData.date_retour}T${formData.heure_retour}:00`
            : null,
          passagers:         formData.passagers,
          bagages:           formData.bagages,
          type_trajet:       formData.type_trajet,
          siege_auto: (formData.rehausseur > 0 || formData.siege_auto_qty > 0)
            ? { rehausseur: formData.rehausseur, siege_auto: formData.siege_auto_qty }
            : null,
          pmr:               formData.pmr,
          options:           formData.options.length > 0 ? formData.options : null,
          code_promo:        formData.code_promo || null,
          paiement_mode:     formData.paiement_mode,
          devise:            config.devise,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as { error?: string }).error ?? 'Erreur serveur')
      }

      const data = await res.json() as { booking_id: string }
      setBookingId(data.booking_id)
      setStep(4)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setSubmitting(false)
    }
  }

  const showRightPanel = step < 4 && config.afficher_carte

  return (
    <div
      className="font-widget bg-white rounded-2xl shadow-xl overflow-hidden w-full"
      style={{ maxWidth: showRightPanel ? '1000px' : '480px' }}
    >
      {/* CSS Grid sur desktop → les 2 colonnes ont automatiquement la même hauteur */}
      <div className={showRightPanel ? 'grid md:grid-cols-[380px_620px] md:min-h-[760px]' : 'flex flex-col'}>
        {/* ── COLONNE GAUCHE ── */}
        <div className="flex flex-col">
          {/* Header */}
          <div className="bg-primary px-5 pt-5 pb-3">
            {config.logo_url && (
              <img src={config.logo_url} alt="Logo" className="h-7 mb-2 object-contain" />
            )}
            <h2 className="text-white font-bold text-base">{config.titre}</h2>
            {step < 4 && (
              <p className="text-white/70 text-xs mt-0.5">{STEP_LABELS[step]}</p>
            )}
          </div>

          {/* Step indicator */}
          {step < 4 && (
            <div className="px-5 py-3 border-b border-gray-100 bg-white">
              <StepIndicator current={step} />
            </div>
          )}

          {/* ── CARTE MOBILE : juste au-dessus du champ adresse (masquée sur desktop) ── */}
          {showRightPanel && (
            <div className="md:hidden relative min-h-[300px] border-b border-gray-100">
              <RightPanel
                step={step}
                data={formData}
                config={config}
                isLoaded={isLoaded}
                directions={directionsResult?.polyline}
                directionsLoading={directionsLoading}
              />
            </div>
          )}

          {/* Contenu du step */}
          <div
            key={step}
            className="step-transition px-5 py-4 bg-white overflow-y-auto flex-1"
            style={{ maxHeight: 'calc(100vh - 120px)' }}
          >
            {step === 1 && (
              <Step1Trajet
                data={formData}
                config={config}
                isLoaded={isLoaded}
                onChange={handleChange}
                onNext={() => setStep(2)}
              />
            )}
            {step === 2 && (
              <Step2Estimation
                data={formData}
                config={config}
                directionsLoading={directionsLoading}
                onChange={handleChange}
                onNext={() => setStep(3)}
                onBack={() => setStep(1)}
              />
            )}
            {step === 3 && (
              <Step3Client
                data={formData}
                config={config}
                onChange={handleChange}
                onNext={handleSubmit}
                onBack={() => setStep(2)}
                loading={submitting}
              />
            )}
            {step === 4 && (
              <Step4Confirmation
                data={formData}
                config={config}
                bookingId={bookingId}
                onReset={handleReset}
              />
            )}
          </div>

          {/* ── Signature ── */}
          {!config.remove_branding && (
            <p className="text-center text-[11px] text-gray-300 py-2 border-t border-gray-100 bg-white">
              Propulsé par <span className="font-semibold text-gray-400">Tobi Drive</span>
            </p>
          )}
        </div>

        {/* ── COLONNE DROITE — carte + résumé (desktop uniquement) ── */}
        {showRightPanel && (
          <div className="hidden md:flex flex-col border-l border-gray-100">
            <RightPanel
              step={step}
              data={formData}
              config={config}
              isLoaded={isLoaded}
              directions={directionsResult?.polyline}
              directionsLoading={directionsLoading}
            />
          </div>
        )}
      </div>
    </div>
  )
}
