import { Clock, Ruler, Users, Briefcase, ArrowRight, ChevronLeft, Tag, ArrowLeftRight } from 'lucide-react'
import { formatDevise, formatDuration } from '../../lib/tariff'
import { usePriceConverter, COMMON_DEVISES } from '../../lib/currency'
import type { BookingFormData } from '../../types/booking'
import type { WidgetConfig } from '../../types/widget-config'

interface Step2Props {
  data: BookingFormData
  config: WidgetConfig
  directionsLoading: boolean
  onChange: (data: Partial<BookingFormData>) => void
  onNext: () => void
  onBack: () => void
}

export function Step2Estimation({ data, config, directionsLoading, onNext, onBack }: Step2Props) {
  const vehicle = config.vehicles.find((v) => v.id === data.vehicle_id)
  const { visitorDevise, setVisitorDevise, convertedRate } = usePriceConverter(config.api_url, config.devise)

  return (
    <div className="space-y-4">
      {/* Chargement itinéraire */}
      {directionsLoading && (
        <div className="flex items-center gap-2 py-2">
          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin flex-shrink-0" />
          <span className="text-sm text-gray-500">Calcul de l'itinéraire en cours...</span>
        </div>
      )}

      {/* Résumé trajet */}
      <div className="bg-gray-50 rounded-xl p-3 space-y-2">
        <div className="flex items-start gap-2">
          <div className="mt-0.5 flex flex-col items-center gap-1 flex-shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
            <div className="w-0.5 h-5 bg-gray-300" />
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
          </div>
          <div className="flex-1 space-y-1.5">
            <div>
              <p className="text-xs text-gray-400">Départ</p>
              <p className="text-sm font-medium text-gray-800 line-clamp-1">{data.depart?.adresse}</p>
              <p className="text-xs text-gray-500">{data.date_aller} à {data.heure_aller}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Arrivée</p>
              <p className="text-sm font-medium text-gray-800 line-clamp-1">{data.arrivee?.adresse}</p>
              {data.type_trajet === 'ROUND_TRIP' && data.date_retour && (
                <p className="text-xs text-blue-500">Retour : {data.date_retour} à {data.heure_retour}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Métriques distance / durée */}
      {data.distance_km > 0 && !directionsLoading && (
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-blue-50 rounded-xl p-3 flex items-center gap-2">
            <Ruler size={16} className="text-primary flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Distance</p>
              <p className="text-sm font-bold text-gray-800">{data.distance_km.toFixed(1)} km</p>
            </div>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 flex items-center gap-2">
            <Clock size={16} className="text-primary flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Durée estimée</p>
              <p className="text-sm font-bold text-gray-800">{formatDuration(data.duree_minutes)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Véhicule */}
      {vehicle && (
        <div className="border border-gray-200 rounded-xl p-3">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Véhicule</p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-xl">
              {vehicle.type === 'BERLINE' ? '🚗' : vehicle.type === 'VAN' ? '🚐' : vehicle.type === 'LIMOUSINE' ? '🚙' : '🚗'}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-gray-800">{vehicle.nom}</p>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="flex items-center gap-1 text-xs text-gray-500"><Users size={10} /> {data.passagers} passager{data.passagers > 1 ? 's' : ''}</span>
                <span className="flex items-center gap-1 text-xs text-gray-500"><Briefcase size={10} /> {data.bagages} bagage{data.bagages > 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Options choisies */}
      {data.options.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Options</p>
          {data.options.map((id) => {
            const opt = config.options_extras.find((o) => o.id === id)
            if (!opt) return null
            return (
              <div key={id} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-gray-700"><Tag size={12} className="text-primary" />{opt.label}</span>
                <span className="font-medium text-gray-800">+{formatDevise(opt.prix, config.devise)}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Prix total */}
      {data.tarif_total > 0 && (
        <div key={data.tarif_total} className="price-pop-in bg-primary rounded-xl p-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm opacity-80">Tarif estimé</p>
              {data.type_trajet === 'ROUND_TRIP' && (
                <p className="text-xs opacity-70">Aller-retour (−10%)</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-3xl font-black tracking-tight">{formatDevise(data.tarif_total, config.devise)}</p>
              {visitorDevise !== config.devise && convertedRate != null && (
                <p className="text-xs opacity-80 mt-0.5">≈ {formatDevise(data.tarif_total * convertedRate, visitorDevise)}</p>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/20">
            <p className="text-xs opacity-60">Tarif définitif communiqué par le chauffeur</p>
            <label className="flex items-center gap-1.5 text-xs opacity-90 flex-shrink-0 bg-white/10 rounded-lg px-2 py-1">
              <ArrowLeftRight size={11} />
              <select
                value={visitorDevise}
                onChange={(e) => setVisitorDevise(e.target.value)}
                className="bg-transparent outline-none cursor-pointer"
                style={{ colorScheme: 'dark' }}
              >
                {COMMON_DEVISES.map((d) => (
                  <option key={d} value={d} className="text-gray-900">{d}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <ChevronLeft size={16} />
          Retour
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!data.tarif_total || directionsLoading}
          className="flex-1 py-3 rounded-xl bg-primary-btn text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] transition-all"
        >
          Réserver
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  )
}
