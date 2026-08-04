import { useCallback, useEffect, useState } from 'react'
import { useDirections } from '../hooks/useDirections'
import { useGoogleMaps } from '../hooks/useGoogleMaps'
import type { BookingFormData, BookingStep } from '../types/booking'
import type { WidgetConfig } from '../types/widget-config'
import { RightPanel } from './RightPanel'
import { StepIndicator } from './StepIndicator'
import { Step1Trajet } from './steps/Step1Trajet'
import { Step2Vehicle } from './steps/Step2Vehicle'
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
  1: 'Détails du trajet',
  2: 'Choisir un véhicule',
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

  // Reporter la distance / durée de l'itinéraire dès qu'elles sont disponibles
  // (le tarif, lui, dépend du véhicule choisi à l'étape 2 — voir Step2Vehicle)
  useEffect(() => {
    if (!directionsResult) return
    setFormData((prev) => {
      if (
        prev.distance_km === directionsResult.distance_km &&
        prev.duree_minutes === directionsResult.duree_minutes
      ) return prev
      return {
        ...prev,
        distance_km: directionsResult.distance_km,
        duree_minutes: directionsResult.duree_minutes,
      }
    })
  }, [directionsResult])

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

      const data = await res.json() as { booking_id: string; checkout_url?: string }
      if (data.checkout_url) {
        window.location.href = data.checkout_url
        return
      }
      setBookingId(data.booking_id)
      setStep(4)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setSubmitting(false)
    }
  }

  // La carte (RightPanel) n'apparaît qu'aux étapes Trajet et Vos informations —
  // l'étape "Choisir un véhicule" gère sa propre disposition (résumé + liste de véhicules)
  const showMapPanel = (step === 1 || step === 3) && config.afficher_carte
  const isWide = showMapPanel || step === 2

  return (
    <div
      className="font-widget bg-white w-full h-auto overflow-visible md:h-full md:overflow-hidden"
      style={{ maxWidth: isWide ? 'none' : '480px' }}
    >
      {/* CSS Grid sur desktop → les 2 colonnes ont automatiquement la même hauteur.
          La colonne droite (carte / liste véhicules) est fluide (1fr) pour occuper
          tout l'espace disponible, quelle que soit la largeur de l'iframe.
          Mobile : pas de hauteur fixe — le document grandit avec son contenu et
          l'iframe est redimensionnée en conséquence (voir useReportHeight), donc
          pas de grille contrainte non plus. */}
      <div className={showMapPanel ? 'grid h-auto md:h-full md:grid-cols-[380px_1fr]' : 'flex flex-col h-auto md:h-full'}>
        {/* ── COLONNE GAUCHE ── */}
        {/* Sur mobile, aucun scroll interne : la colonne (en-tête, carte, formulaire)
            grandit avec son contenu, c'est la page du site opérateur qui défile.
            Sur desktop, seul le contenu du step défile (colonne droite fixe avec
            la carte, voir plus bas). */}
        <div className="flex flex-col h-auto overflow-visible md:h-full md:min-h-0">
          {/* Header — logo et titre masqués sur mobile pour gagner de la hauteur
              (le formulaire n'a pas de scroll interne, voir useReportHeight) */}
          <div className="bg-primary px-5 py-2.5 md:pt-5 md:pb-3">
            {config.logo_url && (
              <img src={config.logo_url} alt="Logo" className="hidden md:block h-7 mb-2 object-contain" />
            )}
            <h2 className="hidden md:block text-white font-bold text-base">{config.titre}</h2>
            {step < 4 && (
              <p className="text-white/70 text-xs md:mt-0.5">{STEP_LABELS[step]}</p>
            )}
          </div>

          {/* Step indicator */}
          {step < 4 && (
            <div className="px-5 py-3 border-b border-gray-100 bg-white">
              <StepIndicator current={step} />
            </div>
          )}

          {/* ── Stats trajet mobile : distance/durée (étape 1) ou récap (étape 3) —
              sans la carte elle-même, masquée sur mobile pour gagner de la hauteur
              (voir RightPanel hideMap) ── */}
          {showMapPanel && (
            <div className="md:hidden border-b border-gray-100">
              <RightPanel
                step={step}
                data={formData}
                config={config}
                isLoaded={isLoaded}
                directions={directionsResult?.polyline}
                directionsLoading={directionsLoading}
                compact
                hideMap
              />
            </div>
          )}

          {/* Contenu du step */}
          <div
            key={step}
            className="step-transition px-5 py-4 bg-white md:overflow-y-auto md:flex-1 md:min-h-0"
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
              <Step2Vehicle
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
        {showMapPanel && (
          <div className="hidden md:flex flex-col h-full min-h-0 border-l border-gray-100">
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
