import { MapPin, Clock, Ruler, Users, Briefcase, Car } from 'lucide-react'
import { formatDevise, formatDuration } from '../lib/tariff'
import type { BookingFormData, BookingStep } from '../types/booking'
import type { WidgetConfig } from '../types/widget-config'
import { MapStatsFooter } from './ui/MapStatsFooter'
import { MapView } from './ui/MapView'

interface RightPanelProps {
  step: BookingStep
  data: BookingFormData
  config: WidgetConfig
  isLoaded: boolean
  directions?: google.maps.DirectionsResult
  directionsLoading: boolean
  onChange?: (data: Partial<BookingFormData>) => void
  /** Mobile : hauteur de carte fixe au lieu du mode plein cadre (absolute inset-0),
      qui dépend d'une hauteur définie sur les ancêtres — non garantie hors de la
      grille desktop et source de chevauchement avec le contenu suivant. */
  compact?: boolean
  /** Mobile : masque la carte elle-même (gain de hauteur pour éviter le scroll
      dans l'iframe) — les stats distance/durée et le récap trajet restent affichés. */
  hideMap?: boolean
}

export function RightPanel({ step, data, config, isLoaded, directions, directionsLoading, compact, hideMap }: RightPanelProps) {
  const vehicle = config.vehicles.find((v) => v.id === data.vehicle_id)
  const hasRoute = !!(data.depart && data.arrivee)
  const hasPrice = data.tarif_total > 0

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Carte — desktop : flex-1 + relative pour que le mode plein cadre (absolute
          inset-0) remplisse l'espace restant de la colonne (hauteur définie par la
          grille). Mobile (compact) : la carte a sa propre hauteur fixe, pas besoin
          de faire grandir ce conteneur. */}
      {!hideMap && (
        <div className={compact ? 'relative' : 'relative flex-1 min-h-[260px]'}>
          <MapView
            isLoaded={isLoaded}
            depart={data.depart}
            arrivee={data.arrivee}
            directions={directions}
            fullHeight={!compact}
            className={compact ? 'w-full h-[260px]' : undefined}
            mapCenter={config.map_center}
          />
          {directionsLoading && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      )}

      {/* Étape 1 — barre distance / durée sous la carte, comme le modèle */}
      {step === 1 && (
        <MapStatsFooter distanceKm={data.distance_km} dureeMinutes={data.duree_minutes} />
      )}

      {/* Résumé trajet — étape 3 uniquement (récap avant confirmation) */}
      {hasRoute && step === 3 && (
        <div className="bg-white border-t border-gray-100 p-4 space-y-3">
          {/* Adresses */}
          <div className="space-y-2">
            <div className="flex items-start gap-2.5">
              <div className="mt-1 flex flex-col items-center gap-1 flex-shrink-0">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <div className="w-px h-4 bg-gray-300" />
                <div className="w-2 h-2 rounded-full bg-red-500" />
              </div>
              <div className="flex-1 space-y-1.5">
                <p className="text-xs text-gray-800 leading-tight line-clamp-2">{data.depart?.adresse}</p>
                <p className="text-xs text-gray-800 leading-tight line-clamp-2">{data.arrivee?.adresse}</p>
              </div>
            </div>
          </div>

          {/* Métriques distance / durée */}
          {data.distance_km > 0 && (
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Ruler size={11} className="text-primary" />
                {data.distance_km.toFixed(1)} km
              </span>
              <span className="w-1 h-1 rounded-full bg-gray-300" />
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Clock size={11} className="text-primary" />
                {formatDuration(data.duree_minutes)}
              </span>
              {data.date_aller && (
                <>
                  <span className="w-1 h-1 rounded-full bg-gray-300" />
                  <span className="text-xs text-gray-500">{data.date_aller} · {data.heure_aller}</span>
                </>
              )}
            </div>
          )}

          {/* Véhicule sélectionné */}
          {vehicle && (
            <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
              <Car size={13} className="text-gray-400 flex-shrink-0" />
              <span className="text-xs font-medium text-gray-700">{vehicle.nom}</span>
              <div className="flex items-center gap-2 ml-auto">
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Users size={10} /> {data.passagers}
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Briefcase size={10} /> {data.bagages}
                </span>
              </div>
            </div>
          )}

          {/* Prix total — affiché dès l'étape 2 */}
          {hasPrice && step >= 2 && (
            <div className="pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400">Tarif estimé</p>
                  {data.type_trajet === 'ROUND_TRIP' && (
                    <p className="text-[10px] text-blue-500">Aller-retour −10%</p>
                  )}
                </div>
                <p className="text-xl font-bold text-primary">
                  {formatDevise(data.tarif_total, config.devise)}
                </p>
              </div>
            </div>
          )}

          {/* Step 3 — recap complet */}
          {step === 3 && data.options.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-gray-100">
              {data.options.map((id) => {
                const opt = config.options_extras.find((o) => o.id === id)
                if (!opt) return null
                return (
                  <div key={id} className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">{opt.label}</span>
                    <span className="text-gray-700">+{formatDevise(opt.prix, config.devise)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Placeholder quand pas d'adresses (étape 3 uniquement — l'étape 1 a déjà son footer) */}
      {!hasRoute && step === 3 && (
        <div className="p-4 text-center">
          <MapPin size={20} className="text-gray-300 mx-auto mb-1" />
          <p className="text-xs text-gray-400">Entrez vos adresses pour voir l'itinéraire</p>
        </div>
      )}
    </div>
  )
}
