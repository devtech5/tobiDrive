import { Users, Briefcase } from 'lucide-react'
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
  price: number
  devise: string
  onSelect: () => void
}

export function VehicleCard({ vehicle, price, devise, onSelect }: VehicleCardProps) {
  const emoji = VEHICLE_ICONS[vehicle.type] ?? '🚗'

  return (
    <div className="flex items-center gap-4 p-3 rounded-xl border border-gray-200 bg-white hover:border-primary-btn/40 hover:shadow-sm transition-all">
      <div className="w-24 h-16 rounded-lg bg-gray-50 flex items-center justify-center text-3xl flex-shrink-0 overflow-hidden">
        {vehicle.photos[0] ? (
          <img src={vehicle.photos[0]} alt={vehicle.nom} className="w-full h-full object-cover" />
        ) : (
          <span>{emoji}</span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-gray-800 truncate">{vehicle.nom}</p>
        <div className="flex items-center gap-3 mt-1">
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <Users size={12} className="text-primary-btn" />
            {vehicle.passagers}
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <Briefcase size={12} className="text-primary-btn" />
            {vehicle.bagages}
          </span>
        </div>
      </div>

      <div className="text-right flex-shrink-0 flex flex-col items-end gap-1.5">
        <p className="text-xl font-black text-gray-800 tracking-tight">{formatDevise(price, devise)}</p>
        <button
          type="button"
          onClick={onSelect}
          className="px-4 py-1.5 rounded-lg bg-primary-btn text-white text-xs font-semibold hover:opacity-90 active:scale-[0.97] transition-all"
        >
          Sélectionner
        </button>
      </div>
    </div>
  )
}
