import { Route, Clock } from 'lucide-react'
import { formatDuration } from '../../lib/tariff'

interface MapStatsFooterProps {
  distanceKm: number
  dureeMinutes: number
}

export function MapStatsFooter({ distanceKm, dureeMinutes }: MapStatsFooterProps) {
  return (
    <div className="flex items-stretch border-t border-gray-100 bg-white">
      <div className="flex-1 flex items-center gap-2.5 px-4 py-3.5">
        <Route size={18} className="text-primary-btn flex-shrink-0" />
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Distance totale</p>
          <p className="text-sm font-bold text-gray-800">{distanceKm > 0 ? distanceKm.toFixed(1) : '0'} km</p>
        </div>
      </div>
      <div className="w-px bg-gray-200 my-3" />
      <div className="flex-1 flex items-center gap-2.5 px-4 py-3.5">
        <Clock size={18} className="text-primary-btn flex-shrink-0" />
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Durée totale</p>
          <p className="text-sm font-bold text-gray-800">{dureeMinutes > 0 ? formatDuration(dureeMinutes) : '0 min'}</p>
        </div>
      </div>
    </div>
  )
}
