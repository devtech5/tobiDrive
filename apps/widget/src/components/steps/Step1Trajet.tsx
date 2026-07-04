import { Tag, Car, ChevronDown, Users, Briefcase, Baby, ArrowRight, AlertCircle } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../lib/cn'
import { formatDevise, formatDuration } from '../../lib/tariff'
import type { BookingFormData } from '../../types/booking'
import type { WidgetConfig } from '../../types/widget-config'
import { AddressInput } from '../ui/AddressInput'
import { GridCounter } from '../ui/GridCounter'

interface Step1Props {
  data: BookingFormData
  config: WidgetConfig
  isLoaded: boolean
  onChange: (data: Partial<BookingFormData>) => void
  onNext: () => void
}

export function Step1Trajet({ data, config, isLoaded, onChange, onNext }: Step1Props) {
  const [errors, setErrors] = useState<Record<string, string>>({})

  const selectedVehicle = config.vehicles.find((v) => v.id === data.vehicle_id)

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!data.depart) errs.depart = 'Adresse de départ requise'
    if (!data.arrivee) errs.arrivee = "Adresse d'arrivée requise"
    if (!data.date_aller) errs.date_aller = 'Date requise'
    if (!data.heure_aller) errs.heure_aller = 'Heure requise'
    if (data.type_trajet === 'ROUND_TRIP' && !data.date_retour) errs.date_retour = 'Date de retour requise'
    if (!data.vehicle_id) errs.vehicle = 'Sélectionnez un véhicule'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const minDate = new Date()
  minDate.setMinutes(minDate.getMinutes() + config.delai_reservation_minutes)
  const minDateStr = minDate.toISOString().slice(0, 10)

  const hasPrice = data.tarif_total > 0

  return (
    <div className="space-y-3">
      {/* Adresses */}
      <div className="space-y-1.5">
        <AddressInput
          label=""
          placeholder="Adresse de départ"
          value={data.depart}
          onChange={(v) => onChange({ depart: v })}
          isLoaded={isLoaded}
          dotColor="bg-gray-800"
          error={errors.depart}
          countryCode={config.country_code}
        />
        <AddressInput
          label=""
          placeholder="Adresse d'arrivée"
          value={data.arrivee}
          onChange={(v) => onChange({ arrivee: v })}
          isLoaded={isLoaded}
          dotColor="bg-gray-400"
          error={errors.arrivee}
          countryCode={config.country_code}
        />
      </div>

      {/* Aller simple / Aller-retour */}
      <div className="flex rounded-xl border border-gray-200 overflow-hidden">
        {(['ONE_WAY', 'ROUND_TRIP'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onChange({ type_trajet: type })}
            className={cn(
              'flex-1 py-2.5 text-sm font-medium transition-colors',
              data.type_trajet === type
                ? 'bg-gray-800 text-white'
                : 'bg-white text-gray-500 hover:bg-gray-50'
            )}
          >
            {type === 'ONE_WAY' ? 'Aller simple' : 'Aller-retour'}
          </button>
        ))}
      </div>

      {/* Date + heure aller */}
      <div className="space-y-1">
        <p className="text-xs text-gray-400">Date et heure aller</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <input
              type="date"
              min={minDateStr}
              value={data.date_aller}
              onChange={(e) => onChange({ date_aller: e.target.value })}
              className={cn('w-full px-3 py-2.5 text-sm rounded-xl border bg-white outline-none focus:border-primary transition-colors', errors.date_aller ? 'border-red-400' : 'border-gray-200')}
            />
          </div>
          <div className="relative">
            <input
              type="time"
              value={data.heure_aller}
              onChange={(e) => onChange({ heure_aller: e.target.value })}
              className={cn('w-full px-3 py-2.5 text-sm rounded-xl border bg-white outline-none focus:border-primary transition-colors', errors.heure_aller ? 'border-red-400' : 'border-gray-200')}
            />
          </div>
        </div>
        {(errors.date_aller || errors.heure_aller) && (
          <p className="flex items-center gap-1 text-xs text-red-500">
            <AlertCircle size={11} className="flex-shrink-0" />
            {errors.date_aller || errors.heure_aller}
          </p>
        )}
      </div>

      {/* Date + heure retour */}
      {data.type_trajet === 'ROUND_TRIP' && (
        <div className="space-y-1">
          <p className="text-xs text-gray-400">Date et heure retour</p>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              min={data.date_aller || minDateStr}
              value={data.date_retour}
              onChange={(e) => onChange({ date_retour: e.target.value })}
              className={cn('w-full px-3 py-2.5 text-sm rounded-xl border bg-white outline-none focus:border-primary transition-colors', errors.date_retour ? 'border-red-400' : 'border-gray-200')}
            />
            <input
              type="time"
              value={data.heure_retour}
              onChange={(e) => onChange({ heure_retour: e.target.value })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-white outline-none focus:border-primary transition-colors"
            />
          </div>
          {errors.date_retour && (
            <p className="flex items-center gap-1 text-xs text-red-500">
              <AlertCircle size={11} className="flex-shrink-0" />
              {errors.date_retour}
            </p>
          )}
        </div>
      )}

      {/* Véhicule — dropdown */}
      <div className="space-y-1">
        <p className="text-xs text-gray-400">Véhicule</p>
        <div className="relative">
          <Car size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <select
            value={data.vehicle_id}
            onChange={(e) => onChange({ vehicle_id: e.target.value })}
            className={cn(
              'w-full pl-8 pr-8 py-2.5 text-sm rounded-xl border bg-white outline-none focus:border-primary appearance-none cursor-pointer transition-colors',
              errors.vehicle ? 'border-red-400' : 'border-gray-200',
              !data.vehicle_id && 'text-gray-400'
            )}
          >
            <option value="">-- Sélectionner un véhicule --</option>
            {config.vehicles.filter((v) => v.actif).map((v) => (
              <option key={v.id} value={v.id}>
                {v.nom} — {v.passagers} pass.
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
        {errors.vehicle && (
          <p className="flex items-center gap-1 text-xs text-red-500">
            <AlertCircle size={11} className="flex-shrink-0" />
            {errors.vehicle}
          </p>
        )}
      </div>

      {/* Grille 2×2 compteurs */}
      <div className="grid grid-cols-2 gap-2">
        <GridCounter
          icon={<Users size={13} />}
          label="Passagers"
          value={data.passagers}
          min={1}
          max={selectedVehicle?.passagers ?? 8}
          onChange={(v) => onChange({ passagers: v })}
        />
        <GridCounter
          icon={<Briefcase size={13} />}
          label="Bagages"
          value={data.bagages}
          min={0}
          max={selectedVehicle?.bagages ?? 8}
          onChange={(v) => onChange({ bagages: v })}
        />
        {config.rehausseur_max > 0 && (
          <GridCounter
            icon={<Baby size={13} />}
            label="Réhausseur / Baby Seat"
            sublabel={config.rehausseur_prix > 0 ? `+ ${formatDevise(config.rehausseur_prix, config.devise)} / siège` : undefined}
            value={data.rehausseur}
            min={0}
            max={config.rehausseur_max}
            onChange={(v) => onChange({ rehausseur: v })}
          />
        )}
        {config.siege_auto_max > 0 && (
          <GridCounter
            icon={<Baby size={13} />}
            label="Siège auto"
            sublabel={config.siege_auto_prix > 0 ? `+ ${formatDevise(config.siege_auto_prix, config.devise)} / siège` : undefined}
            value={data.siege_auto_qty}
            min={0}
            max={config.siege_auto_max}
            onChange={(v) => onChange({ siege_auto_qty: v })}
          />
        )}
      </div>

      {/* Code promo — juste avant le bouton */}
      <div className={cn(
        'flex items-center gap-2 rounded-xl px-3 py-2.5 border transition-colors',
        data.code_promo ? 'bg-pink-50 border-pink-200' : 'bg-gray-50 border-dashed border-gray-300'
      )}>
        <Tag size={13} className={data.code_promo ? 'text-pink-400' : 'text-gray-400'} />
        <input
          type="text"
          placeholder="Code promo"
          value={data.code_promo}
          onChange={(e) => onChange({ code_promo: e.target.value.toUpperCase() })}
          className={cn(
            'flex-1 text-sm bg-transparent outline-none uppercase placeholder-gray-400',
            data.code_promo ? 'text-pink-600 font-medium' : 'text-gray-600'
          )}
        />
        {data.code_promo && (
          <span className="text-xs font-semibold text-pink-500">{data.code_promo}</span>
        )}
      </div>

      {/* CTA — vert "Estimation du tarif" → bleu "Réserver X€" */}
      <button
        type="button"
        onClick={() => { if (validate()) onNext() }}
        className={cn(
          'w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]',
          hasPrice
            ? 'bg-primary-btn hover:opacity-90'
            : 'bg-emerald-500 hover:bg-emerald-600'
        )}
      >
        {hasPrice ? (
          <>
            Réserver · {formatDevise(data.tarif_total, config.devise)}
            <ArrowRight size={15} />
          </>
        ) : (
          'Estimation du tarif'
        )}
      </button>

      {/* Distance · durée sous le bouton */}
      {data.distance_km > 0 && (
        <p className="text-center text-xs text-gray-400 -mt-1">
          {data.distance_km.toFixed(1)} km &nbsp;·&nbsp; {formatDuration(data.duree_minutes)}
        </p>
      )}
    </div>
  )
}
