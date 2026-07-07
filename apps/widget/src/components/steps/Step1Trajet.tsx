import { Tag, Calendar, Clock, ArrowLeftRight, ChevronDown, Users, Briefcase, Baby, Search, AlertCircle } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../lib/cn'
import { formatDevise } from '../../lib/tariff'
import type { BookingFormData } from '../../types/booking'
import type { WidgetConfig } from '../../types/widget-config'
import { AddressInput } from '../ui/AddressInput'
import { FieldBox } from '../ui/FieldBox'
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

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!data.depart) errs.depart = 'Adresse de départ requise'
    if (!data.arrivee) errs.arrivee = "Adresse d'arrivée requise"
    if (!data.date_aller) errs.date_aller = 'Date requise'
    if (!data.heure_aller) errs.heure_aller = 'Heure requise'
    if (data.type_trajet === 'ROUND_TRIP' && !data.date_retour) errs.date_retour = 'Date de retour requise'
    if (data.depart && data.arrivee && data.distance_km > 0) {
      if (config.distance_min_km != null && data.distance_km < config.distance_min_km) {
        errs.distance = `Trajet trop court — distance minimum : ${config.distance_min_km} km`
      } else if (config.distance_max_km != null && data.distance_km > config.distance_max_km) {
        errs.distance = `Trajet trop long — distance maximum : ${config.distance_max_km} km`
      }
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const minDate = new Date()
  minDate.setMinutes(minDate.getMinutes() + config.delai_reservation_minutes)
  const minDateStr = minDate.toISOString().slice(0, 10)

  return (
    <div className="space-y-3">
      {/* Date + heure de prise en charge */}
      <div className="grid grid-cols-2 gap-2">
        <FieldBox icon={<Calendar size={15} />} label="Date de prise en charge" error={errors.date_aller}>
          <input
            type="date"
            min={minDateStr}
            value={data.date_aller}
            onChange={(e) => onChange({ date_aller: e.target.value })}
            className="w-full bg-transparent outline-none text-sm text-gray-700"
          />
        </FieldBox>
        <FieldBox icon={<Clock size={15} />} label="Heure de prise en charge" error={errors.heure_aller}>
          <input
            type="time"
            value={data.heure_aller}
            onChange={(e) => onChange({ heure_aller: e.target.value })}
            className="w-full bg-transparent outline-none text-sm text-gray-700"
          />
        </FieldBox>
      </div>

      {/* Adresses */}
      <AddressInput
        label="Lieu de prise en charge"
        placeholder="Entrez l'adresse de départ"
        value={data.depart}
        onChange={(v) => onChange({ depart: v })}
        isLoaded={isLoaded}
        error={errors.depart}
        countryCode={config.country_code}
      />
      <AddressInput
        label="Lieu de dépose"
        placeholder="Entrez l'adresse d'arrivée"
        value={data.arrivee}
        onChange={(v) => onChange({ arrivee: v })}
        isLoaded={isLoaded}
        error={errors.arrivee}
        countryCode={config.country_code}
      />

      {/* Type de trajet */}
      <FieldBox icon={<ArrowLeftRight size={15} />} label="Type de trajet">
        <select
          value={data.type_trajet}
          onChange={(e) => onChange({ type_trajet: e.target.value as BookingFormData['type_trajet'] })}
          className="flex-1 bg-transparent outline-none text-sm text-gray-700 cursor-pointer appearance-none"
        >
          <option value="ONE_WAY">Aller simple</option>
          <option value="ROUND_TRIP">Aller-retour</option>
        </select>
        <ChevronDown size={14} className="text-gray-400 flex-shrink-0" />
      </FieldBox>

      {/* Date + heure retour */}
      {data.type_trajet === 'ROUND_TRIP' && (
        <div className="grid grid-cols-2 gap-2">
          <FieldBox icon={<Calendar size={15} />} label="Date de retour" error={errors.date_retour}>
            <input
              type="date"
              min={data.date_aller || minDateStr}
              value={data.date_retour}
              onChange={(e) => onChange({ date_retour: e.target.value })}
              className="w-full bg-transparent outline-none text-sm text-gray-700"
            />
          </FieldBox>
          <FieldBox icon={<Clock size={15} />} label="Heure de retour">
            <input
              type="time"
              value={data.heure_retour}
              onChange={(e) => onChange({ heure_retour: e.target.value })}
              className="w-full bg-transparent outline-none text-sm text-gray-700"
            />
          </FieldBox>
        </div>
      )}

      {/* Grille 2×2 compteurs */}
      <div className="grid grid-cols-2 gap-2">
        <GridCounter
          icon={<Users size={13} />}
          label="Passagers"
          value={data.passagers}
          min={1}
          max={8}
          onChange={(v) => onChange({ passagers: v })}
        />
        <GridCounter
          icon={<Briefcase size={13} />}
          label="Bagages"
          value={data.bagages}
          min={0}
          max={8}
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

      {/* Code promo */}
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

      {/* CTA — Rechercher les véhicules disponibles */}
      <button
        type="button"
        onClick={() => { if (validate()) onNext() }}
        className="w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 bg-primary-btn hover:opacity-90 active:scale-[0.99] transition-all"
      >
        <Search size={16} />
        Rechercher
      </button>

      {errors.distance && (
        <p className="flex items-center justify-center gap-1 text-xs text-red-500 text-center">
          <AlertCircle size={11} className="flex-shrink-0" />
          {errors.distance}
        </p>
      )}
      {!errors.distance && Object.keys(errors).length > 0 && (
        <p className="flex items-center justify-center gap-1 text-xs text-red-500">
          <AlertCircle size={11} className="flex-shrink-0" />
          Merci de compléter les champs requis ci-dessus
        </p>
      )}
    </div>
  )
}
