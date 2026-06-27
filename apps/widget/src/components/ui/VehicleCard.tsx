import { Users, Briefcase, Car } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatDevise } from '../../lib/tariff'
import type { Vehicle } from '../../types/vehicle'

const VEHICLE_ICONS: Record<string, string> = {
  BERLINE: '🚗',
  VAN: '🚐',
  LIMOUSINE: '🚙',
  MOTO: '🏍️',
  TRICYCLE: '🛺',
  CAMIONNETTE: '🚚',
}

interface VehicleCardProps {
  vehicle: Vehicle
  selected: boolean
  onSelect: () => void
  devise: string
}

export function VehicleCard({ vehicle, selected, onSelect, devise }: VehicleCardProps) {
  const emoji = VEHICLE_ICONS[vehicle.type] ?? '🚗'

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full text-left p-3 rounded-xl border-2 transition-all duration-150',
        selected
          ? 'border-primary bg-blue-50'
          : 'border-gray-100 hover:border-gray-300 bg-white'
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center text-2xl flex-shrink-0', selected ? 'bg-blue-100' : 'bg-gray-50')}>
          {vehicle.photos[0] ? (
            <img src={vehicle.photos[0]} alt={vehicle.nom} className="w-full h-full object-cover rounded-lg" />
          ) : (
            <span>{emoji}</span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            <p className={cn('font-semibold text-sm truncate', selected ? 'text-primary' : 'text-gray-800')}>
              {vehicle.nom}
            </p>
            {selected && (
              <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <div className="w-2 h-2 rounded-full bg-white" />
              </div>
            )}
          </div>

          {vehicle.description && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{vehicle.description}</p>
          )}

          <div className="flex items-center gap-3 mt-1.5">
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Users size={11} />
              {vehicle.passagers}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Briefcase size={11} />
              {vehicle.bagages}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Car size={11} />
              {vehicle.type}
            </span>
          </div>
        </div>

        <div className="text-right flex-shrink-0">
          <p className="text-xs text-gray-400">dès</p>
          <p className={cn('text-sm font-bold', selected ? 'text-primary' : 'text-gray-700')}>
            {formatDevise(vehicle.tarif_minimum ?? vehicle.tarif_base, devise)}
          </p>
        </div>
      </div>
    </button>
  )
}
