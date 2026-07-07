import { ChevronLeft, MapPin, Calendar, Clock, Route, Timer } from 'lucide-react'
import { calculateTariff, formatDuration } from '../../lib/tariff'
import type { BookingFormData } from '../../types/booking'
import type { WidgetConfig } from '../../types/widget-config'
import { VehicleCard } from '../ui/VehicleCard'

interface Step2Props {
  data: BookingFormData
  config: WidgetConfig
  directionsLoading: boolean
  onChange: (data: Partial<BookingFormData>) => void
  onNext: () => void
  onBack: () => void
}

interface SummaryRowProps {
  icon: React.ReactNode
  label: string
  value: string
}

function SummaryRow({ icon, label, value }: SummaryRowProps) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-primary-btn mt-0.5 flex-shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-800 line-clamp-2">{value}</p>
      </div>
    </div>
  )
}

export function Step2Vehicle({ data, config, directionsLoading, onChange, onNext, onBack }: Step2Props) {
  const vehicles = config.vehicles.filter((v) => v.actif)

  const priceFor = (vehicleId: string) => {
    const vehicle = vehicles.find((v) => v.id === vehicleId)
    if (!vehicle) return 0
    return calculateTariff({
      vehicle,
      distance_km: data.distance_km,
      duree_minutes: data.duree_minutes,
      options_ids: data.options,
      options_extras: config.options_extras,
      type_trajet: data.type_trajet,
      rehausseur_qty: data.rehausseur,
      rehausseur_prix: config.rehausseur_prix,
      siege_auto_qty: data.siege_auto_qty,
      siege_auto_prix: config.siege_auto_prix,
      depart: data.depart,
      arrivee: data.arrivee,
      frais_approche: config.frais_approche,
      forfaits: config.forfaits,
    })
  }

  const handleSelect = (vehicleId: string) => {
    onChange({ vehicle_id: vehicleId, tarif_total: priceFor(vehicleId) })
    onNext()
  }

  return (
    <div className="md:grid md:grid-cols-[240px_1fr] md:gap-5 space-y-4 md:space-y-0">
      {/* ── Résumé ── */}
      <div className="space-y-4">
        <p className="text-xs font-bold text-primary uppercase tracking-widest">Résumé</p>
        <div className="space-y-3">
          <SummaryRow icon={<Calendar size={15} />} label="Date de prise en charge" value={data.date_aller || '—'} />
          <SummaryRow icon={<Clock size={15} />} label="Heure de prise en charge" value={data.heure_aller || '—'} />
          <SummaryRow icon={<MapPin size={15} />} label="Lieu de prise en charge" value={data.depart?.adresse ?? '—'} />
          <SummaryRow icon={<MapPin size={15} />} label="Lieu de dépose" value={data.arrivee?.adresse ?? '—'} />
          <SummaryRow icon={<Route size={15} />} label="Distance totale" value={data.distance_km > 0 ? `${data.distance_km.toFixed(1)} km` : '—'} />
          <SummaryRow icon={<Timer size={15} />} label="Durée totale" value={data.duree_minutes > 0 ? formatDuration(data.duree_minutes) : '—'} />
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <ChevronLeft size={16} />
          Précédent
        </button>
      </div>

      {/* ── Liste des véhicules ── */}
      <div className="space-y-2.5">
        {directionsLoading && (
          <div className="flex items-center gap-2 py-2">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin flex-shrink-0" />
            <span className="text-sm text-gray-500">Calcul de l'itinéraire en cours...</span>
          </div>
        )}
        {vehicles.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8">Aucun véhicule disponible pour le moment.</p>
        )}
        {vehicles.map((vehicle) => (
          <VehicleCard
            key={vehicle.id}
            vehicle={vehicle}
            price={priceFor(vehicle.id)}
            devise={config.devise}
            onSelect={() => handleSelect(vehicle.id)}
          />
        ))}
      </div>
    </div>
  )
}
